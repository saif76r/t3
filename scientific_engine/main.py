"""FastAPI entrypoint for KrishiGuide FAO AquaCrop Scientific Engine (Render deployment)."""

from __future__ import annotations

import asyncio
import logging
import os
from datetime import date, timedelta
from typing import Any, Dict, List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from scientific_engine import __version__
from scientific_engine.aquacrop.runner import (
    AquaCropUnavailableError,
    run_aquacrop_simulation,
)
from scientific_engine.crop_registry.registry import get_crop, list_crops
from scientific_engine.models import (
    CropRegistryEntry,
    CultivarInfo,
    ScenarioComparisonResponse,
    SimulationRequest,
    SimulationResult,
    SoilProfileSpec,
)
from scientific_engine.scenarios.comparator import run_scenario_comparison
from scientific_engine.soil.srdi_profiles import list_soil_profiles
from scientific_engine.store import get_result, save_result
from scientific_engine.weather.nasa_power import fetch_aquacrop_weather

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s"
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="KrishiGuide Scientific Crop Simulation API",
    description="Process-based FAO AquaCrop-OSPy crop simulation engine for Bangladesh agriculture.",
    version=__version__,
)

# CORS Configuration
allowed_origins = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000,http://localhost:5173"
    ).split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "HEAD", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


def _check_aquacrop_runtime() -> Dict[str, Any]:
    try:
        import aquacrop  # type: ignore[import-not-found]

        return {
            "available": True,
            "version": str(getattr(aquacrop, "__version__", "unknown"))
        }
    except ImportError:
        return {
            "available": False,
            "version": None
        }


# Health Check - Supports GET and HEAD
@app.api_route("/health", methods=["GET", "HEAD"])
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "service": "krishiguide-scientific-engine",
        "version": __version__,
        "aquacrop": _check_aquacrop_runtime(),
    }


# Crop Registry
@app.get("/api/science/crops", response_model=List[CropRegistryEntry])
def api_list_crops() -> List[CropRegistryEntry]:
    return list_crops()


# Crop Cultivars
@app.get(
    "/api/science/crops/{crop_id}/cultivars",
    response_model=List[CultivarInfo]
)
def api_list_cultivars(crop_id: str) -> List[CultivarInfo]:
    crop = get_crop(crop_id)

    if crop is None:
        raise HTTPException(
            status_code=404,
            detail=f"Crop '{crop_id}' not found."
        )

    return crop.cultivars


# Soil Profiles
@app.get(
    "/api/science/soil-profiles",
    response_model=List[SoilProfileSpec]
)
def api_list_soil_profiles() -> List[SoilProfileSpec]:
    return list_soil_profiles()


# Weather Preparation
HISTORY_YEARS = 5

# Minimum simulation days needed for uncalibrated FAO AquaCrop-OSPy built-in crop templates
# to reach physiological maturity under Bangladesh temperatures (verified against AquaCrop-OSPy).
MIN_TEMPLATE_SIM_DAYS: Dict[str, int] = {
    "rice": 150,
    "wheat": 220,
    "maize": 165,
    "potato": 150,
    "tomato": 140,
}


def _with_template_window(req: SimulationRequest) -> tuple[SimulationRequest, int | None]:
    min_days = MIN_TEMPLATE_SIM_DAYS.get(req.crop_id.strip().lower(), req.simulation_days)
    if req.simulation_days >= min_days:
        return req, None
    extended = min(365, min_days)
    return req.model_copy(update={"simulation_days": extended}), extended


def _latest_weather_date() -> date:
    # NASA POWER daily archive lags approximately 2-4 days
    return date.today() - timedelta(days=5)


def _season_is_complete(req: SimulationRequest) -> bool:
    end = req.planting_date + timedelta(days=req.simulation_days)
    return end <= _latest_weather_date()


def _past_requests(req: SimulationRequest) -> List[SimulationRequest]:
    """Same planting day in the most recent years that have a full season of data."""
    planting = req.planting_date
    day = 28 if (planting.month, planting.day) == (2, 29) else planting.day
    year = _latest_weather_date().year
    past: List[SimulationRequest] = []

    while len(past) < HISTORY_YEARS and year > 2000:
        candidate = req.model_copy(
            update={"planting_date": date(year, planting.month, day)}
        )
        if _season_is_complete(candidate):
            past.append(candidate)
        year -= 1

    return past


async def _prepare_weather_for_request(req: SimulationRequest):
    try:
        return await fetch_aquacrop_weather(
            district=req.district,
            start_date=req.planting_date,
            end_date=req.planting_date + timedelta(days=req.simulation_days),
            latitude=req.latitude,
            longitude=req.longitude,
        )

    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    except Exception as exc:
        logger.exception("Weather fetch failed for %s: %s", req.district, exc)
        raise HTTPException(
            status_code=503,
            detail=f"Unable to fetch verified daily weather data from NASA POWER: {exc}",
        ) from exc


