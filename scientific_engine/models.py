"""Pydantic schemas for the KrishiGuide FAO AquaCrop scientific API."""

from __future__ import annotations

from datetime import date
from enum import Enum
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field, field_validator


class AquaCropCompatibility(str, Enum):
    SUPPORTED_DEFAULT_FAO = "supported_default_fao"
    SUPPORTED_CALIBRATED = "supported_calibrated"
    UNSUPPORTED = "unsupported"


class ValidationStatus(str, Enum):
    UNVALIDATED_DEFAULT_FAO = "unvalidated_default_fao"
    CALIBRATED_PENDING_VALIDATION = "calibrated_pending_validation"
    VALIDATED_INDEPENDENT_TRIALS = "validated_independent_trials"
    UNSUPPORTED = "unsupported"


class DataQualityLevel(str, Enum):
    HIGH = "high"
    MODERATE = "moderate"
    LOW = "low"
    UNAVAILABLE = "unavailable"


class IrrigationPractice(str, Enum):
    RAINFED = "rainfed"
    CURRENT_PRACTICE = "current_practice"
    IMPROVED_AWD = "improved_awd"
    NET_REQUIREMENT = "net_requirement"


class PlantingMethod(str, Enum):
    TRANSPLANTED = "transplanted"
    DIRECT_SEEDED = "direct_seeded"


class CultivarInfo(BaseModel):
    id: str
    crop_id: str
    name_en: str
    name_bn: str
    season_tag: str
    aquacrop_template: Optional[str] = None
    parameter_version: str
    validation_status: ValidationStatus
    parameter_overrides: Dict[str, float] = Field(
        default_factory=dict,
        description="Only peer-reviewed/trial-calibrated overrides; empty means unmodified FAO default template.",
    )
    maturity_days_reference: Optional[str] = Field(
        default=None,
        description="Published BRRI/BARI agronomic reference range (informational only; not invented model parameters).",
    )
    provenance: str
    notes: str


class CropRegistryEntry(BaseModel):
    id: str
    name_en: str
    name_bn: str
    aquacrop_compatibility: AquaCropCompatibility
    aquacrop_template: Optional[str] = None
    supported_seasons: List[str]
    model_notes: str
    model_notes_bn: Optional[str] = None
    scientific_references: List[str]
    cultivars: List[CultivarInfo] = Field(default_factory=list)


class SoilProfileSpec(BaseModel):
    id: str
    name_en: str
    name_bn: str
    texture_class: str
    aquacrop_soil_type: Optional[str] = None
    layer_depth_m: float = Field(gt=0)
    sat_vol_pct: float = Field(gt=0, lt=100)
    fc_vol_pct: float = Field(gt=0, lt=100)
    pwp_vol_pct: float = Field(gt=0, lt=100)
    ksat_mm_day: float = Field(gt=0)
    groundwater_note: str
    data_source: str
    data_quality: DataQualityLevel = DataQualityLevel.MODERATE
    is_lab_measured: bool = False


class DataQualityReport(BaseModel):
    level: DataQualityLevel
    source: str
    eto_method: Optional[str] = None
    missing_days_pct: Optional[float] = None
    coverage_days: Optional[int] = None
    bmd_status: Optional[str] = None
    warnings: List[str] = Field(default_factory=list)


class GrowthMilestone(BaseModel):
    dap: int
    date: str
    canopy_cover_pct: Optional[float] = None
    biomass_ton_ha: Optional[float] = None
    root_depth_m: Optional[float] = None
    depletion_mm: Optional[float] = None


class WaterStressSummary(BaseModel):
    days_with_expansion_stress: int = 0
    days_with_stomatal_stress: int = 0
    days_with_senescence_stress: int = 0
    days_with_aeration_stress: int = 0
    mean_expansion_factor: Optional[float] = None
    mean_stomatal_factor: Optional[float] = None
    seasonal_transpiration_mm: Optional[float] = None
    seasonal_evaporation_mm: Optional[float] = None
    seasonal_irrigation_mm: Optional[float] = None
    seasonal_rainfall_mm: Optional[float] = None
    summary_note: str


