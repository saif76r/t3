"""Bangladesh SRDI-aligned soil texture & FAO AquaCrop reference hydraulic profiles.

Important provenance note:
Hydraulic values below (SAT, FC, PWP, Ksat) are FAO/USDA standard texture-class
reference defaults (Raes et al., AquaCrop Reference Manual Ch. 2 / Soil class library).
They are explicitly flagged `is_lab_measured=False` and `data_quality=MODERATE` until
replaced with measured SRDI soil-core lab analyses for a specific plot/upazila.
"""

from __future__ import annotations

from typing import Dict, List, Optional

from scientific_engine.models import DataQualityLevel, SoilProfileSpec

SOIL_PROFILES: Dict[str, SoilProfileSpec] = {
    "loam": SoilProfileSpec(
        id="loam",
        name_en="Loam (FAO/SRDI Floodplain Reference)",
        name_bn="দোআঁশ মাটি (FAO/SRDI রেফারেন্স)",
        texture_class="Loam",
        aquacrop_soil_type="Loam",
        layer_depth_m=1.2,
        sat_vol_pct=46.0,
        fc_vol_pct=31.0,
        pwp_vol_pct=15.0,
        ksat_mm_day=500.0,
        groundwater_note="Shallow seasonal water table possible during monsoon; specify measured depth if available.",
        data_source="FAO AquaCrop standard texture library (Loam), mapped to SRDI loam soils (unmeasured plot default).",
        data_quality=DataQualityLevel.MODERATE,
        is_lab_measured=False,
    ),
    "silt_loam": SoilProfileSpec(
        id="silt_loam",
        name_en="Silt Loam (Active Alluvial Floodplain)",
        name_bn="পলি দোআঁশ মাটি (নদীবিধৌত সমভূমি)",
        texture_class="Silt Loam",
        aquacrop_soil_type="SiltLoam",
        layer_depth_m=1.2,
        sat_vol_pct=46.0,
        fc_vol_pct=33.0,
        pwp_vol_pct=13.0,
        ksat_mm_day=575.0,
        groundwater_note="Typical Brahmaputra/Ganges/Meghna floodplain profile; seasonal capillary rise varies by AEZ.",
        data_source="FAO AquaCrop standard texture library (SiltLoam), mapped to SRDI silt-loam AEZs.",
        data_quality=DataQualityLevel.MODERATE,
        is_lab_measured=False,
    ),
    "clay_loam": SoilProfileSpec(
        id="clay_loam",
        name_en="Clay Loam (Irrigated Paddy Reference)",
        name_bn="এঁটেল দোআঁশ মাটি (ধান চাষ রেফারেন্স)",
        texture_class="Clay Loam",
        aquacrop_soil_type="ClayLoam",
        layer_depth_m=1.2,
        sat_vol_pct=50.0,
        fc_vol_pct=39.0,
        pwp_vol_pct=23.0,
        ksat_mm_day=125.0,
        groundwater_note="Good water retention for paddy rice; puddling reduces topsoil percolation.",
        data_source="FAO AquaCrop standard texture library (ClayLoam), mapped to SRDI clay-loam soils.",
        data_quality=DataQualityLevel.MODERATE,
        is_lab_measured=False,
    ),
    "sandy_loam": SoilProfileSpec(
        id="sandy_loam",
        name_en="Sandy Loam (Light Terrace / Levee)",
        name_bn="বেলে দোআঁশ মাটি (উঁচু জমি)",
        texture_class="Sandy Loam",
        aquacrop_soil_type="SandyLoam",
        layer_depth_m=1.2,
        sat_vol_pct=41.0,
        fc_vol_pct=22.0,
        pwp_vol_pct=10.0,
        ksat_mm_day=1200.0,
        groundwater_note="Rapid drainage; lower water-holding capacity increases drought stress sensitivity.",
        data_source="FAO AquaCrop standard texture library (SandyLoam), mapped to SRDI sandy-loam levees.",
        data_quality=DataQualityLevel.MODERATE,
        is_lab_measured=False,
    ),
    "clay": SoilProfileSpec(
        id="clay",
        name_en="Heavy Clay (Barind / Basin Reference)",
        name_bn="এঁটেল মাটি (বরেন্দ্র / বিল অঞ্চল)",
        texture_class="Clay",
        aquacrop_soil_type="Clay",
        layer_depth_m=1.2,
        sat_vol_pct=55.0,
        fc_vol_pct=54.0,
        pwp_vol_pct=39.0,
        ksat_mm_day=35.0,
        groundwater_note="Very low percolation; susceptible to waterlogging/aeration stress for non-paddy crops.",
        data_source="FAO AquaCrop standard texture library (Clay), mapped to SRDI heavy clay soils.",
        data_quality=DataQualityLevel.MODERATE,
        is_lab_measured=False,
    ),
    "paddy_soil": SoilProfileSpec(
        id="paddy_soil",
        name_en="Puddled Paddy Soil (Bunded Lowland)",
        name_bn="কাদাযুক্ত ধানের জমি (আইলবেষ্টিত নিচু জমি)",
        texture_class="Paddy (Clay Loam / Plow-pan)",
        aquacrop_soil_type="Paddy",
        layer_depth_m=1.0,
        sat_vol_pct=55.0,
        fc_vol_pct=50.0,
        pwp_vol_pct=32.0,
        ksat_mm_day=15.0,
        groundwater_note="Represents puddled lowland paddy with compacted plow pan restricting deep percolation.",
        data_source="AquaCrop-OSPy built-in 'Paddy' soil reference (verify plot plow-pan depth before local validation).",
        data_quality=DataQualityLevel.MODERATE,
        is_lab_measured=False,
    ),
}


def list_soil_profiles() -> List[SoilProfileSpec]:
    return list(SOIL_PROFILES.values())


def get_soil_profile(profile_id: str) -> Optional[SoilProfileSpec]:
    return SOIL_PROFILES.get(profile_id.strip().lower())
