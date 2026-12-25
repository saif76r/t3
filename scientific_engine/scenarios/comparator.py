"""Runs three independent AquaCrop simulations for honest scenario comparison."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import List

import pandas as pd

from scientific_engine.aquacrop.runner import run_aquacrop_simulation
from scientific_engine.models import (
    DataQualityReport,
    IrrigationPractice,
    ScenarioComparisonResponse,
    ScenarioDelta,
    SimulationRequest,
    SimulationResult,
)


def run_scenario_comparison(
    base_req: SimulationRequest,
    weather_df: pd.DataFrame,
    weather_quality: DataQualityReport,
) -> ScenarioComparisonResponse:
    """Execute 3 separate AquaCrop runs:

    1. current_practice: Farmer's selected practice (or baseline conventional irrigation)
    2. improved_irrigation: Stage-sensitive AWD / SMT threshold irrigation
    3. optimized_management: Improved irrigation + bunds + 50% surface mulch cover
    """
    scenario_specs = [
        (
            "current_practice",
            "Current Farming Practice",
            "বর্তমান চাষ পদ্ধতি",
            base_req.model_copy(deep=True),
        ),
        (
            "improved_irrigation",
            "Improved Irrigation (Stage-SMT / AWD)",
            "উন্নত সেচ ব্যবস্থাপনা (AWD / ধাপভিত্তিক)",
            base_req.model_copy(
                deep=True,
                update={
                    "management": base_req.management.model_copy(
                        update={"irrigation_practice": IrrigationPractice.IMPROVED_AWD}
                    )
                },
            ),
        ),
        (
            "optimized_management",
            "Optimized Management (AWD + Bunds + Mulch)",
            "উন্নত সমন্বিত ব্যবস্থাপনা (AWD + আইল + মালচিং)",
            base_req.model_copy(
                deep=True,
                update={
                    "management": base_req.management.model_copy(
                        update={
                            "irrigation_practice": IrrigationPractice.NET_REQUIREMENT,
                            "bunds_enabled": True,
                            "bund_height_m": max(0.15, base_req.management.bund_height_m),
                            "mulch_cover_pct": max(50.0, base_req.management.mulch_cover_pct),
                        }
                    )
                },
            ),
        ),
    ]

    results: List[SimulationResult] = []
    for scenario_id, label_en, label_bn, s_req in scenario_specs:
        res = run_aquacrop_simulation(
            req=s_req,
            weather_df=weather_df,
            weather_quality=weather_quality,
            scenario_id=scenario_id,
            scenario_label_en=label_en,
            scenario_label_bn=label_bn,
        )
        results.append(res)

    baseline = results[0]
    deltas: List[ScenarioDelta] = []
    for res in results:
        y_diff = round(res.yield_ton_ha - baseline.yield_ton_ha, 3)
        y_pct = (
            round((y_diff / baseline.yield_ton_ha) * 100.0, 2)
            if baseline.yield_ton_ha > 0
            else None
        )
        bm_diff = round(res.biomass_ton_ha - baseline.biomass_ton_ha, 3)
        wp_diff = (
            round(res.water_productivity_kg_m3 - baseline.water_productivity_kg_m3, 3)
            if res.water_productivity_kg_m3 is not None
            and baseline.water_productivity_kg_m3 is not None
            else None
        )
        irr_diff = (
            round(
                res.water_stress.seasonal_irrigation_mm
                - baseline.water_stress.seasonal_irrigation_mm,
                2,
            )
            if res.water_stress.seasonal_irrigation_mm is not None
            and baseline.water_stress.seasonal_irrigation_mm is not None
            else None
        )
        deltas.append(
            ScenarioDelta(
                scenario_id=res.scenario_id or "",
                label_en=res.scenario_label_en or "",
                label_bn=res.scenario_label_bn or "",
                yield_ton_ha=res.yield_ton_ha,
                yield_diff_vs_current_ton_ha=y_diff,
                yield_diff_vs_current_pct=y_pct,
                biomass_diff_vs_current_ton_ha=bm_diff,
                water_productivity_diff_kg_m3=wp_diff,
                irrigation_diff_mm=irr_diff,
            )
        )

    return ScenarioComparisonResponse(
        id=str(uuid.uuid4()),
        baseline_scenario_id="current_practice",
        scenarios=results,
        deltas=deltas,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
