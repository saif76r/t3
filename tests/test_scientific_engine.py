"""Unit, integration, and scientific-integrity tests for scientific_engine."""

from __future__ import annotations

import math
from datetime import date

import pytest

from scientific_engine.weather.fao56_eto import (
    adjust_wind_speed_to_2m,
    compute_fao56_penman_monteith_eto,
)


def test_fao56_penman_monteith_bangladesh_dry_day():
    eto, method = compute_fao56_penman_monteith_eto(
        day_date=date(2025, 3, 15),
        latitude_deg=24.8465,
        tmin_c=19.0,
        tmax_c=31.0,
        solar_rad_mj_m2_day=21.5,
        rh_mean_pct=58.0,
        wind_2m_m_s=2.1,
        elevation_m=20.0,
    )
    assert method == "fao56_penman_monteith"
    # Physically expected Bangladesh March ETo is roughly 3.5–6.5 mm/day
    assert 3.0 <= eto <= 7.0


def test_fao56_hargreaves_fallback_when_radiation_missing():
    eto, method = compute_fao56_penman_monteith_eto(
        day_date=date(2025, 3, 15),
        latitude_deg=24.8465,
        tmin_c=19.0,
        tmax_c=31.0,
        solar_rad_mj_m2_day=None,
        rh_mean_pct=None,
        wind_2m_m_s=None,
    )
    assert method == "hargreaves_samani_fallback"
    assert eto > 0.0


def test_wind_adjustment_to_2m():
    u10 = 3.0
    u2 = adjust_wind_speed_to_2m(u10, 10.0)
    assert round(u2, 2) == 2.24
    assert math.isclose(adjust_wind_speed_to_2m(2.5, 2.0), 2.5, rel_tol=1e-6)


def test_validation_metrics_exact_values():
    pytest.importorskip("pydantic")
    from scientific_engine.validation.metrics import compute_validation_metrics

    obs = [5.0, 6.0, 7.0, 8.0]
    sim = [5.5, 5.5, 7.0, 7.5]
    m = compute_validation_metrics(obs, sim)
    assert m.n_samples == 4
    assert math.isclose(m.mae, 0.375, rel_tol=1e-4)
    assert math.isclose(m.rmse, math.sqrt(0.75 / 4.0), rel_tol=1e-4)
    assert m.r_squared is not None and m.r_squared > 0.8
    assert m.nrmse_pct is not None and m.nrmse_pct < 10.0
    # sum(obs - sim) = 0.5; sum(obs) = 26 -> PBIAS ≈ +1.92%
    assert math.isclose(m.pbias_pct or 0.0, (0.5 / 26.0) * 100.0, abs_tol=0.05)


def test_validation_metrics_rejects_mismatched_lengths():
    pytest.importorskip("pydantic")
    from scientific_engine.validation.metrics import compute_validation_metrics

    with pytest.raises(ValueError):
        compute_validation_metrics([1.0, 2.0], [1.0])


def test_crop_registry_rice_supported_and_unsupported_crops_blocked():
    pytest.importorskip("pydantic")
    from scientific_engine.crop_registry.registry import (
        list_crops,
        resolve_crop_and_cultivar,
    )
    from scientific_engine.models import AquaCropCompatibility, ValidationStatus

    crops = {c.id: c for c in list_crops()}
    assert crops["rice"].aquacrop_compatibility == AquaCropCompatibility.SUPPORTED_DEFAULT_FAO
    rice_entry, brri28 = resolve_crop_and_cultivar("rice", "brri_dhan28")
    assert rice_entry.aquacrop_template == "PaddyRice"
    assert brri28.validation_status == ValidationStatus.UNVALIDATED_DEFAULT_FAO
    assert brri28.parameter_overrides == {}

    for unsupported_id in ("banana", "brinjal", "cucumber"):
        assert crops[unsupported_id].aquacrop_compatibility == AquaCropCompatibility.UNSUPPORTED
        with pytest.raises(ValueError, match="unsupported"):
            resolve_crop_and_cultivar(unsupported_id, "any")


