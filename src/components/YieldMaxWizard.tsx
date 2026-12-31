import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sprout,
  MapPin,
  RefreshCw,
  AlertTriangle,
  Download,
  TrendingUp,
  Droplets,
  ShieldCheck,
  BookOpen,
  FlaskConical,
  Layers,
} from 'lucide-react';
import { Language } from '../types';
import { getDistrictNameBn } from '../data/bangladeshAgriData';
import { resolveDistrictAndCoord } from '../services/modisService';
import { toBnDigits } from '../utils/agronomicEngine';
import {
  AquaCropCompatibility,
  CropRegistryEntry,
  IrrigationPractice,
  PlantingMethod,
  ScenarioComparisonResponse,
  ScienceApiError,
  SoilProfileSpec,
  convertTonHaToUnit,
  fetchScienceCrops,
  fetchScienceSoilProfiles,
  runScenarioSimulation,
} from '../services/scientificEngineClient';

interface YieldMaxWizardProps {
  language: Language;
  onBack: () => void;
  onOpenChatWithTopic?: (topic: string) => void;
  district?: string;
}

interface YieldAdvice {
  tasks: string[];
  alerts: string[];
  fertilizer: string[];
  spacing: string[];
  pest: string[];
}

interface CropDisplayMeta {
  emoji: string;
  image: string;
  seasonLabels: Record<string, { bn: string; en: string; periodBn: string; periodEn: string; image: string }>;
}

const CROP_MEDIA: Record<string, CropDisplayMeta> = {
  rice: {
    emoji: '🌾',
    image: '/images/crop_rice.jpg',
    seasonLabels: {
      boro: { bn: 'বোরো', en: 'Boro', periodBn: 'নভেম্বর - এপ্রিল', periodEn: 'Nov - Apr', image: '/images/crop_wheat.jpg' },
      aman: { bn: 'আমন', en: 'Aman', periodBn: 'জুন - অক্টোবর', periodEn: 'Jun - Oct', image: '/images/crop_rice.jpg' },
      aus: { bn: 'আউশ', en: 'Aus', periodBn: 'এপ্রিল - জুলাই', periodEn: 'Apr - Jul', image: '/images/aerial_field.jpg' },
    },
  },
  wheat: {
    emoji: '🌾',
    image: '/images/crop_wheat.jpg',
    seasonLabels: {
      rabi: { bn: 'রবি (শীত)', en: 'Rabi', periodBn: 'নভেম্বর - মার্চ', periodEn: 'Nov - Mar', image: '/images/crop_wheat.jpg' },
    },
  },
  maize: {
    emoji: '🌽',
    image: '/images/crop_maize.jpg',
    seasonLabels: {
      rabi: { bn: 'রবি ভুট্টা', en: 'Rabi', periodBn: 'নভেম্বর - মার্চ', periodEn: 'Nov - Mar', image: '/images/crop_maize.jpg' },
      kharif1: { bn: 'খরিপ-১', en: 'Kharif-1', periodBn: 'মার্চ - জুন', periodEn: 'Mar - Jun', image: '/images/aerial_field.jpg' },
      kharif2: { bn: 'খরিপ-২', en: 'Kharif-2', periodBn: 'জুলাই - অক্টোবর', periodEn: 'Jul - Oct', image: '/images/crop_rice.jpg' },
    },
  },
  potato: {
    emoji: '🥔',
    image: '/images/crop_potato.jpg',
    seasonLabels: {
      rabi: { bn: 'রবি (শীত)', en: 'Rabi', periodBn: 'নভেম্বর - ফেব্রুয়ারি', periodEn: 'Nov - Feb', image: '/images/crop_potato.jpg' },
    },
  },
  tomato: {
    emoji: '🍅',
    image: '/images/crop_tomato.jpg',
    seasonLabels: {
      rabi: { bn: 'শীতকালীন রবি', en: 'Winter Rabi', periodBn: 'অক্টোবর - মার্চ', periodEn: 'Oct - Mar', image: '/images/crop_tomato.jpg' },
      summer: { bn: 'গ্রীষ্মকালীন', en: 'Summer', periodBn: 'এপ্রিল - আগস্ট', periodEn: 'Apr - Aug', image: '/images/aerial_field.jpg' },
    },
  },
  banana: {
    emoji: '🍌',
    image: '/images/aerial_field.jpg',
    seasonLabels: {
      year_round: { bn: 'বারোমাসি', en: 'Year-round', periodBn: 'সারা বছর', periodEn: 'All Year', image: '/images/aerial_field.jpg' },
    },
  },
  brinjal: {
    emoji: '🍆',
    image: '/images/crop_brinjal.jpg',
    seasonLabels: {
      rabi: { bn: 'শীতকালীন', en: 'Rabi', periodBn: 'সেপ্টেম্বর - মার্চ', periodEn: 'Sep - Mar', image: '/images/crop_brinjal.jpg' },
      kharif: { bn: 'খরিপ', en: 'Kharif', periodBn: 'মার্চ - আগস্ট', periodEn: 'Mar - Aug', image: '/images/aerial_field.jpg' },
      year_round: { bn: 'বারোমাসি', en: 'Year-round', periodBn: 'সারা বছর', periodEn: 'All Year', image: '/images/crop_brinjal.jpg' },
    },
  },
  cucumber: {
    emoji: '🥒',
    image: '/images/aerial_field.jpg',
    seasonLabels: {
      rabi: { bn: 'রবি', en: 'Rabi', periodBn: 'অক্টোবর - ফেব্রুয়ারি', periodEn: 'Oct - Feb', image: '/images/aerial_field.jpg' },
      kharif: { bn: 'খরিপ', en: 'Kharif', periodBn: 'মার্চ - সেপ্টেম্বর', periodEn: 'Mar - Sep', image: '/images/aerial_field.jpg' },
    },
  },
};

