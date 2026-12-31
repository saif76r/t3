export type AquaCropCompatibility =
  | 'supported_default_fao'
  | 'supported_calibrated'
  | 'unsupported';

export type ValidationStatus =
  | 'unvalidated_default_fao'
  | 'calibrated_pending_validation'
  | 'validated_independent_trials'
  | 'unsupported';

export type DataQualityLevel = 'high' | 'moderate' | 'low' | 'unavailable';

export type IrrigationPractice =
  | 'rainfed'
  | 'current_practice'
  | 'improved_awd'
  | 'net_requirement';

export type PlantingMethod = 'transplanted' | 'direct_seeded';

export interface CultivarInfo {
  id: string;
  crop_id: string;
  name_en: string;
  name_bn: string;
  season_tag: string;
  aquacrop_template?: string | null;
  parameter_version: string;
  validation_status: ValidationStatus;
  maturity_days_reference?: string | null;
  provenance: string;
  notes: string;
}

export interface CropRegistryEntry {
  id: string;
  name_en: string;
  name_bn: string;
  aquacrop_compatibility: AquaCropCompatibility;
  aquacrop_template?: string | null;
  supported_seasons: string[];
  model_notes: string;
  model_notes_bn?: string;
  scientific_references: string[];
  cultivars: CultivarInfo[];
}

export interface SoilProfileSpec {
  id: string;
  name_en: string;
  name_bn: string;
  texture_class: string;
  aquacrop_soil_type?: string | null;
  layer_depth_m: number;
  sat_vol_pct: number;
  fc_vol_pct: number;
  pwp_vol_pct: number;
  ksat_mm_day: number;
  groundwater_note: string;
  data_source: string;
  data_quality: DataQualityLevel;
  is_lab_measured: boolean;
}

export interface DataQualityReport {
  level: DataQualityLevel;
  source: string;
  eto_method?: string | null;
  missing_days_pct?: number | null;
  coverage_days?: number | null;
  bmd_status?: string | null;
  warnings: string[];
}

export interface GrowthMilestone {
  dap: number;
  date: string;
  canopy_cover_pct?: number | null;
  biomass_ton_ha?: number | null;
  root_depth_m?: number | null;
  depletion_mm?: number | null;
}

export interface WaterStressSummary {
  days_with_expansion_stress: number;
  days_with_stomatal_stress: number;
  days_with_senescence_stress: number;
  days_with_aeration_stress: number;
  mean_expansion_factor?: number | null;
  mean_stomatal_factor?: number | null;
  seasonal_transpiration_mm?: number | null;
  seasonal_evaporation_mm?: number | null;
  seasonal_irrigation_mm?: number | null;
  seasonal_rainfall_mm?: number | null;
  summary_note: string;
}

export interface SimulationRequestPayload {
  crop_id: string;
  cultivar_id: string;
  season: string;
  district: string;
  latitude?: number;
  longitude?: number;
  soil_profile_id: string;
  soil_ph?: number | null;
  initial_moisture: 'FC' | 'WP' | 'SAT';
  groundwater_depth_m?: number | null;
  planting_date: string;
  simulation_days: number;
  management: {
    irrigation_practice: IrrigationPractice;
    planting_method: PlantingMethod;
    mulch_cover_pct: number;
    bunds_enabled: boolean;
    bund_height_m: number;
  };
  farmer_notes?: string;
}

export interface SimulationResult {
  id: string;
  status: 'completed';
  scenario_id?: string | null;
  scenario_label_en?: string | null;
  scenario_label_bn?: string | null;
  crop_id: string;
  crop_name_en: string;
  crop_name_bn: string;
  cultivar_id: string;
  cultivar_name_en: string;
  cultivar_name_bn: string;
  season: string;
  district: string;
  planting_date: string;
  harvest_date?: string | null;
  yield_ton_ha: number;
  biomass_ton_ha: number;
  harvest_index: number;
  water_productivity_kg_m3?: number | null;
  water_stress: WaterStressSummary;
  growth_summary: Record<string, number | null | undefined>;
  growth_timeline: GrowthMilestone[];
  weather_quality: DataQualityReport;
  soil_quality: DataQualityReport;
  cultivar_validation_status: ValidationStatus;
  model_name: string;
  model_version: string;
  parameter_version: string;
  assumptions_and_limitations: string[];
  scientific_references: string[];
  created_at: string;
}