async def _run_over_years(req: SimulationRequest, run, yield_of):
    """Run once for a finished season, otherwise once per past year.

    Returns (result, note). For future dates the result is the median-yield year.
    """
    if _season_is_complete(req):
        weather_df, quality = await _prepare_weather_for_request(req)
        return run(req, weather_df, quality), None

    past = _past_requests(req)
    weathers = await asyncio.gather(*[_prepare_weather_for_request(r) for r in past])
    results = [run(r, df, q) for r, (df, q) in zip(past, weathers)]
    results.sort(key=yield_of)
    low, mid, high = results[0], results[len(results) // 2], results[-1]
    years = sorted(r.planting_date.year for r in past)

    note = (
        f"পূর্বাভাস: {years[0]}–{years[-1]} সালের আবহাওয়ার ভিত্তিতে আনুমানিক ফলন "
        f"{yield_of(low):.2f}–{yield_of(high):.2f} টন/হেক্টর "
        f"(মাঝামাঝি {yield_of(mid):.2f})। এটি নিশ্চিত ফলন নয়।"
    )
    return mid, note


def _mark_forecast(result: SimulationResult, req: SimulationRequest, note: str) -> None:
    used = date.fromisoformat(result.planting_date)
    if result.harvest_date:
        harvest = date.fromisoformat(result.harvest_date.replace("/", "-"))
        result.harvest_date = (req.planting_date + (harvest - used)).isoformat()
    result.planting_date = req.planting_date.isoformat()
    result.assumptions_and_limitations.insert(0, note)


# Run AquaCrop Simulation
@app.post(
    "/api/science/simulate",
    response_model=SimulationResult
)
async def api_simulate(
    req: SimulationRequest
) -> SimulationResult:

    # Check crop compatibility first
    crop = get_crop(req.crop_id)

    if crop is None:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown crop_id '{req.crop_id}'."
        )

    if crop.aquacrop_compatibility.value == "unsupported":
        raise HTTPException(
            status_code=422,
            detail={
                "reason": "unsupported_crop",
                "message": crop.model_notes,
            },
        )

    effective_req, extended_days = _with_template_window(req)
    try:
        result, note = await _run_over_years(
            effective_req,
            lambda r, df, q: run_aquacrop_simulation(
                req=r, weather_df=df, weather_quality=q
            ),
            lambda res: res.yield_ton_ha,
        )
        if note:
            _mark_forecast(result, effective_req, note)
        if extended_days is not None:
            result.assumptions_and_limitations.insert(
                0,
                f"Simulation window automatically extended from {req.simulation_days} to {extended_days} days so the uncalibrated FAO '{crop.aquacrop_template}' template could reach physiological harvest maturity.",
            )

    except HTTPException:
        raise

    except AquaCropUnavailableError as exc:
        raise HTTPException(
            status_code=503,
            detail={
                "reason": "aquacrop_unavailable",
                "message": str(exc),
            },
        ) from exc

    except KeyError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        ) from exc

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc)
        ) from exc

    except Exception as exc:
        logger.exception(
            "AquaCrop simulation failed: %s",
            exc
        )

        raise HTTPException(
            status_code=502,
            detail={
                "reason": "simulation_failed",
                "message": str(exc),
            },
        ) from exc

    save_result(
        result.id,
        result.model_dump(mode="json")
    )

    return result


# Scenario Comparison
@app.post(
    "/api/science/scenarios",
    response_model=ScenarioComparisonResponse
)
async def api_scenarios(
    req: SimulationRequest
) -> ScenarioComparisonResponse:

    crop = get_crop(req.crop_id)

    if crop is None:
        raise HTTPException(
            status_code=404,
            detail=f"Unknown crop_id '{req.crop_id}'."
        )

    if crop.aquacrop_compatibility.value == "unsupported":
        raise HTTPException(
            status_code=422,
            detail={
                "reason": "unsupported_crop",
                "message": crop.model_notes,
            },
        )

    effective_req, extended_days = _with_template_window(req)
    try:
        comparison, note = await _run_over_years(
            effective_req,
            lambda r, df, q: run_scenario_comparison(
                base_req=r, weather_df=df, weather_quality=q
            ),
            lambda res: res.scenarios[0].yield_ton_ha,
        )
        if note:
            for scenario in comparison.scenarios:
                # the range in the note belongs to the current-practice scenario
                _mark_forecast(scenario, effective_req, note)
        if extended_days is not None:
            ext_note = (
                f"Simulation window automatically extended from {req.simulation_days} to {extended_days} days "
                f"so the uncalibrated FAO '{crop.aquacrop_template}' template could reach physiological harvest maturity."
            )
            for scenario in comparison.scenarios:
                scenario.assumptions_and_limitations.insert(0, ext_note)

    except HTTPException:
        raise

    except AquaCropUnavailableError as exc:
        raise HTTPException(
            status_code=503,
            detail={
                "reason": "aquacrop_unavailable",
                "message": str(exc),
            },
        ) from exc

    except KeyError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        ) from exc

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc)
        ) from exc

    except Exception as exc:
        logger.exception(
            "AquaCrop scenario comparison failed: %s",
            exc
        )

        raise HTTPException(
            status_code=502,
            detail={
                "reason": "simulation_failed",
                "message": str(exc),
            },
        ) from exc

    save_result(
        comparison.id,
        comparison.model_dump(mode="json")
    )

    for scenario in comparison.scenarios:
        save_result(
            scenario.id,
            scenario.model_dump(mode="json")
        )

    return comparison


# Retrieve Simulation Result
@app.get("/api/science/results/{result_id}")
def api_get_result(result_id: str) -> Dict[str, Any]:

    data = get_result(result_id)

    if data is None:
        raise HTTPException(
            status_code=404,
            detail=f"Simulation result '{result_id}' not found."
        )

    return data
