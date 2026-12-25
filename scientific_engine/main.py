
"""FastAPI entrypoint for KrishiGuide FAO AquaCrop Scientific Engine (Render deployment)."""

from __future__ import annotations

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
async def _prepare_weather_for_request(req: SimulationRequest):

    # NASA POWER daily archive lags approximately 2-4 days
    latest_available = date.today() - timedelta(days=3)

    requested_end = req.planting_date + timedelta(
        days=req.simulation_days
    )

    end_date = min(requested_end, latest_available)

    if req.planting_date >= latest_available - timedelta(days=29):
        raise HTTPException(
            status_code=422,
            detail=(
                "Insufficient historical weather window for AquaCrop simulation. "
                "Select a planting date at least 35 days in the past "
                "(NASA POWER has a 2–4 day lag)."
            ),
        )

    try:
        return await fetch_aquacrop_weather(
            district=req.district,
            start_date=req.planting_date,
            end_date=end_date,
            latitude=req.latitude,
            longitude=req.longitude,
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc)
        ) from exc

    except Exception as exc:
        logger.exception(
            "Weather fetch failed for %s: %s",
            req.district,
            exc
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to fetch verified daily weather data "
                f"from NASA POWER: {exc}"
            ),
        ) from exc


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

    weather_df, weather_quality = await _prepare_weather_for_request(req)

    try:
        result = run_aquacrop_simulation(
            req=req,
            weather_df=weather_df,
            weather_quality=weather_quality
        )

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

    weather_df, weather_quality = await _prepare_weather_for_request(req)

    try:
        comparison = run_scenario_comparison(
            base_req=req,
            weather_df=weather_df,
            weather_quality=weather_quality,
        )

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