def test_calibration_validation_leakage_guard():
    pytest.importorskip("pydantic")
    from scientific_engine.calibration.runner import FieldTrialRecord, evaluate_cultivar_validation
    from scientific_engine.models import ValidationStatus

    records = [
        FieldTrialRecord("t1", "calibration", "BRRI", "Bogura", "rice", "brri_dhan28", "boro", 2022, 6.2, 6.1),
        FieldTrialRecord("t1", "validation", "BRRI", "Bogura", "rice", "brri_dhan28", "boro", 2022, 6.2, 6.1),
    ]
    with pytest.raises(ValueError, match="leakage"):
        evaluate_cultivar_validation(records)

    clean_records = [
        FieldTrialRecord("c1", "calibration", "BRRI", "Gazipur", "rice", "brri_dhan28", "boro", 2022, 6.0, 6.1),
        FieldTrialRecord("v1", "validation", "BRRI", "Bogura", "rice", "brri_dhan28", "boro", 2023, 5.8, 5.9),
    ]
    status, cal_m, val_m, _notes = evaluate_cultivar_validation(clean_records)
    # Only 1 independent validation trial (< 5 minimum) -> must NOT claim validated
    assert status == ValidationStatus.CALIBRATED_PENDING_VALIDATION
    assert cal_m is not None and val_m is not None


def test_fastapi_endpoints_and_no_fake_fallback():
    pytest.importorskip("fastapi")
    pytest.importorskip("httpx")
    from fastapi.testclient import TestClient
    from scientific_engine.main import app

    client = TestClient(app)

    r_health = client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["status"] == "ok"

    r_crops = client.get("/api/science/crops")
    assert r_crops.status_code == 200
    ids = {c["id"] for c in r_crops.json()}
    assert {"rice", "wheat", "maize", "potato", "tomato", "banana", "brinjal", "cucumber"}.issubset(ids)

    r_cultivars = client.get("/api/science/crops/rice/cultivars")
    assert r_cultivars.status_code == 200
    assert any(cv["id"] == "brri_dhan28" for cv in r_cultivars.json())

    r_soils = client.get("/api/science/soil-profiles")
    assert r_soils.status_code == 200
    assert len(r_soils.json()) >= 5

    # Unsupported crop MUST return HTTP 422 (never fabricated yield)
    r_unsup = client.post(
        "/api/science/simulate",
        json={
            "crop_id": "brinjal",
            "cultivar_id": "default",
            "season": "rabi",
            "district": "Bogura",
            "soil_profile_id": "loam",
            "planting_date": "2024-11-15",
        },
    )
    assert r_unsup.status_code == 422

    # Missing result ID MUST return HTTP 404
    assert client.get("/api/science/results/does-not-exist").status_code == 404


def test_real_aquacrop_rice_simulation_smoke():
    """Runs a real end-to-end PaddyRice AquaCrop simulation when `aquacrop` is installed."""
    aquacrop = pytest.importorskip("aquacrop")
    assert aquacrop is not None

    import pandas as pd
    from scientific_engine.aquacrop.runner import run_aquacrop_simulation
    from scientific_engine.models import DataQualityLevel, DataQualityReport, SimulationRequest

    dates = pd.date_range("2024-01-01", periods=160, freq="D")
    weather_df = pd.DataFrame(
        {
            "Date": dates,
            "MinTemp": [16.0 + (i % 10) * 0.6 for i in range(len(dates))],
            "MaxTemp": [28.0 + (i % 10) * 0.5 for i in range(len(dates))],
            "Precipitation": [2.0 if i % 7 == 0 else 0.0 for i in range(len(dates))],
            "ReferenceET": [4.2 for _ in range(len(dates))],
        }
    )
    req = SimulationRequest(
        crop_id="rice",
        cultivar_id="brri_dhan28",
        season="boro",
        district="Bogura",
        soil_profile_id="paddy_soil",
        planting_date=date(2024, 1, 10),
        simulation_days=145,
    )
    wq = DataQualityReport(level=DataQualityLevel.HIGH, source="synthetic_unit_test_fixture", eto_method="fixed_test")
    result = run_aquacrop_simulation(req, weather_df, wq)
    assert result.yield_ton_ha >= 0.0
    assert result.biomass_ton_ha >= result.yield_ton_ha
    assert 0.0 <= result.harvest_index <= 1.0
    assert result.model_name == "FAO AquaCrop-OSPy"