// Mirrors scientific_engine/crop_registry/registry.py for UI selection before live registry loads.
// Contains ZERO invented yield formulas or unverified cultivar parameter overrides.
const FALLBACK_CROP_REGISTRY: CropRegistryEntry[] = [
  {
    id: 'rice',
    name_en: 'Rice (Paddy)',
    name_bn: 'ধান',
    aquacrop_compatibility: 'supported_default_fao',
    aquacrop_template: 'PaddyRice',
    supported_seasons: ['boro', 'aman', 'aus'],
    model_notes: 'FAO AquaCrop-OSPy PaddyRice template. Pending BRRI multi-location cultivar calibration.',
    model_notes_bn: "অফিশিয়াল FAO AquaCrop-OSPy 'PaddyRice' টেমপ্লেট ব্যবহৃত হয়েছে। বাংলাদেশের BRRI জাতগুলোর স্থানীয় মাঠপর্যায়ের ক্যালিব্রেশন এখনো বাকি আছে।",
    scientific_references: ['Steduto et al. (2009) Agronomy Journal', 'FAO AquaCrop Reference Manual (2023)', 'FAO-56 (Allen et al., 1998)'],
    cultivars: [
      { id: 'brri_dhan28', crop_id: 'rice', name_en: 'BRRI dhan28', name_bn: 'ব্রি ধান ২৮', season_tag: 'boro', parameter_version: 'fao-paddyrice-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '140 days (BRRI)', provenance: 'FAO PaddyRice default', notes: '' },
      { id: 'brri_dhan29', crop_id: 'rice', name_en: 'BRRI dhan29', name_bn: 'ব্রি ধান ২৯', season_tag: 'boro', parameter_version: 'fao-paddyrice-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '160 days (BRRI)', provenance: 'FAO PaddyRice default', notes: '' },
      { id: 'brri_dhan49', crop_id: 'rice', name_en: 'BRRI dhan49', name_bn: 'ব্রি ধান ৪৯', season_tag: 'aman', parameter_version: 'fao-paddyrice-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '135 days (BRRI)', provenance: 'FAO PaddyRice default', notes: '' },
      { id: 'brri_dhan87', crop_id: 'rice', name_en: 'BRRI dhan87', name_bn: 'ব্রি ধান ৮৭', season_tag: 'aman', parameter_version: 'fao-paddyrice-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '127 days (BRRI)', provenance: 'FAO PaddyRice default', notes: '' },
      { id: 'brri_dhan89', crop_id: 'rice', name_en: 'BRRI dhan89', name_bn: 'ব্রি ধান ৮৯', season_tag: 'boro', parameter_version: 'fao-paddyrice-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '154–158 days (BRRI)', provenance: 'FAO PaddyRice default', notes: '' },
      { id: 'bangabandhu_dhan100', crop_id: 'rice', name_en: 'Bangabandhu dhan100', name_bn: 'বঙ্গবন্ধু ধান ১০০', season_tag: 'boro', parameter_version: 'fao-paddyrice-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '148 days (BRRI)', provenance: 'FAO PaddyRice default', notes: '' },
    ],
  },
  {
    id: 'wheat',
    name_en: 'Wheat',
    name_bn: 'গম',
    aquacrop_compatibility: 'supported_default_fao',
    aquacrop_template: 'Wheat',
    supported_seasons: ['rabi'],
    model_notes: 'FAO AquaCrop-OSPy Wheat template. Pending BWMRI/BARI calibration.',
    model_notes_bn: "FAO AquaCrop-OSPy-এর বিল্ট-ইন 'Wheat' টেমপ্লেট চালু আছে। বাংলাদেশের বারি গম (BARI Gom) জাতের জন্য স্থানীয় ক্যালিব্রেশন ও মাঠপর্যায়ের যাচাই এখনো বাকি আছে।",
    scientific_references: ['Steduto et al. (2009)', 'FAO AquaCrop Reference Manual (2023)'],
    cultivars: [
      { id: 'bari_gom33', crop_id: 'wheat', name_en: 'BARI Gom 33', name_bn: 'বারি গম ৩৩', season_tag: 'rabi', parameter_version: 'fao-wheat-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '110–115 days', provenance: 'FAO Wheat default', notes: '' },
    ],
  },
  {
    id: 'maize',
    name_en: 'Maize (Corn)',
    name_bn: 'ভুট্টা',
    aquacrop_compatibility: 'supported_default_fao',
    aquacrop_template: 'Maize',
    supported_seasons: ['rabi', 'kharif1', 'kharif2'],
    model_notes: 'FAO AquaCrop-OSPy Maize template. Pending BARI calibration.',
    model_notes_bn: "FAO AquaCrop-OSPy-এর বিল্ট-ইন 'Maize' টেমপ্লেট চালু আছে। বাংলাদেশের হাইব্রিড ভুট্টা জাতের জন্য স্থানীয় ক্যালিব্রেশন এখনো বাকি আছে।",
    scientific_references: ['Steduto et al. (2009)', 'FAO AquaCrop Reference Manual (2023)'],
    cultivars: [
      { id: 'bari_hybrid_maize9', crop_id: 'maize', name_en: 'BARI Hybrid Maize-9', name_bn: 'বারি হাইব্রিড ভুট্টা-৯', season_tag: 'rabi', parameter_version: 'fao-maize-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '140–150 days', provenance: 'FAO Maize default', notes: '' },
    ],
  },
  {
    id: 'potato',
    name_en: 'Potato',
    name_bn: 'আলু',
    aquacrop_compatibility: 'supported_default_fao',
    aquacrop_template: 'Potato',
    supported_seasons: ['rabi'],
    model_notes: 'FAO AquaCrop-OSPy Potato template (dry tuber yield). Pending BARI calibration.',
    model_notes_bn: "FAO AquaCrop-OSPy-এর বিল্ট-ইন 'Potato' টেমপ্লেট চালু আছে (শুষ্ক কন্দের ফলন হিসাব করে)। বারি আলু জাতের স্থানীয় ক্যালিব্রেশন বাকি আছে এবং নাবী ধসা রোগের ক্ষতি এই মডেলে ধরা হয় না।",
    scientific_references: ['Steduto et al. (2009)', 'FAO AquaCrop Reference Manual (2023)'],
    cultivars: [
      { id: 'bari_alu7_diamant', crop_id: 'potato', name_en: 'BARI Alu-7 (Diamant)', name_bn: 'ডায়মন্ড (বারি আলু-৭)', season_tag: 'rabi', parameter_version: 'fao-potato-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: '90–95 days', provenance: 'FAO Potato default', notes: '' },
    ],
  },
  {
    id: 'tomato',
    name_en: 'Tomato',
    name_bn: 'টমেটো',
    aquacrop_compatibility: 'supported_default_fao',
    aquacrop_template: 'Tomato',
    supported_seasons: ['rabi', 'summer'],
    model_notes: 'FAO AquaCrop-OSPy Tomato template (checked dynamically at runtime). Pending BARI calibration.',
    model_notes_bn: "FAO AquaCrop-OSPy-এর বিল্ট-ইন 'Tomato' টেমপ্লেট রানটাইমে যাচাই করে চালানো হয়। বারি টমেটো জাতের স্থানীয় ক্যালিব্রেশন এখনো বাকি আছে।",
    scientific_references: ['Steduto et al. (2009)', 'FAO AquaCrop Reference Manual (2023)'],
    cultivars: [
      { id: 'bari_tomato14', crop_id: 'tomato', name_en: 'BARI Tomato-14', name_bn: 'বারি টমেটো-১৪', season_tag: 'rabi', parameter_version: 'fao-tomato-default-v1.0', validation_status: 'unvalidated_default_fao', maturity_days_reference: 'BARI winter cycle', provenance: 'FAO Tomato default', notes: '' },
    ],
  },
  {
    id: 'banana',
    name_en: 'Banana',
    name_bn: 'কলা',
    aquacrop_compatibility: 'unsupported',
    aquacrop_template: null,
    supported_seasons: ['year_round'],
    model_notes: 'Unsupported in FAO AquaCrop-OSPy: requires a separately validated perennial crop model.',
    model_notes_bn: 'FAO AquaCrop-OSPy-তে অসমর্থিত: কলা একটি বহুবর্ষজীবী ফসল হওয়ায় এর জন্য যাচাইকৃত AquaCrop প্যারামিটার নেই। এর জন্য আলাদা বহুবর্ষজীবী ফসল মডেল প্রয়োজন।',
    scientific_references: ['FAO AquaCrop Reference Manual (2023)'],
    cultivars: [],
  },
  {
    id: 'brinjal',
    name_en: 'Brinjal (Eggplant)',
    name_bn: 'বেগুন',
    aquacrop_compatibility: 'unsupported',
    aquacrop_template: null,
    supported_seasons: ['rabi', 'kharif', 'year_round'],
    model_notes: 'Unsupported in FAO AquaCrop-OSPy: no validated default Eggplant parameter file. Tomato parameters are NOT substituted.',
    model_notes_bn: 'FAO AquaCrop-OSPy-তে অসমর্থিত: বেগুনের জন্য যাচাইকৃত নিজস্ব AquaCrop প্যারামিটার ফাইল নেই। টমেটোর প্যারামিটার কপি করে বেগুনের ভুয়া ফলন দেখানো হয় না।',
    scientific_references: ['FAO AquaCrop Reference Manual (2023)'],
    cultivars: [],
  },
  {
    id: 'cucumber',
    name_en: 'Cucumber',
    name_bn: 'শসা',
    aquacrop_compatibility: 'unsupported',
    aquacrop_template: null,
    supported_seasons: ['rabi', 'kharif'],
    model_notes: 'Unsupported in FAO AquaCrop-OSPy: requires a separately validated horticultural model.',
    model_notes_bn: 'FAO AquaCrop-OSPy-তে অসমর্থিত: শসার জন্য যাচাইকৃত নিজস্ব AquaCrop প্যারামিটার ফাইল নেই। এর জন্য আলাদা উদ্যানতাত্ত্বিক ফসল মডেল প্রয়োজন।',
    scientific_references: ['FAO AquaCrop Reference Manual (2023)'],
    cultivars: [],
  },
];

const CROP_MODEL_NOTES_BN: Record<string, string> = Object.fromEntries(
  FALLBACK_CROP_REGISTRY.filter((c) => c.model_notes_bn).map((c) => [c.id, c.model_notes_bn as string])
);

const FALLBACK_SOIL_PROFILES: SoilProfileSpec[] = [
  { id: 'paddy_soil', name_en: 'Puddled Paddy Soil (Bunded Lowland)', name_bn: 'কাদাযুক্ত ধানের জমি (আইলবেষ্টিত)', texture_class: 'Paddy', aquacrop_soil_type: 'Paddy', layer_depth_m: 1.0, sat_vol_pct: 55, fc_vol_pct: 50, pwp_vol_pct: 32, ksat_mm_day: 15, groundwater_note: 'Lowland plow-pan reference', data_source: 'FAO AquaCrop Paddy default', data_quality: 'moderate', is_lab_measured: false },
  { id: 'loam', name_en: 'Loam (FAO/SRDI Reference)', name_bn: 'দোআঁশ মাটি (FAO/SRDI রেফারেন্স)', texture_class: 'Loam', aquacrop_soil_type: 'Loam', layer_depth_m: 1.2, sat_vol_pct: 46, fc_vol_pct: 31, pwp_vol_pct: 15, ksat_mm_day: 500, groundwater_note: 'Floodplain reference', data_source: 'FAO AquaCrop Loam default', data_quality: 'moderate', is_lab_measured: false },
  { id: 'silt_loam', name_en: 'Silt Loam (Alluvial Floodplain)', name_bn: 'পলি দোআঁশ মাটি', texture_class: 'Silt Loam', aquacrop_soil_type: 'SiltLoam', layer_depth_m: 1.2, sat_vol_pct: 46, fc_vol_pct: 33, pwp_vol_pct: 13, ksat_mm_day: 575, groundwater_note: 'Alluvial floodplain reference', data_source: 'FAO AquaCrop SiltLoam default', data_quality: 'moderate', is_lab_measured: false },
  { id: 'clay_loam', name_en: 'Clay Loam', name_bn: 'এঁটেল দোআঁশ মাটি', texture_class: 'Clay Loam', aquacrop_soil_type: 'ClayLoam', layer_depth_m: 1.2, sat_vol_pct: 50, fc_vol_pct: 39, pwp_vol_pct: 23, ksat_mm_day: 125, groundwater_note: 'High water retention', data_source: 'FAO AquaCrop ClayLoam default', data_quality: 'moderate', is_lab_measured: false },
  { id: 'sandy_loam', name_en: 'Sandy Loam', name_bn: 'বেলে দোআঁশ মাটি', texture_class: 'Sandy Loam', aquacrop_soil_type: 'SandyLoam', layer_depth_m: 1.2, sat_vol_pct: 41, fc_vol_pct: 22, pwp_vol_pct: 10, ksat_mm_day: 1200, groundwater_note: 'Rapid drainage', data_source: 'FAO AquaCrop SandyLoam default', data_quality: 'moderate', is_lab_measured: false },
  { id: 'clay', name_en: 'Heavy Clay (Barind / Basin)', name_bn: 'এঁটেল মাটি (বরেন্দ্র / বিল)', texture_class: 'Clay', aquacrop_soil_type: 'Clay', layer_depth_m: 1.2, sat_vol_pct: 55, fc_vol_pct: 54, pwp_vol_pct: 39, ksat_mm_day: 35, groundwater_note: 'Low percolation', data_source: 'FAO AquaCrop Clay default', data_quality: 'moderate', is_lab_measured: false },
];

export const YieldMaxWizard: React.FC<YieldMaxWizardProps> = ({
  language,
  onBack,
  onOpenChatWithTopic,
  district = 'Bogura',
}) => {
  const isBn = language === 'bn';
  const districtBn = getDistrictNameBn(district);

  const [step, setStep] = useState<number>(1);
  const [crops, setCrops] = useState<CropRegistryEntry[]>(FALLBACK_CROP_REGISTRY);
  const [soilProfiles, setSoilProfiles] = useState<SoilProfileSpec[]>(FALLBACK_SOIL_PROFILES);

  // Step 1 state
  const [cropId, setCropId] = useState<string>('rice');
  const currentCrop = useMemo(
    () => crops.find((c) => c.id === cropId) || crops[0],
    [crops, cropId]
  );
  const [cultivarId, setCultivarId] = useState<string>('brri_dhan28');
  const currentCultivar = useMemo(
    () => currentCrop.cultivars.find((v) => v.id === cultivarId) || currentCrop.cultivars[0] || null,
    [currentCrop, cultivarId]
  );
  const [seasonId, setSeasonId] = useState<string>('boro');

  // Step 2 state
  const [landArea, setLandArea] = useState<string>('1');
  const [landUnit, setLandUnit] = useState<'acre' | 'bigha' | 'decimal' | 'hectare'>('acre');
  const [soilProfileId, setSoilProfileId] = useState<string>('paddy_soil');
  const [initialMoisture, setInitialMoisture] = useState<'FC' | 'WP' | 'SAT'>('FC');
  const [hasPhReport, setHasPhReport] = useState<boolean>(false);
  const [soilPh, setSoilPh] = useState<string>('6.5');
  const [groundwaterDepth, setGroundwaterDepth] = useState<string>('');

  // Step 3 state (default historical completed Boro window for NASA POWER daily coverage)
  const [plantingDate, setPlantingDate] = useState<string>('2025-01-10');
  const [simulationDays, setSimulationDays] = useState<string>('150');
  const [irrigationPractice, setIrrigationPractice] = useState<IrrigationPractice>('current_practice');
  const [plantingMethod, setPlantingMethod] = useState<PlantingMethod>('transplanted');
  const [bundsEnabled, setBundsEnabled] = useState<boolean>(true);
  const [mulchCoverPct, setMulchCoverPct] = useState<string>('0');
  const [extraNotes, setExtraNotes] = useState<string>('');

  // Step 4 & 5 state
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [loadingPhase, setLoadingPhase] = useState<'aquacrop' | 'gemini'>('aquacrop');
  const [scenarioResult, setScenarioResult] = useState<ScenarioComparisonResponse | null>(null);
  const [simulationError, setSimulationError] = useState<ScienceApiError | null>(null);
  const [aiAdvice, setAiAdvice] = useState<YieldAdvice | null>(null);
  const [isAdviceFallback, setIsAdviceFallback] = useState<boolean>(false);
  const [adviceFallbackReason, setAdviceFallbackReason] = useState<string>('');
  const [econCostPerHa, setEconCostPerHa] = useState<string>('');
  const [econPricePerTon, setEconPricePerTon] = useState<string>('');
  const [savedOfflineSim, setSavedOfflineSim] = useState<ScenarioComparisonResponse | null>(() => {
    try {
      const raw = localStorage.getItem('krishi_yieldmax_last_sim');
      if (raw) return JSON.parse(raw) as ScenarioComparisonResponse;
    } catch {
      // ignore storage errors
    }
    return null;
  });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchScienceCrops(controller.signal).then((remoteCrops) => {
      if (remoteCrops && remoteCrops.length > 0) setCrops(remoteCrops);
    });
    fetchScienceSoilProfiles(controller.signal).then((remoteSoils) => {
      if (remoteSoils && remoteSoils.length > 0) setSoilProfiles(remoteSoils);
    });
    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
  }, []);

  const currentSoilProfile = useMemo(
    () => soilProfiles.find((s) => s.id === soilProfileId) || soilProfiles[0],
    [soilProfiles, soilProfileId]
  );

  const isCropUnsupported = currentCrop.aquacrop_compatibility === 'unsupported';

  const handleCropChange = (newCropId: string) => {
    setCropId(newCropId);
    const found = crops.find((c) => c.id === newCropId) || crops[0];
    setCultivarId(found.cultivars[0]?.id || '');
    setSeasonId(found.supported_seasons[0] || 'boro');

    const cropDefaults: Record<
      string,
      { days: string; soil: string; plantingMethod: PlantingMethod; bunds: boolean }
    > = {
      rice: { days: '150', soil: 'paddy_soil', plantingMethod: 'transplanted', bunds: true },
      wheat: { days: '215', soil: 'loam', plantingMethod: 'direct_seeded', bunds: false },
      maize: { days: '160', soil: 'loam', plantingMethod: 'direct_seeded', bunds: false },
      potato: { days: '145', soil: 'loam', plantingMethod: 'direct_seeded', bunds: false },
      tomato: { days: '140', soil: 'loam', plantingMethod: 'transplanted', bunds: false },
    };
    const defs = cropDefaults[newCropId];
    if (defs) {
      setSimulationDays(defs.days);
      setSoilProfileId(defs.soil);
      setPlantingMethod(defs.plantingMethod);
      setBundsEnabled(defs.bunds);
    }

    setSimulationError(null);
    setScenarioResult(null);
  };

  const fmtNum = (v: string | number) => (isBn ? toBnDigits(v) : String(v));

  const unitLabelBn =
    landUnit === 'acre' ? 'একর' : landUnit === 'bigha' ? 'বিঘা' : landUnit === 'hectare' ? 'হেক্টর' : 'শতাংশ';
  const unitLabelEn =
    landUnit === 'acre' ? 'Acre' : landUnit === 'bigha' ? 'Bigha' : landUnit === 'hectare' ? 'Hectare' : 'Decimal';

  const handleRunSimulation = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setScenarioResult(null);
    setSimulationError(null);
    setAiAdvice(null);
    setIsAdviceFallback(false);
    setAdviceFallbackReason('');
    setIsAnalyzing(true);
    setLoadingPhase('aquacrop');
    setStep(4);

    if (isCropUnsupported || !currentCultivar) {
      setSimulationError({
        status: 422,
        reason: 'unsupported_crop',
        message: getCropModelNote(currentCrop),
      });
      setIsAnalyzing(false);
      setStep(5);
      return;
    }

    const parsedGw = groundwaterDepth.trim() ? parseFloat(groundwaterDepth) : null;
    const resolvedLocation = resolveDistrictAndCoord(district);
    const simResponse = await runScenarioSimulation(
      {
        crop_id: currentCrop.id,
        cultivar_id: currentCultivar.id,
        season: seasonId,
        district: resolvedLocation.district,
        latitude: resolvedLocation.coord.lat,
        longitude: resolvedLocation.coord.lon,
        soil_profile_id: soilProfileId,
        soil_ph: hasPhReport ? parseFloat(soilPh) || null : null,
        initial_moisture: initialMoisture,
        groundwater_depth_m: parsedGw && Number.isFinite(parsedGw) ? parsedGw : null,
        planting_date: plantingDate,
        simulation_days: Math.max(60, Math.min(365, parseInt(simulationDays, 10) || 150)),
        management: {
          irrigation_practice: irrigationPractice,
          planting_method: plantingMethod,
          mulch_cover_pct: Math.max(0, Math.min(100, parseFloat(mulchCoverPct) || 0)),
          bunds_enabled: bundsEnabled,
          bund_height_m: bundsEnabled ? 0.15 : 0.0,
        },
        farmer_notes: extraNotes.trim() || undefined,
      },
      controller.signal
    ).catch((err) => {
      if (err?.name === 'AbortError') return null;
      return {
        ok: false as const,
        error: { status: 503, reason: 'network_error', message: 'Network error while calling simulation API.' },
      };
    });

    if (!simResponse || controller.signal.aborted) return;

    if (simResponse.ok === false) {
      setSimulationError(simResponse.error);
      setIsAnalyzing(false);
      setStep(5);
      return;
    }

    const comparison = simResponse.data;
    setScenarioResult(comparison);
    setSavedOfflineSim(comparison);
    try {
      localStorage.setItem('krishi_yieldmax_last_sim', JSON.stringify(comparison));
    } catch {
      // ignore storage quota errors
    }
    const baseline = comparison.scenarios[0];

    // Step 4b: Separate Gemini advisory layer receives verified AquaCrop outputs ONLY
    setLoadingPhase('gemini');
    try {
      const response = await fetch('/api/gemini/yield-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          crop: isBn ? currentCrop.name_bn : currentCrop.name_en,
          variety: isBn ? currentCultivar.name_bn : currentCultivar.name_en,
          season: seasonId,
          district: isBn ? districtBn : district,
          soilType: isBn ? currentSoilProfile.name_bn : currentSoilProfile.name_en,
          soilPh: hasPhReport ? soilPh : '',
          sowingDate: plantingDate,
          irrigationMode: irrigationPractice,
          currentStage: plantingMethod,
          extraNotes,
          language,
          simulation: {
            yieldTonHa: baseline.yield_ton_ha,
            biomassTonHa: baseline.biomass_ton_ha,
            harvestIndex: baseline.harvest_index,
            waterProductivityKgM3: baseline.water_productivity_kg_m3,
            waterStressNote: baseline.water_stress.summary_note,
            weatherQuality: baseline.weather_quality.level,
            soilQuality: baseline.soil_quality.level,
            cultivarValidationStatus: baseline.cultivar_validation_status,
            modelVersion: baseline.model_version,
            parameterVersion: baseline.parameter_version,
            scenarioSummaries: comparison.deltas.map(
              (d) => `${d.label_en}: ${d.yield_ton_ha} t/ha (${d.yield_diff_vs_current_ton_ha >= 0 ? '+' : ''}${d.yield_diff_vs_current_ton_ha} t/ha vs current)`
            ),
          },
        }),
      });

      if (!response.ok) {
        let serverReason = `http_${response.status}`;
        try {
          const errPayload = await response.json();
          if (typeof errPayload?.reason === 'string' && errPayload.reason) serverReason = errPayload.reason;
        } catch {
          // ignore
        }
        throw new Error(serverReason);
      }

      const data = await response.json();
      const advice = data?.advice;
      const valid =
        advice &&
        ['tasks', 'alerts', 'fertilizer', 'spacing', 'pest'].every(
          (k) => Array.isArray(advice[k]) && advice[k].length > 0
        );

      if (!controller.signal.aborted) {
        if (valid) {
          setAiAdvice(advice as YieldAdvice);
          setIsAdviceFallback(false);
        } else {
          setIsAdviceFallback(true);
          setAdviceFallbackReason('invalid_response');
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      const reason = typeof err?.message === 'string' && err.message ? err.message : 'network_error';
      console.warn('[Yield Advice fallback]:', reason);
      if (!controller.signal.aborted) {
        setAiAdvice(null);
        setIsAdviceFallback(true);
        setAdviceFallbackReason(reason);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsAnalyzing(false);
        setStep(5);
      }
    }
  };

  const baselineSim = scenarioResult?.scenarios[0] || null;
  const convertedBaseline = baselineSim ? convertTonHaToUnit(baselineSim.yield_ton_ha, landUnit) : null;

  const defaultAdvice: YieldAdvice = useMemo(
    () => ({
      tasks: [
        isBn
          ? 'জমির আর্দ্রতা ও সেচ নালা নিয়মিত পরীক্ষা করুন।'
          : 'Regularly inspect soil moisture and irrigation channels.',
        isBn
          ? 'আগাছা পরিষ্কার রাখুন এবং গাছের বৃদ্ধি পর্যবেক্ষণ করুন।'
          : 'Keep plot weed-free and monitor crop growth stages.',
      ],
      alerts: [
        isBn
          ? 'এই ফলাফল FAO AquaCrop ডিফল্ট প্যারামিটারের ওপর ভিত্তি করে; স্থানীয় BRRI/BARI ক্যালিব্রেশন বাকি আছে।'
          : 'Results use default FAO AquaCrop parameters pending local BRRI/BARI cultivar calibration.',
      ],
      fertilizer: [
        isBn
          ? 'মাটি পরীক্ষার রিপোর্ট অনুযায়ী সুষম ও কিস্তিতে সার প্রয়োগ করুন।'
          : 'Apply balanced split fertilizers guided by soil test reports.',
      ],
      spacing: [
        isBn
          ? 'আলো-বাতাস চলাচলের জন্য অনুমোদিত লাইন ও গোছা দূরত্ব অনুসরণ করুন।'
          : 'Follow recommended row and plant spacing for optimal airflow.',
      ],
      pest: [
        isBn
          ? 'রোগবালাই দমনে যেকোনো পদক্ষেপ নেওয়ার আগে স্থানীয় উপ-সহকারী কৃষি কর্মকর্তা (DAE)-এর পরামর্শ নিন।'
          : 'Consult your local DAE officer before applying any crop protection product.',
      ],
    }),
    [isBn]
  );

  const activeAdvice: YieldAdvice = aiAdvice && !isAdviceFallback ? aiAdvice : defaultAdvice;

  const handleDownloadReport = () => {
    if (!scenarioResult || !baselineSim || !convertedBaseline) return;
    const content = [
      `KrishiGuide — ${isBn ? 'FAO AquaCrop বৈজ্ঞানিক সিমুলেশন রিপোর্ট' : 'FAO AquaCrop Scientific Simulation Report'}`,
      `================================================================`,
      `Simulation ID: ${scenarioResult.id}`,
      `Model: ${baselineSim.model_name} v${baselineSim.model_version}`,
      `Parameter Version: ${baselineSim.parameter_version}`,
      `Cultivar Validation Status: ${baselineSim.cultivar_validation_status}`,
      `District: ${district}`,
      `Crop: ${baselineSim.crop_name_en} (${baselineSim.cultivar_name_en})`,
      `Season: ${baselineSim.season} | Planting: ${baselineSim.planting_date}`,
      `Simulated Dry Yield: ${baselineSim.yield_ton_ha} ton/ha (${convertedBaseline.value} ${convertedBaseline.unitEn})`,
      `Simulated Biomass: ${baselineSim.biomass_ton_ha} ton/ha`,
      `Harvest Index: ${(baselineSim.harvest_index * 100).toFixed(1)}%`,
      `Water Productivity: ${baselineSim.water_productivity_kg_m3 ?? 'N/A'} kg/m3`,
      `Weather Data Quality: ${baselineSim.weather_quality.level} (${baselineSim.weather_quality.source})`,
      `Soil Data Quality: ${baselineSim.soil_quality.level} (${baselineSim.soil_quality.source})`,
      ``,
      `Scenarios:`,
      ...scenarioResult.deltas.map(
        (d) => `- ${d.label_en}: ${d.yield_ton_ha} ton/ha (diff: ${d.yield_diff_vs_current_ton_ha >= 0 ? '+' : ''}${d.yield_diff_vs_current_ton_ha} ton/ha)`
      ),
      ``,
      `Scientific References:`,
      ...baselineSim.scientific_references.map((r) => `- ${r}`),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `krishiguide-aquacrop-${baselineSim.crop_id}-${baselineSim.id.slice(0, 8)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getCropModelNote = (crop: CropRegistryEntry): string => {
    if (isBn) {
      return crop.model_notes_bn || CROP_MODEL_NOTES_BN[crop.id] || crop.model_notes;
    }
    return crop.model_notes;
  };

  const renderCompatibilityBadge = (compat: AquaCropCompatibility) => {
    if (compat !== 'unsupported') {
      return null;
    }
    return (
      <span className="bg-rose-100 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200 border border-rose-300 dark:border-rose-400/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
        {isBn ? 'AquaCrop-এ অসমর্থিত' : 'Unsupported in AquaCrop'}
      </span>
    );
  };

  const stepsMeta = [
    { num: 1, labelBn: 'ফসল ও জাত', labelEn: 'Crop' },
    { num: 2, labelBn: 'জমি ও মাটি', labelEn: 'Soil' },
    { num: 3, labelBn: 'ব্যবস্থাপনা', labelEn: 'Field' },
    { num: 4, labelBn: 'সিমুলেশন', labelEn: 'Simulate' },
    { num: 5, labelBn: 'ফলাফল', labelEn: 'Results' },
  ];

  const cropMedia = CROP_MEDIA[currentCrop.id] || CROP_MEDIA.rice;

  return (
    <div className="glass-panel rounded-3xl p-4 sm:p-6 pb-12 space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={step > 1 && step !== 4 ? () => setStep(step === 5 ? 3 : step - 1) : onBack}
          className="w-10 h-10 rounded-full bg-slate-100/80 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 active:scale-95 flex items-center justify-center text-slate-800 dark:text-white transition-all cursor-pointer shadow-xs"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
            {isBn ? 'উৎপাদন বৃদ্ধি' : 'Yield Growth'}
          </h1>
          <span className="text-[10px] font-bold text-[#0D7A4F] dark:text-emerald-300 tracking-wide">
            FAO AquaCrop-OSPy
          </span>
        </div>

        <div className="w-10" />
      </div>

      {/* 5-Step Progress Indicator */}
      <div id="tour-yield-steps-bar" className="flex items-start justify-between px-1">
        {stepsMeta.map((s, idx) => {
          const isActive = step === s.num;
          const isDone = step > s.num;
          return (
            <React.Fragment key={s.num}>
              <div className="flex flex-col items-center text-center w-14 sm:w-16 flex-shrink-0">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-black transition-all font-mono-tabular ${
                    isActive
                      ? 'glass-hero-emerald text-white ring-4 ring-emerald-500/20 shadow-md'
                      : isDone
                      ? 'bg-[#0B5334] text-white shadow-xs'
                      : 'bg-slate-100/80 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {fmtNum(s.num)}
                </div>
                <span
                  className={`text-[10px] sm:text-[11px] font-bold mt-1.5 leading-tight ${
                    isActive || isDone ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {isBn ? s.labelBn : s.labelEn}
                </span>
              </div>
              {idx < stepsMeta.length - 1 && (
                <div className="flex-1 h-[2px] bg-slate-200/70 dark:bg-white/15 mt-4.5 mx-0.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      step > s.num ? 'bg-[#0B5334] dark:bg-emerald-500 w-full' : 'w-0'
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* ================= STEP 1: Crop & Cultivar ================= */}
      {step === 1 && (
        <div className="space-y-4">
          {savedOfflineSim?.scenarios?.[0] && (
            <button
              type="button"
              onClick={() => {
                setSimulationError(null);
                setScenarioResult(savedOfflineSim);
                setStep(5);
              }}
              className="w-full glass-panel-subtle rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-emerald-900 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-400/25 hover:bg-emerald-50/80 dark:hover:bg-emerald-500/15 transition-colors cursor-pointer"
            >
              <span className="truncate">
                {isBn
                  ? `সর্বশেষ সংরক্ষিত ফলাফল (অফলাইন): ${savedOfflineSim.scenarios[0].cultivar_name_bn} — ${savedOfflineSim.scenarios[0].yield_ton_ha} টন/হেক্টর`
                  : `Last saved result (offline): ${savedOfflineSim.scenarios[0].cultivar_name_en} — ${savedOfflineSim.scenarios[0].yield_ton_ha} t/ha`}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
          <div id="tour-yield-crop-card" className="bg-emerald-50/75 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {isBn ? 'ফসল ও জাত নির্বাচন করুন' : 'Select Crop & Cultivar'}
              </h2>
              {renderCompatibilityBadge(currentCrop.aquacrop_compatibility)}
            </div>

            <select
              value={cropId}
              onChange={(e) => handleCropChange(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {crops.map((c) => {
                const media = CROP_MEDIA[c.id];
                const tag = c.aquacrop_compatibility === 'unsupported'
                  ? isBn ? ' [অসমর্থিত]' : ' [Unsupported]'
                  : '';
                return (
                  <option key={c.id} value={c.id}>
                    {media?.emoji || '🌱'} {isBn ? c.name_bn : c.name_en}{tag}
                  </option>
                );
              })}
            </select>

            {isCropUnsupported ? (
              <div className="bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/35 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block mb-0.5">
                    {isBn ? 'এই ফসলের জন্য বৈজ্ঞানিক AquaCrop প্যারামিটার নেই' : 'No Validated AquaCrop Model for This Crop'}
                  </strong>
                  <span>{getCropModelNote(currentCrop)}</span>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {isBn ? 'জাত নির্বাচন করুন' : 'Cultivar (Registry)'}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium font-mono-tabular">
                    {currentCultivar?.parameter_version}
                  </span>
                </div>

                <select
                  value={currentCultivar?.id || ''}
                  onChange={(e) => setCultivarId(e.target.value)}
                  className="w-full glass-input border-2 border-[#0D7A4F] dark:border-emerald-500/70 rounded-xl px-3.5 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
                >
                  {currentCrop.cultivars.map((v) => {
                    const seasonTagBnMap: Record<string, string> = {
                      boro: 'বোরো',
                      aman: 'আমন',
                      aus: 'আউশ',
                      rabi: 'রবি',
                      kharif: 'খরিপ',
                      kharif1: 'খরিপ-১',
                      kharif2: 'খরিপ-২',
                      summer: 'গ্রীষ্ম',
                      year_round: 'সারা বছর',
                    };
                    const seasonTagLabel = isBn
                      ? seasonTagBnMap[v.season_tag.toLowerCase()] || v.season_tag
                      : v.season_tag;
                    return (
                      <option key={v.id} value={v.id}>
                        {isBn ? `${v.name_bn} [${seasonTagLabel}]` : `${v.name_en} [${seasonTagLabel}]`}
                      </option>
                    );
                  })}
                </select>

                <div className="bg-white/80 dark:bg-white/[0.06] border border-emerald-200 dark:border-white/15 rounded-xl p-3 flex items-start gap-2 text-xs text-[#0B5334] dark:text-emerald-200 leading-relaxed">
                  <FlaskConical className="w-4 h-4 text-[#10B981] dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>{getCropModelNote(currentCrop)}</span>
                </div>
              </>
            )}
          </div>

          {/* Season Selector */}
          <div id="tour-yield-season-card" className="bg-emerald-50/75 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white text-center">
              {isBn ? 'চাষের মৌসুম নির্বাচন করুন' : 'Select Cultivation Season'}
            </h3>
            <div className={`grid gap-2.5 ${currentCrop.supported_seasons.length === 1 ? 'grid-cols-1 max-w-[180px] mx-auto' : currentCrop.supported_seasons.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {currentCrop.supported_seasons.map((sId) => {
                const sMeta = cropMedia.seasonLabels[sId] || { bn: sId, en: sId, periodBn: '', periodEn: '', image: cropMedia.image };
                const selected = seasonId === sId;
                return (
                  <button
                    key={sId}
                    type="button"
                    onClick={() => setSeasonId(sId)}
                    className={`rounded-2xl p-2.5 text-center transition-all cursor-pointer flex flex-col items-center ${
                      selected
                        ? 'bg-white/95 dark:bg-emerald-500/20 border-2 border-[#10B981] dark:border-emerald-400 shadow-md'
                        : 'bg-white/75 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
                    }`}
                  >
                    <img
                      src={sMeta.image}
                      alt={sMeta.en}
                      className="w-14 h-14 rounded-xl object-cover mb-2 border border-white/80 dark:border-white/20 shadow-xs"
                    />
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      {isBn ? sMeta.bn : sMeta.en}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-tight">
                      {isBn ? sMeta.periodBn : sMeta.periodEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={isCropUnsupported}
            onClick={() => setStep(2)}
            className="w-full py-3.5 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 text-base cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>{isCropUnsupported ? (isBn ? 'AquaCrop-এ অসমর্থিত ফসল' : 'Unsupported Crop') : (isBn ? 'পরবর্তী' : 'Next')}</span>
            {!isCropUnsupported && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      )}

      {/* ================= STEP 2: Land & Soil Profile ================= */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="bg-emerald-50/75 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 flex items-center">
            <div className="flex-1 pr-3">
              <label className="block text-xs text-slate-500 dark:text-slate-400 font-semibold mb-1">
                {isBn ? 'জমির পরিমাণ (প্রদর্শনের একক)' : 'Land Area (Display Unit)'}
              </label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                value={landArea}
                onChange={(e) => setLandArea(e.target.value)}
                className="w-full bg-transparent text-lg font-black text-slate-900 dark:text-white outline-none font-mono-tabular"
              />
            </div>
            <div className="w-px h-10 bg-slate-300 dark:bg-emerald-500/25 mx-2" />
            <div className="w-[44%] pl-2 flex items-center justify-between">
              <select
                value={landUnit}
                onChange={(e) => setLandUnit(e.target.value as any)}
                className="w-full bg-transparent text-sm font-bold text-slate-900 dark:text-white outline-none cursor-pointer [&>option]:text-slate-900 dark:[&>option]:bg-slate-900 dark:[&>option]:text-white"
              >
                <option value="hectare">{isBn ? 'হেক্টর' : 'Hectare'}</option>
                <option value="acre">{isBn ? 'একর' : 'Acre'}</option>
                <option value="bigha">{isBn ? 'বিঘা (৩৩ শতক)' : 'Bigha'}</option>
                <option value="decimal">{isBn ? 'শতাংশ (কেজিতে ফলন)' : 'Decimal (kg)'}</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-900 dark:text-white">
              {isBn ? 'SRDI / FAO মাটির প্রোফাইল' : 'SRDI / FAO Soil Hydraulic Profile'}
            </label>
            <select
              value={soilProfileId}
              onChange={(e) => setSoilProfileId(e.target.value)}
              className="w-full glass-input rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {soilProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {isBn ? p.name_bn : p.name_en}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="glass-panel-subtle rounded-xl p-2">
                <span className="text-[10px] text-slate-500 block">SAT</span>
                <span className="text-xs font-black text-slate-900 dark:text-white font-mono-tabular">{fmtNum(currentSoilProfile.sat_vol_pct)}%</span>
              </div>
              <div className="glass-panel-subtle rounded-xl p-2">
                <span className="text-[10px] text-slate-500 block">FC</span>
                <span className="text-xs font-black text-slate-900 dark:text-white font-mono-tabular">{fmtNum(currentSoilProfile.fc_vol_pct)}%</span>
              </div>
              <div className="glass-panel-subtle rounded-xl p-2">
                <span className="text-[10px] text-slate-500 block">PWP</span>
                <span className="text-xs font-black text-slate-900 dark:text-white font-mono-tabular">{fmtNum(currentSoilProfile.pwp_vol_pct)}%</span>
              </div>
              <div className="glass-panel-subtle rounded-xl p-2">
                <span className="text-[10px] text-slate-500 block">Ksat</span>
                <span className="text-xs font-black text-slate-900 dark:text-white font-mono-tabular">{fmtNum(currentSoilProfile.ksat_mm_day)}</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {currentSoilProfile.data_source}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? 'প্রাথমিক মাটির আর্দ্রতা' : 'Initial Soil Moisture'}
              </label>
              <select
                value={initialMoisture}
                onChange={(e) => setInitialMoisture(e.target.value as 'FC' | 'WP' | 'SAT')}
                className="w-full glass-input rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                <option value="FC">{isBn ? 'ফিল্ড ক্যাপাসিটি (FC)' : 'Field Capacity (FC)'}</option>
                <option value="SAT">{isBn ? 'সম্পৃক্ত (SAT)' : 'Saturated (SAT)'}</option>
                <option value="WP">{isBn ? 'উইল্টিং পয়েন্ট (WP)' : 'Wilting Point (WP)'}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? 'ভূগর্ভস্থ পানির গভীরতা (মি.)' : 'Groundwater Depth (m)'}
              </label>
              <input
                type="number"
                step="0.1"
                min="0.2"
                max="20"
                placeholder={isBn ? 'ঐচ্ছিক' : 'Optional'}
                value={groundwaterDepth}
                onChange={(e) => setGroundwaterDepth(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
            </div>
          </div>

          <div className="bg-emerald-50/75 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isBn ? 'মাটির pH রিপোর্ট (ঐচ্ছিক)' : 'Soil pH Report (Optional)'}
              </h3>
              <button
                type="button"
                onClick={() => setHasPhReport((v) => !v)}
                className="text-xs font-bold text-[#0D7A4F] dark:text-emerald-300 cursor-pointer"
              >
                {hasPhReport ? (isBn ? 'বাদ দিন' : 'Clear') : (isBn ? 'মান যোগ করুন' : 'Add pH')}
              </button>
            </div>
            {hasPhReport && (
              <input
                type="number"
                step="0.1"
                min="3.5"
                max="9.5"
                value={soilPh}
                onChange={(e) => setSoilPh(e.target.value)}
                className="w-28 glass-input rounded-xl px-3 py-2 text-sm font-black text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="py-3.5 bg-slate-100/80 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{isBn ? 'পেছনে' : 'Back'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="py-3.5 glass-hero-emerald hover:brightness-110 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer"
            >
              <span>{isBn ? 'পরবর্তী' : 'Next'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 3: Management & Season Window ================= */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? 'রোপণ / বপনের তারিখ' : 'Planting Date'}
              </label>
              <input
                type="date"
                value={plantingDate}
                onChange={(e) => setPlantingDate(e.target.value)}
                className="w-full glass-input rounded-2xl px-3 py-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? 'সিমুলেশন মেয়াদ (দিন)' : 'Simulation Days'}
              </label>
              <input
                type="number"
                min="60"
                max="365"
                value={simulationDays}
                onChange={(e) => setSimulationDays(e.target.value)}
                className="w-full glass-input rounded-2xl px-3 py-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            {isBn
              ? 'NASA POWER আবহাওয়া ডেটায় ২–৪ দিন ল্যাগ থাকে; সম্পূর্ণ বৈজ্ঞানিক ফলাফলের জন্য সম্পন্ন হওয়া মৌসুমের তারিখ দিন (যেমন ২০২৫-০১-১০)।'
              : 'NASA POWER daily archives lag ~2–4 days; use a completed historical planting date (e.g., 2025-01-10) for full daily coverage.'}
          </p>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              {isBn ? 'বর্তমান সেচ ব্যবস্থাপনা' : 'Baseline Irrigation Practice'}
            </label>
            <select
              value={irrigationPractice}
              onChange={(e) => setIrrigationPractice(e.target.value as IrrigationPractice)}
              className="w-full glass-input rounded-2xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <option value="current_practice">{isBn ? 'প্রচলিত সেচ (SMT ৫৫%)' : 'Conventional Threshold Irrigation'}</option>
              <option value="rainfed">{isBn ? 'বৃষ্টি নির্ভর (সেচ ছাড়া)' : 'Rainfed (No Irrigation)'}</option>
              <option value="improved_awd">{isBn ? 'উন্নত AWD / ধাপভিত্তিক সেচ' : 'Improved Stage-SMT / AWD'}</option>
              <option value="net_requirement">{isBn ? 'পূর্ণ চাহিদাভিত্তিক সেচ' : 'Net Irrigation Requirement'}</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? 'রোপণ পদ্ধতি' : 'Planting Method'}
              </label>
              <select
                value={plantingMethod}
                onChange={(e) => setPlantingMethod(e.target.value as PlantingMethod)}
                className="w-full glass-input rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                <option value="transplanted">{isBn ? 'চারা রোপণ' : 'Transplanted'}</option>
                <option value="direct_seeded">{isBn ? 'সরাসরি বীজ বপন' : 'Direct Seeded'}</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? 'মালচিং আচ্ছাদন (%)' : 'Mulch Cover (%)'}
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={mulchCoverPct}
                onChange={(e) => setMulchCoverPct(e.target.value)}
                className="w-full glass-input rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
            </div>
          </div>

          <label className="flex items-center justify-between glass-panel-subtle rounded-2xl px-3.5 py-2.5 cursor-pointer">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {isBn ? 'জমির আইল (Bunds) সংরক্ষণ' : 'Surface Bunds Enabled'}
            </span>
            <input
              type="checkbox"
              checked={bundsEnabled}
              onChange={(e) => setBundsEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#0D7A4F]"
            />
          </label>

          <div className="glass-panel-subtle rounded-2xl px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <MapPin className="w-4 h-4 text-[#0D7A4F] dark:text-emerald-400" />
              <span>{isBn ? `জেলা: ${districtBn}` : `District: ${district}`}</span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              NASA POWER
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              {isBn ? 'অতিরিক্ত বিবরণ (AI পরামর্শের জন্য, ঐচ্ছিক)' : 'Additional Notes (for AI advice, optional)'}
            </label>
            <textarea
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder={isBn ? 'জমির বিশেষ পর্যবেক্ষণ লিখুন...' : 'Optional field observations...'}
              className="w-full glass-input rounded-2xl p-3.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 min-h-[72px] resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="py-3.5 bg-slate-100/80 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer shadow-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{isBn ? 'পেছনে' : 'Back'}</span>
            </button>
            <button
              type="button"
              onClick={handleRunSimulation}
              className="py-3.5 glass-hero-emerald hover:brightness-110 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer"
            >
              <TrendingUp className="w-4 h-4" />
              <span>{isBn ? 'AquaCrop সিমুলেশন' : 'Run AquaCrop'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 4: Real Loading State ================= */}
      {step === 4 && (
        <div className="py-10 px-2 flex flex-col items-center text-center space-y-6">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {loadingPhase === 'aquacrop'
              ? isBn ? 'FAO AquaCrop সিমুলেশন চলছে' : 'Running FAO AquaCrop Simulation'
              : isBn ? 'যাচাইকৃত ফলাফলে AI পরামর্শ তৈরি হচ্ছে' : 'Generating AI Advice from Verified Outputs'}
          </h2>
          <div className="relative w-20 h-20 animate-spin" style={{ animationDuration: '2s' }}>
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              const cx = 40 + 30 * Math.cos(angle);
              const cy = 40 + 30 * Math.sin(angle);
              const size = 4 + (i % 4) * 1.4;
              return (
                <span
                  key={i}
                  style={{ left: `${cx}px`, top: `${cy}px`, width: `${size}px`, height: `${size}px`, transform: 'translate(-50%, -50%)', opacity: 0.35 + (i / 12) * 0.65 }}
                  className="absolute rounded-full bg-[#10B981]"
                />
              );
            })}
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm leading-relaxed">
            {isBn
              ? 'NASA POWER দৈনিক আবহাওয়া ও FAO-56 ETo সহ ৩টি চাষ পদ্ধতি (বর্তমান, উন্নত সেচ, সমন্বিত ব্যবস্থাপনা) আলাদাভাবে সিমুলেট করা হচ্ছে।'
              : 'Fetching daily NASA POWER weather + FAO-56 ETo and executing 3 separate AquaCrop scenario simulations.'}
          </p>
        </div>
      )}

      {/* ================= STEP 5: Scientific Results OR Honest Error ================= */}
      {step === 5 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              {isBn ? 'বৈজ্ঞানিক সিমুলেশন ফলাফল' : 'Scientific Simulation Results'}
            </h2>
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => setStep(1)}
              className="bg-emerald-50/85 dark:bg-emerald-500/15 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-400/30 text-[#0B5334] dark:text-emerald-200 text-xs font-bold px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন সিমুলেশন' : 'New Run'}</span>
            </button>
          </div>

          {simulationError || !baselineSim || !scenarioResult ? (
            <div className="bg-rose-50/90 dark:bg-rose-500/12 border border-rose-200 dark:border-rose-400/35 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-rose-900 dark:text-rose-200 font-black text-base">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
                <span>
                  {isBn
                    ? 'বৈজ্ঞানিক AquaCrop ফলাফল এই মুহূর্তে পাওয়া যায়নি'
                    : 'Scientific AquaCrop Simulation Unavailable'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-rose-900/90 dark:text-rose-100 leading-relaxed">
                {simulationError?.message ||
                  (isBn
                    ? 'সার্ভারে AquaCrop সিমুলেশন সম্পন্ন করা যায়নি। কোনো আনুমানিক বা ভুয়া ফলন দেখানো হয়নি।'
                    : 'AquaCrop simulation could not be completed. No fabricated or arbitrary fallback score is displayed.')}
              </p>
              <div className="flex items-center gap-2 flex-wrap text-[11px] font-bold">
                <span className="bg-white/80 dark:bg-white/10 text-rose-800 dark:text-rose-200 px-2.5 py-1 rounded-full border border-rose-200 dark:border-rose-400/30">
                  {isBn ? 'কারণ:' : 'Reason:'} {simulationError?.reason || 'unavailable'}
                </span>
                <span className="bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 px-2.5 py-1 rounded-full border border-slate-200 dark:border-white/15">
                  {isBn ? 'ভুয়া স্কোর দেখানো হয় না' : 'No arbitrary score substituted'}
                </span>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="py-2.5 px-4 glass-hero-emerald text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  {isBn ? 'তথ্য পরিবর্তন করে আবার চেষ্টা করুন' : 'Adjust Inputs & Retry'}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Key Verified AquaCrop Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-emerald-50/80 dark:bg-emerald-500/12 border border-emerald-200 dark:border-emerald-400/25 rounded-2xl p-3.5">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                    {isBn ? 'শুষ্ক ফলন (AquaCrop)' : 'Dry Yield (AquaCrop)'}
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white font-mono-tabular mt-0.5">
                    {fmtNum(baselineSim.yield_ton_ha)}
                  </div>
                  <span className="text-[11px] font-bold text-[#0D7A4F] dark:text-emerald-300">
                    {isBn ? 'টন/হেক্টর' : 'ton/ha'}
                  </span>
                  {convertedBaseline && landUnit !== 'hectare' && (
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono-tabular">
                      ≈ {fmtNum(convertedBaseline.value)} {isBn ? convertedBaseline.unitBn : convertedBaseline.unitEn}
                    </span>
                  )}
                </div>

                <div className="bg-emerald-50/80 dark:bg-emerald-500/12 border border-emerald-200 dark:border-emerald-400/25 rounded-2xl p-3.5">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                    {isBn ? 'বায়োমাস' : 'Biomass'}
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white font-mono-tabular mt-0.5">
                    {fmtNum(baselineSim.biomass_ton_ha)}
                  </div>
                  <span className="text-[11px] font-bold text-[#0D7A4F] dark:text-emerald-300">
                    {isBn ? 'টন/হেক্টর' : 'ton/ha'}
                  </span>
                </div>

                <div className="bg-emerald-50/80 dark:bg-emerald-500/12 border border-emerald-200 dark:border-emerald-400/25 rounded-2xl p-3.5">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                    {isBn ? 'হার্ভেস্ট ইনডেক্স (HI)' : 'Harvest Index'}
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white font-mono-tabular mt-0.5">
                    {fmtNum(Math.round(baselineSim.harvest_index * 1000) / 10)}%
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {isBn ? 'ফলন / বায়োমাস' : 'Yield / Biomass'}
                  </span>
                </div>

                <div className="bg-emerald-50/80 dark:bg-emerald-500/12 border border-emerald-200 dark:border-emerald-400/25 rounded-2xl p-3.5">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
                    {isBn ? 'পানির উৎপাদনশীলতা' : 'Water Productivity'}
                  </span>
                  <div className="text-xl font-black text-slate-900 dark:text-white font-mono-tabular mt-0.5">
                    {baselineSim.water_productivity_kg_m3 !== null && baselineSim.water_productivity_kg_m3 !== undefined
                      ? fmtNum(baselineSim.water_productivity_kg_m3)
                      : '—'}
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    kg/m³
                  </span>
                </div>
              </div>

              {/* Scenario Comparison */}
              <div className="glass-panel-subtle rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                  <Layers className="w-4 h-4 text-[#0D7A4F] dark:text-emerald-400" />
                  <span>{isBn ? 'দৃশ্যপট তুলনা (৩টি আলাদা AquaCrop রান)' : 'Scenario Comparison (3 Separate AquaCrop Runs)'}</span>
                </div>
                <div className="space-y-2">
                  {scenarioResult.deltas.map((d) => (
                    <div key={d.scenario_id} className="bg-white/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <span className="text-xs font-black text-slate-900 dark:text-white block">
                          {isBn ? d.label_bn : d.label_en}
                        </span>
                        {d.irrigation_diff_mm !== null && d.irrigation_diff_mm !== undefined && (
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                            {isBn ? 'সেচের পার্থক্য:' : 'Irrigation Δ:'} {d.irrigation_diff_mm > 0 ? '+' : ''}{fmtNum(d.irrigation_diff_mm)} mm
                          </span>
                        )}
                      </div>
                      <div className="text-right font-mono-tabular">
                        <span className="text-sm font-black text-slate-900 dark:text-white block">
                          {fmtNum(d.yield_ton_ha)} {isBn ? 'টন/হেক্টর' : 't/ha'}
                        </span>
                        {d.scenario_id !== scenarioResult.baseline_scenario_id && (
                          <span className={`text-[11px] font-bold ${d.yield_diff_vs_current_ton_ha >= 0 ? 'text-[#0D7A4F] dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>
                            {d.yield_diff_vs_current_ton_ha >= 0 ? '+' : ''}{fmtNum(d.yield_diff_vs_current_ton_ha)} t/ha
                            {d.yield_diff_vs_current_pct !== null && d.yield_diff_vs_current_pct !== undefined
                              ? ` (${d.yield_diff_vs_current_pct >= 0 ? '+' : ''}${fmtNum(d.yield_diff_vs_current_pct)}%)`
                              : ''}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Water Stress Analysis */}
              <div className="bg-sky-50/75 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-400/25 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-black text-sky-950 dark:text-sky-200">
                  <Droplets className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{isBn ? 'পানি সংকট ও ভারসাম্য বিশ্লেষণ' : 'Water Stress & Balance Analysis'}</span>
                </div>
                <p className="text-xs text-sky-900 dark:text-sky-100 leading-relaxed">{baselineSim.water_stress.summary_note}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-tabular">
                  <div className="bg-white/75 dark:bg-white/[0.06] rounded-xl p-2">
                    <span className="text-slate-500 block">{isBn ? 'প্রস্বেদন' : 'Transpiration'}</span>
                    <strong className="text-slate-900 dark:text-white">{baselineSim.water_stress.seasonal_transpiration_mm ?? '—'} mm</strong>
                  </div>
                  <div className="bg-white/75 dark:bg-white/[0.06] rounded-xl p-2">
                    <span className="text-slate-500 block">{isBn ? 'বাষ্পীভবন' : 'Evaporation'}</span>
                    <strong className="text-slate-900 dark:text-white">{baselineSim.water_stress.seasonal_evaporation_mm ?? '—'} mm</strong>
                  </div>
                  <div className="bg-white/75 dark:bg-white/[0.06] rounded-xl p-2">
                    <span className="text-slate-500 block">{isBn ? 'মোট সেচ' : 'Irrigation'}</span>
                    <strong className="text-slate-900 dark:text-white">{baselineSim.water_stress.seasonal_irrigation_mm ?? '—'} mm</strong>
                  </div>
                  <div className="bg-white/75 dark:bg-white/[0.06] rounded-xl p-2">
                    <span className="text-slate-500 block">{isBn ? 'মোট বৃষ্টি' : 'Rainfall'}</span>
                    <strong className="text-slate-900 dark:text-white">{baselineSim.water_stress.seasonal_rainfall_mm ?? '—'} mm</strong>
                  </div>
                </div>
              </div>

              {/* Growth Timeline */}
              {baselineSim.growth_timeline.length > 0 && (
                <div className="glass-panel-subtle rounded-2xl p-4 space-y-2.5 overflow-x-auto">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {isBn ? 'বৃদ্ধির সময়রেখা (Growth Timeline)' : 'Growth Timeline'}
                  </h3>
                  <table className="w-full text-[11px] text-left font-mono-tabular">
                    <thead>
                      <tr className="text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                        <th className="py-1.5 pr-2">DAP</th>
                        <th className="py-1.5 pr-2">{isBn ? 'তারিখ' : 'Date'}</th>
                        <th className="py-1.5 pr-2">{isBn ? 'ক্যানোপি %' : 'CC %'}</th>
                        <th className="py-1.5 pr-2">{isBn ? 'বায়োমাস' : 'Biomass'}</th>
                        <th className="py-1.5">{isBn ? 'মূল (মি.)' : 'Root (m)'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const activeRows = baselineSim.growth_timeline.filter((m) => m.dap > 0);
                        const rowsToRender = activeRows.length > 0 ? activeRows : baselineSim.growth_timeline;
                        return rowsToRender.map((m, idx) => (
                          <tr
                            key={`${m.dap}-${m.date}-${idx}`}
                            className="border-b border-slate-100 dark:border-white/5 text-slate-800 dark:text-slate-200"
                          >
                            <td className="py-1 pr-2 font-bold">{fmtNum(m.dap)}</td>
                            <td className="py-1 pr-2">{m.date}</td>
                            <td className="py-1 pr-2">{m.canopy_cover_pct ?? '—'}</td>
                            <td className="py-1 pr-2">{m.biomass_ton_ha ?? '—'}</td>
                            <td className="py-1">{m.root_depth_m ?? '—'}</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Data Quality & Validation Provenance */}
              <div className="glass-panel-subtle rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-[#0D7A4F] dark:text-emerald-400" />
                  <span>{isBn ? 'ডেটার মান ও ভ্যালিডেশন অবস্থা' : 'Data Quality & Validation Status'}</span>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                  <span className="bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-full">
                    {isBn ? 'আবহাওয়া:' : 'Weather:'} {baselineSim.weather_quality.level}
                  </span>
                  <span className="bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-full">
                    {isBn ? 'মাটি:' : 'Soil:'} {baselineSim.soil_quality.level}
                  </span>
                  <span className="bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 px-2.5 py-1 rounded-full">
                    {isBn ? 'ভ্যালিডেশন:' : 'Validation:'} {baselineSim.cultivar_validation_status}
                  </span>
                  <span className="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 px-2.5 py-1 rounded-full font-mono-tabular">
                    AquaCrop v{baselineSim.model_version} · {baselineSim.parameter_version}
                  </span>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {baselineSim.assumptions_and_limitations.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>

              {/* User-Editable Farm Economics Estimator (No Fabricated Prices) */}
              <div className="glass-panel-subtle rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    {isBn ? 'লাভ-ক্ষতি হিসাব (ব্যবহারকারীর অনুমানভিত্তিক)' : 'Farm Economics Scenario (User-Input)'}
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                    {isBn ? 'কোনো গ্যারান্টি নয়' : 'Scenario only'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="block space-y-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    <span>{isBn ? 'মোট চাষ খরচ (টাকা/হেক্টর)' : 'Total Cultivation Cost (BDT/ha)'}</span>
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      placeholder={isBn ? 'যেমন: 85000' : 'e.g. 85000'}
                      value={econCostPerHa}
                      onChange={(e) => setEconCostPerHa(e.target.value)}
                      className="w-full glass-input rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block space-y-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    <span>{isBn ? 'সম্ভাব্য বিক্রয়মূল্য (টাকা/টন)' : 'Expected Crop Price (BDT/ton)'}</span>
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      placeholder={isBn ? 'যেমন: 28000' : 'e.g. 28000'}
                      value={econPricePerTon}
                      onChange={(e) => setEconPricePerTon(e.target.value)}
                      className="w-full glass-input rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
                    />
                  </label>
                </div>
                {(() => {
                  const cost = parseFloat(econCostPerHa);
                  const price = parseFloat(econPricePerTon);
                  const hasBoth = Number.isFinite(cost) && cost >= 0 && Number.isFinite(price) && price > 0;
                  if (!hasBoth) {
                    return (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {isBn
                          ? 'আপনার স্থানীয় খরচ ও বাজারদর লিখুন — AquaCrop ফলনের ওপর ভিত্তি করে আনুমানিক আয় ও নিট মার্জিন হিসাব করা হবে (ভুয়া বাজারদর ব্যবহার করা হয় না)।'
                          : 'Enter your local cost and market price to estimate gross revenue, net margin, and break-even yield from the simulated AquaCrop output (no invented prices).'}
                      </p>
                    );
                  }
                  const grossRev = baselineSim.yield_ton_ha * price;
                  const netMargin = grossRev - cost;
                  const breakEvenYield = cost / price;
                  const bdtFmt = (n: number) => Math.round(n).toLocaleString(isBn ? 'bn-BD' : 'en-US');
                  return (
                    <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                      <div className="rounded-xl bg-emerald-50/75 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-400/25 p-2">
                        <div className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{isBn ? 'মোট আয়' : 'Gross Rev'}</div>
                        <div className="text-xs font-black text-emerald-900 dark:text-emerald-200 font-mono-tabular">৳{bdtFmt(grossRev)}</div>
                      </div>
                      <div className={`rounded-xl border p-2 ${netMargin >= 0 ? 'bg-emerald-50/75 dark:bg-emerald-500/10 border-emerald-200/70 dark:border-emerald-400/25' : 'bg-red-50/75 dark:bg-red-500/10 border-red-200/70 dark:border-red-400/25'}`}>
                        <div className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{isBn ? 'নিট মার্জিন' : 'Net Margin'}</div>
                        <div className={`text-xs font-black font-mono-tabular ${netMargin >= 0 ? 'text-emerald-900 dark:text-emerald-200' : 'text-red-700 dark:text-red-300'}`}>৳{bdtFmt(netMargin)}</div>
                      </div>
                      <div className="rounded-xl bg-slate-50/80 dark:bg-white/5 border border-slate-200 dark:border-white/15 p-2">
                        <div className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{isBn ? 'ব্রেক-ইভেন' : 'Break-even'}</div>
                        <div className="text-xs font-black text-slate-900 dark:text-white font-mono-tabular">{breakEvenYield.toFixed(2)} t/ha</div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Separate Gemini AI Recommendations */}
              <div className="glass-panel-subtle rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-sm font-black text-slate-900 dark:text-white flex-wrap">
                    <Sprout className="w-4 h-4 text-[#10B981] dark:text-emerald-400" />
                    <span>
                      {isAdviceFallback
                        ? isBn ? 'সাধারণ পরামর্শ (AI নয়)' : 'General Advice (Not AI)'
                        : isBn ? 'AI কৃষি পরামর্শ (AquaCrop-ভিত্তিক)' : 'AI Recommendations (AquaCrop-Grounded)'}
                    </span>
                  </div>
                  {isAdviceFallback && (
                    <span title={adviceFallbackReason || undefined} className="bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      {isBn ? 'সাধারণ পরামর্শ (AI নয়)' : 'General Advice (Not AI)'}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeAdvice.tasks.map((t, i) => (
                    <div key={i} className="bg-emerald-50/75 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-400/25 rounded-xl p-2.5 flex items-start gap-2 text-xs font-bold text-slate-900 dark:text-slate-100">
                      <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0 mt-0.5" />
                      <span>{t}</span>
                    </div>
                  ))}
                </div>

                <div className="bg-amber-50/80 dark:bg-amber-500/12 border border-amber-200 dark:border-amber-400/30 rounded-xl p-3 space-y-1 text-xs text-amber-950 dark:text-amber-100">
                  {activeAdvice.alerts.map((a, i) => <p key={i}>• {a}</p>)}
                </div>

                <div className="space-y-2 text-xs text-slate-700 dark:text-slate-200">
                  <div className="bg-slate-50/75 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 rounded-xl p-3 space-y-1">
                    <strong className="block text-slate-900 dark:text-white">{isBn ? 'সার ব্যবস্থাপনা' : 'Fertilizer Management'}</strong>
                    {activeAdvice.fertilizer.map((tip, i) => <p key={i}>• {tip}</p>)}
                  </div>
                  <div className="bg-slate-50/75 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 rounded-xl p-3 space-y-1">
                    <strong className="block text-slate-900 dark:text-white">{isBn ? 'চারা রোপণ' : 'Spacing & Canopy'}</strong>
                    {activeAdvice.spacing.map((tip, i) => <p key={i}>• {tip}</p>)}
                  </div>
                  <div className="bg-slate-50/75 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 rounded-xl p-3 space-y-1">
                    <strong className="block text-slate-900 dark:text-white">{isBn ? 'পোকামাকড় দমন (DAE পরামর্শ)' : 'Pest Management (DAE)'}</strong>
                    {activeAdvice.pest.map((tip, i) => <p key={i}>• {tip}</p>)}
                  </div>
                </div>
              </div>

              {/* Scientific References */}
              <div className="glass-panel-subtle rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-slate-900 dark:text-white">
                  <BookOpen className="w-3.5 h-3.5 text-[#0D7A4F] dark:text-emerald-400" />
                  <span>{isBn ? 'বৈজ্ঞানিক সূত্রসমূহ' : 'Scientific References'}</span>
                </div>
                {baselineSim.scientific_references.map((ref, i) => (
                  <p key={i} className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">• {ref}</p>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="py-3.5 bg-slate-100/80 dark:bg-white/10 hover:bg-slate-200 border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white font-bold rounded-2xl flex items-center justify-center gap-1.5 text-sm cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isBn ? 'রিপোর্ট ডাউনলোড' : 'Download Report'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenChatWithTopic
                      ? onOpenChatWithTopic(
                          isBn
                            ? `আমার ${baselineSim.cultivar_name_bn} (${baselineSim.crop_name_bn}) এর AquaCrop শুষ্ক ফলন ${baselineSim.yield_ton_ha} টন/হেক্টর। পানি ব্যবস্থাপনা ও পরবর্তী করণীয় কী?`
                            : `My ${baselineSim.cultivar_name_en} AquaCrop dry yield is ${baselineSim.yield_ton_ha} t/ha. What water and field management steps should I follow?`
                        )
                      : onBack()
                  }
                  className="py-3.5 glass-hero-emerald hover:brightness-110 text-white font-bold rounded-2xl shadow-md flex items-center justify-center gap-1.5 text-sm cursor-pointer"
                >
                  <span>{onOpenChatWithTopic ? (isBn ? 'AI-কে জিজ্ঞেস করুন' : 'Ask AI') : (isBn ? 'হোমে ফিরুন' : 'Back Home')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