class FieldManagementInput(BaseModel):
    irrigation_practice: IrrigationPractice = IrrigationPractice.CURRENT_PRACTICE
    planting_method: PlantingMethod = PlantingMethod.TRANSPLANTED
    plant_population_per_m2: Optional[float] = Field(default=None, gt=0, le=500)
    mulch_cover_pct: float = Field(default=0.0, ge=0.0, le=100.0)
    bunds_enabled: bool = True
    bund_height_m: float = Field(default=0.15, ge=0.0, le=0.5)
    weed_management_pct: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    fertilizer_management: Optional[Literal["optimal", "moderate", "low", "unknown"]] = "unknown"


class SimulationRequest(BaseModel):
    crop_id: str = Field(min_length=1, max_length=40)
    cultivar_id: str = Field(min_length=1, max_length=64)
    season: str = Field(min_length=1, max_length=40)
    district: str = Field(min_length=1, max_length=80)
    latitude: Optional[float] = Field(default=None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(default=None, ge=-180.0, le=180.0)
    soil_profile_id: str = Field(min_length=1, max_length=64)
    soil_ph: Optional[float] = Field(default=None, ge=3.5, le=9.5)
    initial_moisture: Literal["FC", "WP", "SAT"] = "FC"
    groundwater_depth_m: Optional[float] = Field(default=None, gt=0.1, le=20.0)
    planting_date: date
    simulation_days: int = Field(default=165, ge=60, le=365)
    co2_ppm: Optional[float] = Field(default=None, ge=350.0, le=1000.0)
    management: FieldManagementInput = Field(default_factory=FieldManagementInput)
    farmer_notes: Optional[str] = Field(default=None, max_length=500)

    @field_validator("crop_id", "cultivar_id", "soil_profile_id", "season")
    @classmethod
    def normalize_id(cls, v: str) -> str:
        return v.strip().lower()


class SimulationResult(BaseModel):
    id: str
    status: Literal["completed"] = "completed"
    scenario_id: Optional[str] = None
    scenario_label_en: Optional[str] = None
    scenario_label_bn: Optional[str] = None
    crop_id: str
    crop_name_en: str
    crop_name_bn: str
    cultivar_id: str
    cultivar_name_en: str
    cultivar_name_bn: str
    season: str
    district: str
    planting_date: str
    harvest_date: Optional[str] = None
    yield_ton_ha: float
    biomass_ton_ha: float
    harvest_index: float = Field(description="Fraction (0-1) derived from AquaCrop Dry yield / Biomass or AquaCrop output.")
    water_productivity_kg_m3: Optional[float] = None
    water_stress: WaterStressSummary
    growth_summary: Dict[str, Optional[float]] = Field(default_factory=dict)
    growth_timeline: List[GrowthMilestone] = Field(default_factory=list)
    weather_quality: DataQualityReport
    soil_quality: DataQualityReport
    cultivar_validation_status: ValidationStatus
    model_name: str = "FAO AquaCrop-OSPy"
    model_version: str
    parameter_version: str
    assumptions_and_limitations: List[str] = Field(default_factory=list)
    scientific_references: List[str] = Field(default_factory=list)
    created_at: str


class ScenarioDelta(BaseModel):
    scenario_id: str
    label_en: str
    label_bn: str
    yield_ton_ha: float
    yield_diff_vs_current_ton_ha: float
    yield_diff_vs_current_pct: Optional[float] = None
    biomass_diff_vs_current_ton_ha: float
    water_productivity_diff_kg_m3: Optional[float] = None
    irrigation_diff_mm: Optional[float] = None


class ScenarioComparisonResponse(BaseModel):
    id: str
    status: Literal["completed"] = "completed"
    baseline_scenario_id: str = "current_practice"
    scenarios: List[SimulationResult]
    deltas: List[ScenarioDelta]
    created_at: str


class ValidationMetrics(BaseModel):
    n_samples: int
    rmse: float
    mae: float
    r_squared: Optional[float] = None
    nrmse_pct: Optional[float] = None
    pbias_pct: Optional[float] = None
