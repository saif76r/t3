"""Process-based crop simulation runner powered strictly by FAO AquaCrop-OSPy.

Zero-Fabrication Guarantee:
- If the official `aquacrop` package is not installed, raises AquaCropUnavailableError.
- If a crop is unsupported or missing from the installed AquaCrop template library, raises ValueError.
- Never substitutes arbitrary scores, heuristic formulas, or copied crop parameters.
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import pandas as pd

from scientific_engine.crop_registry.registry import resolve_crop_and_cultivar
from scientific_engine.models import (
    DataQualityLevel,
    DataQualityReport,
    FieldManagementInput,
    GrowthMilestone,
    IrrigationPractice,
    SimulationRequest,
    SimulationResult,
    SoilProfileSpec,
    WaterStressSummary,
)
from scientific_engine.soil.srdi_profiles import get_soil_profile

logger = logging.getLogger(__name__)


class AquaCropUnavailableError(RuntimeError):
    """Raised when the official AquaCrop-OSPy runtime package is not installed."""


def _import_aquacrop() -> Tuple[Any, str]:
    try:
        import aquacrop  # type: ignore[import-not-found]
    except ImportError as exc:
        raise AquaCropUnavailableError(
            "Official 'aquacrop' (AquaCrop-OSPy) Python package is not installed on this server."
        ) from exc
    version = str(getattr(aquacrop, "__version__", "unknown"))
    return aquacrop, version


def _pick_column(df: pd.DataFrame, candidates: List[str]) -> Optional[str]:
    lower_map = {str(col).strip().lower(): col for col in df.columns}
    for name in candidates:
        if name in df.columns:
            return name
        found = lower_map.get(name.lower())
        if found is not None:
            return found
    return None


def _safe_float(val: Any, decimals: int = 3) -> Optional[float]:
    if val is None or pd.isna(val):
        return None
    try:
        f = float(val)
    except (TypeError, ValueError):
        return None
    if not pd.notna(f):
        return None
    return round(f, decimals)


def _build_irrigation_management(ac: Any, practice: IrrigationPractice) -> Any:
    IrrigationManagement = ac.IrrigationManagement
    if practice == IrrigationPractice.RAINFED:
        return IrrigationManagement(irrigation_method=0)
    if practice == IrrigationPractice.CURRENT_PRACTICE:
        # Conventional threshold irrigation (approximate SMT = 55% TAW across stages)
        return IrrigationManagement(irrigation_method=1, SMT=[55, 55, 55, 55])
    if practice == IrrigationPractice.IMPROVED_AWD:
        # Improved stage-sensitive SMT schedule (higher moisture protection at flowering/yield formation)
        return IrrigationManagement(irrigation_method=1, SMT=[65, 70, 80, 55])
    if practice == IrrigationPractice.NET_REQUIREMENT:
        # AquaCrop Net Irrigation Requirement mode (method 4, keep root-zone moisture >= 80% TAW)
        return IrrigationManagement(irrigation_method=4, NetIrrSMT=80)
    return IrrigationManagement(irrigation_method=0)


def _build_field_management(ac: Any, mngt: FieldManagementInput) -> Optional[Any]:
    FieldMngt = getattr(ac, "FieldMngt", None)
    if FieldMngt is None:
        return None
    kwargs: Dict[str, Any] = {
        "mulches": mngt.mulch_cover_pct > 0.0,
        "mulch_pct": float(mngt.mulch_cover_pct),
        "bunds": bool(mngt.bunds_enabled),
        "z_bund": float(mngt.bund_height_m if mngt.bunds_enabled else 0.0),
    }
    if mngt.weed_management_pct is not None:
        kwargs["weed_rc"] = max(0.0, min(100.0, 100.0 - float(mngt.weed_management_pct)))
    return FieldMngt(**kwargs)


def _build_soil(ac: Any, profile: SoilProfileSpec) -> Any:
    if profile.aquacrop_soil_type:
        return ac.Soil(soil_type=profile.aquacrop_soil_type)
    raise ValueError(f"Soil profile '{profile.id}' has no valid AquaCrop soil type mapping.")


def _infer_biomass_divisor(
    biomass_raw: float,
    yield_ton_ha: Optional[float] = None,
    hi_val: Optional[float] = None,
) -> float:
    """Infer exact divisor to convert AquaCrop biomass into tonne/ha.

    AquaCrop-OSPy versions report biomass as either g/m² (divide by 100),
    kg/ha (divide by 1000), or tonne/ha (divide by 1). When yield and HI
    are both available, verify the unit dimensionally via Y = B * HI.
    """
    if (
        yield_ton_ha is not None
        and yield_ton_ha > 0
        and hi_val is not None
        and hi_val > 0
        and biomass_raw > 0
    ):
        ratio = (biomass_raw * hi_val) / yield_ton_ha
        if 500.0 <= ratio <= 2000.0:
            return 1000.0
        if 50.0 <= ratio <= 200.0:
            return 100.0
        if 0.5 <= ratio <= 2.0:
            return 1.0
    # AquaCrop-OSPy internal default for crop_growth['biomass'] is g/m² (÷100 = tonne/ha)
    if biomass_raw > 5000.0:
        return 1000.0
    if biomass_raw > 100.0:
        return 100.0
    return 1.0


def _extract_growth_timeline(
    growth_df: Optional[pd.DataFrame],
    biomass_divisor: float = 100.0,
) -> Tuple[List[GrowthMilestone], Dict[str, Optional[float]]]:
    if growth_df is None or growth_df.empty:
        return [], {}

    cc_col = _pick_column(growth_df, ["canopy_cover", "CC", "canopy_cover_ns"])
    bm_col = _pick_column(growth_df, ["biomass", "B", "Biomass"])
    zr_col = _pick_column(growth_df, ["z_root", "Zr", "root_depth"])
    dep_col = _pick_column(growth_df, ["depletion", "Dr", "root_zone_depletion"])
    date_col = _pick_column(growth_df, ["date", "Date", "time_step"])
    dap_col = _pick_column(growth_df, ["dap", "DAP", "time_step_counter"])

    # Exclude trailing post-harvest rows where AquaCrop resets DAP to 0
    timeline_df = growth_df
    if dap_col:
        dap_numeric = pd.to_numeric(growth_df[dap_col], errors="coerce")
        active_df = growth_df[dap_numeric > 0]
        if not active_df.empty:
            timeline_df = active_df

    total_rows = len(timeline_df)
    step = max(1, total_rows // 10)
    indices = sorted(set(list(range(0, total_rows, step)) + [total_rows - 1]))

    milestones: List[GrowthMilestone] = []
    for idx in indices:
        row = timeline_df.iloc[idx]
        dap_val = int(row[dap_col]) if dap_col and pd.notna(row[dap_col]) else idx + 1
        d_raw = row[date_col] if date_col else None
        date_str = str(d_raw)[:10] if d_raw is not None and pd.notna(d_raw) else f"DAP+{dap_val}"
        cc_val = _safe_float(row[cc_col], 3) if cc_col else None
        cc_pct = round(cc_val * 100.0, 1) if cc_val is not None and cc_val <= 1.05 else cc_val
        bm_raw = _safe_float(row[bm_col], 3) if bm_col else None
        bm_ton_ha = round(bm_raw / biomass_divisor, 3) if bm_raw is not None else None
        milestones.append(
            GrowthMilestone(
                dap=dap_val,
                date=date_str,
                canopy_cover_pct=cc_pct,
                biomass_ton_ha=bm_ton_ha,
                root_depth_m=_safe_float(row[zr_col], 3) if zr_col else None,
                depletion_mm=_safe_float(row[dep_col], 2) if dep_col else None,
            )
        )

    max_cc = None
    if cc_col:
        raw_max = _safe_float(timeline_df[cc_col].max(), 3)
        max_cc = round(raw_max * 100.0, 1) if raw_max is not None and raw_max <= 1.05 else raw_max

    summary: Dict[str, Optional[float]] = {
        "max_canopy_cover_pct": max_cc,
        "max_root_depth_m": _safe_float(timeline_df[zr_col].max(), 3) if zr_col else None,
        "simulated_days": float(total_rows),
    }
    return milestones, summary


def _extract_water_stress(
    growth_df: Optional[pd.DataFrame],
    flux_df: Optional[pd.DataFrame],
    final_row: pd.Series,
    weather_df: pd.DataFrame,
) -> WaterStressSummary:
    days_exp = days_sto = days_sen = days_aer = 0
    mean_exp: Optional[float] = None
    mean_sto: Optional[float] = None

    if growth_df is not None and not growth_df.empty:
        k_exp_col = _pick_column(growth_df, ["k_exp", "Kexp", "stress_exp"])
        k_sto_col = _pick_column(growth_df, ["k_sto", "Ksto", "stress_sto"])
        k_sen_col = _pick_column(growth_df, ["k_sen", "Ksen", "stress_sen"])
        k_aer_col = _pick_column(growth_df, ["k_aer", "Kaer", "stress_aer"])

        if k_exp_col:
            s = pd.to_numeric(growth_df[k_exp_col], errors="coerce").dropna()
            if not s.empty:
                days_exp = int((s < 0.99).sum())
                mean_exp = round(float(s.mean()), 3)
        if k_sto_col:
            s = pd.to_numeric(growth_df[k_sto_col], errors="coerce").dropna()
            if not s.empty:
                days_sto = int((s < 0.99).sum())
                mean_sto = round(float(s.mean()), 3)
        if k_sen_col:
            s = pd.to_numeric(growth_df[k_sen_col], errors="coerce").dropna()
            if not s.empty:
                days_sen = int((s < 0.99).sum())
        if k_aer_col:
            s = pd.to_numeric(growth_df[k_aer_col], errors="coerce").dropna()
            if not s.empty:
                days_aer = int((s < 0.99).sum())

    tr_mm = evap_mm = None
    if flux_df is not None and not flux_df.empty:
        tr_col = _pick_column(flux_df, ["Tr", "tr", "transpiration"])
        es_col = _pick_column(flux_df, ["Es", "es", "evaporation"])
        if tr_col:
            tr_mm = _safe_float(pd.to_numeric(flux_df[tr_col], errors="coerce").sum(), 2)
        if es_col:
            evap_mm = _safe_float(pd.to_numeric(flux_df[es_col], errors="coerce").sum(), 2)

    irr_col = _pick_column(pd.DataFrame([final_row]), ["Seasonal irrigation (mm)", "Seasonal irrigation"])
    irr_mm = _safe_float(final_row[irr_col], 2) if irr_col else None
    rain_mm = _safe_float(pd.to_numeric(weather_df["Precipitation"], errors="coerce").sum(), 2)

    if days_sto == 0 and days_exp == 0:
        note = "Minimal or no simulated water stress detected under this scenario."
    elif days_sto >= 20 or days_sen >= 10:
        note = (
            f"Significant water stress simulated ({days_sto} stomatal-stress days, "
            f"{days_sen} senescence-stress days)."
        )
    else:
        note = (
            f"Moderate water stress simulated ({days_exp} expansion-stress days, "
            f"{days_sto} stomatal-stress days)."
        )

    return WaterStressSummary(
        days_with_expansion_stress=days_exp,
        days_with_stomatal_stress=days_sto,
        days_with_senescence_stress=days_sen,
        days_with_aeration_stress=days_aer,
        mean_expansion_factor=mean_exp,
        mean_stomatal_factor=mean_sto,
        seasonal_transpiration_mm=tr_mm,
        seasonal_evaporation_mm=evap_mm,
        seasonal_irrigation_mm=irr_mm,
        seasonal_rainfall_mm=rain_mm,
        summary_note=note,
    )


def run_aquacrop_simulation(
    req: SimulationRequest,
    weather_df: pd.DataFrame,
    weather_quality: DataQualityReport,
    scenario_id: Optional[str] = None,
    scenario_label_en: Optional[str] = None,
    scenario_label_bn: Optional[str] = None,
) -> SimulationResult:
    """Execute one real FAO AquaCrop-OSPy simulation and return verified results."""
    ac, ac_version = _import_aquacrop()
    crop_entry, cultivar = resolve_crop_and_cultivar(req.crop_id, req.cultivar_id)

    soil_profile = get_soil_profile(req.soil_profile_id)
    if soil_profile is None:
        raise KeyError(f"Unknown soil_profile_id '{req.soil_profile_id}'.")

    if weather_df.empty or len(weather_df) < 30:
        raise RuntimeError("Weather dataset is empty or shorter than 30 days; cannot run AquaCrop.")

    template_name = cultivar.aquacrop_template or crop_entry.aquacrop_template
    if not template_name:
        raise ValueError(f"No AquaCrop template registered for crop '{crop_entry.id}'.")

    planting_mmdd = req.planting_date.strftime("%m/%d")
    sim_start = pd.Timestamp(req.planting_date).strftime("%Y/%m/%d")
    max_weather_date = pd.to_datetime(weather_df["Date"]).max().date()
    requested_end = req.planting_date + timedelta(days=req.simulation_days)
    sim_end = min(requested_end, max_weather_date).strftime("%Y/%m/%d")

    crop_obj = ac.Crop(template_name, planting_date=planting_mmdd)
    soil_obj = _build_soil(ac, soil_profile)
    init_wc = ac.InitialWaterContent(value=[req.initial_moisture])
    irr_mngt = _build_irrigation_management(ac, req.management.irrigation_practice)
    field_mngt = _build_field_management(ac, req.management)

    model_kwargs: Dict[str, Any] = {
        "sim_start_time": sim_start,
        "sim_end_time": sim_end,
        "weather_df": weather_df[["MinTemp", "MaxTemp", "Precipitation", "ReferenceET", "Date"]].copy(),
        "soil": soil_obj,
        "crop": crop_obj,
        "initial_water_content": init_wc,
        "irrigation_management": irr_mngt,
    }
    if field_mngt is not None:
        model_kwargs["field_management"] = field_mngt

    if req.groundwater_depth_m is not None and hasattr(ac, "GroundWater"):
        model_kwargs["groundwater"] = ac.GroundWater(
            water_table="Y",
            dates=[sim_start],
            values=[float(req.groundwater_depth_m)],
        )

    logger.info(
        "Running AquaCrop-OSPy %s for crop=%s (%s), cultivar=%s, district=%s, scenario=%s",
        ac_version,
        crop_entry.id,
        template_name,
        cultivar.id,
        req.district,
        scenario_id or "single",
    )

    model = ac.AquaCropModel(**model_kwargs)
    model.run_model(till_termination=True)

    results_df = model.get_simulation_results()
    if results_df is None or results_df.empty:
        raise RuntimeError(
            f"AquaCrop '{template_name}' finished {sim_start}–{sim_end} without reaching harvest maturity. "
            "Increase simulation_days (e.g., 210+ days for Wheat, 160+ for Maize) so the crop cycle completes."
        )

    final_row = results_df.iloc[0]
    yield_col = _pick_column(results_df, ["Dry yield (tonne/ha)", "Yield (tonne/ha)", "Dry yield"])
    if yield_col is None:
        raise RuntimeError("AquaCrop output table did not contain a yield column.")

    yield_ton_ha = _safe_float(final_row[yield_col], 3)
    if yield_ton_ha is None:
        raise RuntimeError("AquaCrop produced a non-numeric yield value.")

    growth_df = model.get_crop_growth() if hasattr(model, "get_crop_growth") else None
    flux_df = model.get_water_flux() if hasattr(model, "get_water_flux") else None

    hi_col = _pick_column(results_df, ["Harvest index", "Harvest Index", "HI"])
    hi_val = _safe_float(final_row[hi_col], 4) if hi_col else None
    if hi_val is None and growth_df is not None and not growth_df.empty:
        g_hi_col = _pick_column(
            growth_df, ["harvest_index_adj", "HI_adj", "harvest_index", "HI"]
        )
        if g_hi_col:
            hi_series = pd.to_numeric(growth_df[g_hi_col], errors="coerce").dropna()
            if not hi_series.empty:
                hi_val = _safe_float(hi_series.iloc[-1], 4)
    if hi_val is not None and hi_val > 1.0:
        hi_val = round(hi_val / 100.0, 4)

    biomass_col = _pick_column(
        results_df, ["Biomass (tonne/ha)", "Biomass (t/ha)", "Biomass"]
    )
    biomass_raw = _safe_float(final_row[biomass_col], 3) if biomass_col else None
    biomass_divisor = 1.0
    if biomass_raw is not None:
        biomass_divisor = (
            1.0
            if biomass_col and "tonne" in biomass_col.lower()
            else _infer_biomass_divisor(biomass_raw, yield_ton_ha, hi_val)
        )
    elif growth_df is not None and not growth_df.empty:
        g_bm_col = _pick_column(growth_df, ["biomass", "B", "Biomass"])
        if g_bm_col:
            bm_series = pd.to_numeric(growth_df[g_bm_col], errors="coerce").dropna()
            if not bm_series.empty:
                biomass_raw = _safe_float(bm_series.max(), 3)
                if biomass_raw is not None:
                    biomass_divisor = _infer_biomass_divisor(
                        biomass_raw, yield_ton_ha, hi_val
                    )

    if biomass_raw is None:
        logger.error(
            "Missing biomass column. results_cols=%s growth_cols=%s",
            list(results_df.columns),
            list(growth_df.columns) if growth_df is not None else None,
        )
        raise RuntimeError(
            "AquaCrop output tables did not contain a valid biomass value."
        )

    biomass_ton_ha = round(biomass_raw / biomass_divisor, 3)

    if hi_val is None:
        hi_val = round(yield_ton_ha / biomass_ton_ha, 4) if biomass_ton_ha > 0 else 0.0

    harvest_date_col = _pick_column(results_df, ["Harvest Date (YYYY/MM/DD)", "Harvest Date"])
    harvest_date_str = str(final_row[harvest_date_col])[:10] if harvest_date_col and pd.notna(final_row[harvest_date_col]) else None

    growth_timeline, growth_summary = _extract_growth_timeline(growth_df, biomass_divisor=biomass_divisor)
    water_stress = _extract_water_stress(growth_df, flux_df, final_row, weather_df)

    # Water productivity (kg grain dry yield per m³ crop transpiration, else total water supply)
    wp_kg_m3: Optional[float] = None
    if water_stress.seasonal_transpiration_mm and water_stress.seasonal_transpiration_mm > 0:
        # 1 tonne/ha = 1000 kg / 10000 m² = 0.1 kg/m²; 1 mm = 0.001 m³ / m²
        wp_kg_m3 = round((yield_ton_ha * 100.0) / water_stress.seasonal_transpiration_mm, 3)

    soil_warnings: List[str] = []
    if not soil_profile.is_lab_measured:
        soil_warnings.append(
            "Soil hydraulic properties (SAT/FC/PWP/Ksat) use FAO/USDA reference texture defaults mapped to SRDI classes, not plot-level lab measurements."
        )
    if req.soil_ph is not None and (req.soil_ph < 5.5 or req.soil_ph > 7.8):
        soil_warnings.append(
            f"Reported soil pH ({req.soil_ph}) is outside optimal neutral range; AquaCrop does not directly simulate pH nutrient fixation."
        )

    soil_quality = DataQualityReport(
        level=soil_profile.data_quality,
        source=soil_profile.data_source,
        warnings=soil_warnings,
    )

    limitations = [
        "Outputs are dry yield (tonne/ha) from FAO AquaCrop water-driven simulation (soil water balance, canopy development, transpiration, biomass, and HI).",
        "Pest, disease (e.g., Rice Blast, Potato Late Blight), salinity toxicity, and extreme cyclone lodging are not directly modeled in this Phase 1 configuration.",
        "BRRI/BARI cultivar-specific calibration and independent multi-location validation are pending; current status is transparently labeled.",
    ]

    result_id = str(uuid.uuid4())
    return SimulationResult(
        id=result_id,
        scenario_id=scenario_id,
        scenario_label_en=scenario_label_en,
        scenario_label_bn=scenario_label_bn,
        crop_id=crop_entry.id,
        crop_name_en=crop_entry.name_en,
        crop_name_bn=crop_entry.name_bn,
        cultivar_id=cultivar.id,
        cultivar_name_en=cultivar.name_en,
        cultivar_name_bn=cultivar.name_bn,
        season=req.season,
        district=req.district,
        planting_date=req.planting_date.isoformat(),
        harvest_date=harvest_date_str,
        yield_ton_ha=yield_ton_ha,
        biomass_ton_ha=biomass_ton_ha,
        harvest_index=hi_val,
        water_productivity_kg_m3=wp_kg_m3,
        water_stress=water_stress,
        growth_summary=growth_summary,
        growth_timeline=growth_timeline,
        weather_quality=weather_quality,
        soil_quality=soil_quality,
        cultivar_validation_status=cultivar.validation_status,
        model_name="FAO AquaCrop-OSPy",
        model_version=ac_version,
        parameter_version=cultivar.parameter_version,
        assumptions_and_limitations=limitations,
        scientific_references=crop_entry.scientific_references,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