export interface ScenarioDelta {
  scenario_id: string;
  label_en: string;
  label_bn: string;
  yield_ton_ha: number;
  yield_diff_vs_current_ton_ha: number;
  yield_diff_vs_current_pct?: number | null;
  biomass_diff_vs_current_ton_ha: number;
  water_productivity_diff_kg_m3?: number | null;
  irrigation_diff_mm?: number | null;
}

export interface ScenarioComparisonResponse {
  id: string;
  status: 'completed';
  baseline_scenario_id: string;
  scenarios: SimulationResult[];
  deltas: ScenarioDelta[];
  created_at: string;
}

export interface ScienceApiError {
  message: string;
  reason: string;
  status: number;
}

function parseErrorPayload(payload: any, status: number): ScienceApiError {
  const detail = payload?.detail;
  if (detail && typeof detail === 'object') {
    return {
      status,
      reason: typeof detail.reason === 'string' ? detail.reason : `http_${status}`,
      message: typeof detail.message === 'string' ? detail.message : 'Scientific simulation failed.',
    };
  }
  if (typeof detail === 'string') {
    return { status, reason: `http_${status}`, message: detail };
  }
  return {
    status,
    reason: typeof payload?.reason === 'string' ? payload.reason : `http_${status}`,
    message: typeof payload?.error === 'string' ? payload.error : 'Scientific simulation unavailable.',
  };
}

export async function runScenarioSimulation(
  payload: SimulationRequestPayload,
  signal?: AbortSignal
): Promise<{ ok: true; data: ScenarioComparisonResponse } | { ok: false; error: ScienceApiError }> {
  try {
    const res = await fetch('/api/science/scenarios', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      return { ok: false, error: parseErrorPayload(json, res.status) };
    }
    if (!json || !Array.isArray(json.scenarios) || json.scenarios.length === 0) {
      return {
        ok: false,
        error: {
          status: 502,
          reason: 'invalid_response',
          message: 'Scientific backend returned an incomplete simulation payload.',
        },
      };
    }
    return { ok: true, data: json as ScenarioComparisonResponse };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    return {
      ok: false,
      error: {
        status: 503,
        reason: 'network_error',
        message: 'Could not reach the scientific AquaCrop API service.',
      },
    };
  }
}

export async function fetchScienceCrops(signal?: AbortSignal): Promise<CropRegistryEntry[] | null> {
  try {
    const res = await fetch('/api/science/crops', { signal });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json) ? (json as CropRegistryEntry[]) : null;
  } catch {
    return null;
  }
}

export async function fetchScienceSoilProfiles(signal?: AbortSignal): Promise<SoilProfileSpec[] | null> {
  try {
    const res = await fetch('/api/science/soil-profiles', { signal });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json) ? (json as SoilProfileSpec[]) : null;
  } catch {
    return null;
  }
}

/** Convert verified tonne/ha yield to the farmer's selected display unit (exact physical conversion). */
export function convertTonHaToUnit(
  tonPerHa: number,
  unit: 'acre' | 'bigha' | 'decimal' | 'hectare'
): { value: number; unitBn: string; unitEn: string } {
  // Exact metric conversions: 1 ha = 2.47105 acres = 10000 m²; 1 decimal = 40.4686 m²; 1 bigha (BD) = 33 decimals = 0.133546 ha
  if (unit === 'hectare') {
    return { value: Math.round(tonPerHa * 100) / 100, unitBn: 'টন/হেক্টর', unitEn: 'ton/ha' };
  }
  if (unit === 'acre') {
    return { value: Math.round(tonPerHa * 0.404686 * 100) / 100, unitBn: 'টন/একর', unitEn: 'ton/acre' };
  }
  if (unit === 'bigha') {
    return { value: Math.round(tonPerHa * 0.133546 * 100) / 100, unitBn: 'টন/বিঘা', unitEn: 'ton/bigha' };
  }
  // Decimal (শতাংশ): show in kg to avoid rounding to 0
  return { value: Math.round(tonPerHa * 0.00404686 * 1000 * 10) / 10, unitBn: 'কেজি/শতাংশ', unitEn: 'kg/decimal' };
}
