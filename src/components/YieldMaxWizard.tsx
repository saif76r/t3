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
} from 'lucide-react';
import { Language } from '../types';
import { getDistrictNameBn } from '../data/bangladeshAgriData';
import { toBnDigits } from '../utils/agronomicEngine';

interface YieldMaxWizardProps {
  language: Language;
  onBack: () => void;
  onOpenChatWithTopic?: (topic: string) => void;
  district?: string;
}

interface VarietyInfo {
  id: string;
  nameBn: string;
  nameEn: string;
  seasonTagBn: string;
  maxTonPerAcre: number;
  idealSeedKgPerAcre: [number, number];
}

interface CropConfig {
  id: string;
  emoji: string;
  nameBn: string;
  nameEn: string;
  pricePerTonBdt: number;
  seasons: Array<{
    id: string;
    nameBn: string;
    nameEn: string;
    periodBn: string;
    periodEn: string;
    image: string;
  }>;
  varieties: VarietyInfo[];
}

const CROP_CONFIGS: CropConfig[] = [
  {
    id: 'rice',
    emoji: '🌾',
    nameBn: 'ধান',
    nameEn: 'Rice (Paddy)',
    pricePerTonBdt: 34000,
    seasons: [
      { id: 'aman', nameBn: 'আমন', nameEn: 'Aman', periodBn: 'জুন - অক্টোবর', periodEn: 'Jun - Oct', image: '/images/crop_rice.jpg' },
      { id: 'aus', nameBn: 'আউশ', nameEn: 'Aus', periodBn: 'এপ্রিল - জুলাই', periodEn: 'Apr - Jul', image: '/images/aerial_field.jpg' },
      { id: 'boro', nameBn: 'বোরো', nameEn: 'Boro', periodBn: 'নভেম্বর - এপ্রিল', periodEn: 'Nov - Apr', image: '/images/crop_wheat.jpg' },
    ],
    varieties: [
      { id: 'brri28', nameBn: 'ব্রি ধান ২৮ (জনপ্রিয় বোরো)', nameEn: 'BRRI dhan28 (Popular Boro)', seasonTagBn: 'বোরো', maxTonPerAcre: 3.0, idealSeedKgPerAcre: [6, 10] },
      { id: 'brri29', nameBn: 'ব্রি ধান ২৯ (উচ্চফলনশীল)', nameEn: 'BRRI dhan29 (High Yield)', seasonTagBn: 'বোরো', maxTonPerAcre: 3.4, idealSeedKgPerAcre: [6, 10] },
      { id: 'brri49', nameBn: 'ব্রি ধান ৪৯ (জনপ্রিয় আমন)', nameEn: 'BRRI dhan49 (Popular Aman)', seasonTagBn: 'আমন', maxTonPerAcre: 2.6, idealSeedKgPerAcre: [6, 10] },
      { id: 'brri51', nameBn: 'ব্রি ধান ৫১ (জলমগ্নতা সহনশীল)', nameEn: 'BRRI dhan51 (Submergence Tolerant)', seasonTagBn: 'আমন', maxTonPerAcre: 2.5, idealSeedKgPerAcre: [7, 10] },
      { id: 'brri71', nameBn: 'ব্রি ধান ৭১ (খরা সহনশীল)', nameEn: 'BRRI dhan71 (Drought Tolerant)', seasonTagBn: 'আমন', maxTonPerAcre: 2.6, idealSeedKgPerAcre: [6, 9] },
      { id: 'brri75', nameBn: 'ব্রি ধান ৭৫ (স্বল্পমেয়াদী সুগন্ধি)', nameEn: 'BRRI dhan75 (Short Duration)', seasonTagBn: 'আমন', maxTonPerAcre: 2.5, idealSeedKgPerAcre: [6, 9] },
      { id: 'brri87', nameBn: 'ব্রি ধান ৮৭ (উচ্চফলনশীল আমন)', nameEn: 'BRRI dhan87 (High Yield Aman)', seasonTagBn: 'আমন', maxTonPerAcre: 2.9, idealSeedKgPerAcre: [6, 10] },
      { id: 'brri89', nameBn: 'ব্রি ধান ৮৯ (মেগা বোরো)', nameEn: 'BRRI dhan89 (Mega Boro)', seasonTagBn: 'বোরো', maxTonPerAcre: 3.5, idealSeedKgPerAcre: [6, 10] },
      { id: 'brri100', nameBn: 'বঙ্গবন্ধু ধান ১০০ (জিংক সমৃদ্ধ)', nameEn: 'Bangabandhu dhan100 (Zinc Rich)', seasonTagBn: 'বোরো', maxTonPerAcre: 3.2, idealSeedKgPerAcre: [6, 9] },
      { id: 'binadhan7', nameBn: 'বিনাধান-৭ (আগাম আমন)', nameEn: 'Binadhan-7 (Early Aman)', seasonTagBn: 'আমন', maxTonPerAcre: 2.4, idealSeedKgPerAcre: [6, 10] },
    ],
  },
  {
    id: 'wheat',
    emoji: '🌾',
    nameBn: 'গম',
    nameEn: 'Wheat',
    pricePerTonBdt: 36000,
    seasons: [
      { id: 'rabi', nameBn: 'রবি (শীত)', nameEn: 'Rabi', periodBn: 'নভেম্বর - মার্চ', periodEn: 'Nov - Mar', image: '/images/crop_wheat.jpg' },
      { id: 'early_rabi', nameBn: 'আগাম রবি', nameEn: 'Early Rabi', periodBn: 'অক্টোবর - ফেব্রুয়ারি', periodEn: 'Oct - Feb', image: '/images/aerial_field.jpg' },
      { id: 'late_rabi', nameBn: 'নাবি রবি', nameEn: 'Late Rabi', periodBn: 'ডিসেম্বর - এপ্রিল', periodEn: 'Dec - Apr', image: '/images/crop_rice.jpg' },
    ],
    varieties: [
      { id: 'bari33', nameBn: 'বারি গম ৩৩ (ব্লাস্ট প্রতিরোধী)', nameEn: 'BARI Gom 33 (Blast Resistant)', seasonTagBn: 'রবি', maxTonPerAcre: 2.1, idealSeedKgPerAcre: [45, 50] },
      { id: 'bari30', nameBn: 'বারি গম ৩০ (তাপ সহনশীল)', nameEn: 'BARI Gom 30 (Heat Tolerant)', seasonTagBn: 'রবি', maxTonPerAcre: 2.0, idealSeedKgPerAcre: [45, 50] },
      { id: 'bari26', nameBn: 'বারি গম ২৬ (জনপ্রিয়)', nameEn: 'BARI Gom 26', seasonTagBn: 'রবি', maxTonPerAcre: 1.9, idealSeedKgPerAcre: [45, 52] },
    ],
  },
  {
    id: 'maize',
    emoji: '🌽',
    nameBn: 'ভুট্টা',
    nameEn: 'Maize (Corn)',
    pricePerTonBdt: 30000,
    seasons: [
      { id: 'rabi', nameBn: 'রবি ভুট্টা', nameEn: 'Rabi', periodBn: 'নভেম্বর - মার্চ', periodEn: 'Nov - Mar', image: '/images/crop_maize.jpg' },
      { id: 'kharif1', nameBn: 'খরিপ-১', nameEn: 'Kharif-1', periodBn: 'মার্চ - জুন', periodEn: 'Mar - Jun', image: '/images/aerial_field.jpg' },
      { id: 'kharif2', nameBn: 'খরিপ-২', nameEn: 'Kharif-2', periodBn: 'জুলাই - অক্টোবর', periodEn: 'Jul - Oct', image: '/images/crop_rice.jpg' },
    ],
    varieties: [
      { id: 'bari_maize9', nameBn: 'বারি হাইব্রিড ভুট্টা-৯', nameEn: 'BARI Hybrid Maize-9', seasonTagBn: 'রবি', maxTonPerAcre: 4.5, idealSeedKgPerAcre: [8, 10] },
      { id: 'bari_maize16', nameBn: 'বারি হাইব্রিড ভুট্টা-১৬', nameEn: 'BARI Hybrid Maize-16', seasonTagBn: 'রবি', maxTonPerAcre: 4.8, idealSeedKgPerAcre: [8, 10] },
      { id: 'nk40', nameBn: 'এনকে-৪০ (উচ্চফলনশীল)', nameEn: 'NK-40 Hybrid', seasonTagBn: 'রবি', maxTonPerAcre: 4.4, idealSeedKgPerAcre: [8, 10] },
    ],
  },
  {
    id: 'potato',
    emoji: '🥔',
    nameBn: 'আলু',
    nameEn: 'Potato',
    pricePerTonBdt: 24000,
    seasons: [
      { id: 'rabi', nameBn: 'রবি (শীত)', nameEn: 'Rabi', periodBn: 'নভেম্বর - ফেব্রুয়ারি', periodEn: 'Nov - Feb', image: '/images/crop_potato.jpg' },
      { id: 'early', nameBn: 'আগাম আলু', nameEn: 'Early', periodBn: 'অক্টোবর - জানুয়ারি', periodEn: 'Oct - Jan', image: '/images/aerial_field.jpg' },
      { id: 'late', nameBn: 'নাবি আলু', nameEn: 'Late', periodBn: 'ডিসেম্বর - মার্চ', periodEn: 'Dec - Mar', image: '/images/crop_mustard.jpg' },
    ],
    varieties: [
      { id: 'diamant', nameBn: 'ডায়মন্ড (বারি আলু-৭)', nameEn: 'Diamant (BARI Alu-7)', seasonTagBn: 'রবি', maxTonPerAcre: 12.5, idealSeedKgPerAcre: [600, 750] },
      { id: 'cardinal', nameBn: 'কার্ডিনাল (বারি আলু-৮)', nameEn: 'Cardinal (BARI Alu-8)', seasonTagBn: 'রবি', maxTonPerAcre: 12.0, idealSeedKgPerAcre: [600, 750] },
      { id: 'asterix', nameBn: 'অ্যাস্টেরিক্স (লাল আলু)', nameEn: 'Asterix (BARI Alu-25)', seasonTagBn: 'রবি', maxTonPerAcre: 13.0, idealSeedKgPerAcre: [600, 750] },
    ],
  },
  {
    id: 'mustard',
    emoji: '🌼',
    nameBn: 'সরিষা',
    nameEn: 'Mustard',
    pricePerTonBdt: 78000,
    seasons: [
      { id: 'rabi', nameBn: 'রবি (শীত)', nameEn: 'Rabi', periodBn: 'অক্টোবর - ফেব্রুয়ারি', periodEn: 'Oct - Feb', image: '/images/crop_mustard.jpg' },
      { id: 'early_rabi', nameBn: 'আগাম রবি', nameEn: 'Early Rabi', periodBn: 'অক্টোবর - জানুয়ারি', periodEn: 'Oct - Jan', image: '/images/aerial_field.jpg' },
      { id: 'late_rabi', nameBn: 'নাবি রবি', nameEn: 'Late Rabi', periodBn: 'নভেম্বর - ফেব্রুয়ারি', periodEn: 'Nov - Feb', image: '/images/crop_wheat.jpg' },
    ],
    varieties: [
      { id: 'bari14', nameBn: 'বারি সরিষা-১৪ (স্বল্পমেয়াদী)', nameEn: 'BARI Sarisha-14', seasonTagBn: 'রবি', maxTonPerAcre: 0.75, idealSeedKgPerAcre: [2.5, 3.5] },
      { id: 'bari17', nameBn: 'বারি সরিষা-১৭ (উচ্চ তেল)', nameEn: 'BARI Sarisha-17', seasonTagBn: 'রবি', maxTonPerAcre: 0.85, idealSeedKgPerAcre: [2.5, 3.5] },
      { id: 'bari18', nameBn: 'বারি সরিষা-১৮ (ক্যানোলা টাইপ)', nameEn: 'BARI Sarisha-18', seasonTagBn: 'রবি', maxTonPerAcre: 0.95, idealSeedKgPerAcre: [2.5, 3.5] },
    ],
  },
  {
    id: 'jute',
    emoji: '🌿',
    nameBn: 'পাট',
    nameEn: 'Jute',
    pricePerTonBdt: 68000,
    seasons: [
      { id: 'kharif1', nameBn: 'খরিপ-১ (তোষা)', nameEn: 'Kharif-1', periodBn: 'মার্চ - জুলাই', periodEn: 'Mar - Jul', image: '/images/crop_jute.jpg' },
      { id: 'early', nameBn: 'আগাম দেশি পাট', nameEn: 'Early Deshi', periodBn: 'ফেব্রুয়ারি - জুন', periodEn: 'Feb - Jun', image: '/images/aerial_field.jpg' },
      { id: 'late', nameBn: 'নাবি পাট', nameEn: 'Late', periodBn: 'এপ্রিল - আগস্ট', periodEn: 'Apr - Aug', image: '/images/crop_rice.jpg' },
    ],
    varieties: [
      { id: 'o9897', nameBn: 'ও-৯৮৯৭ (উচ্চফলনশীল তোষা)', nameEn: 'O-9897 (Tossa Jute)', seasonTagBn: 'খরিপ-১', maxTonPerAcre: 1.4, idealSeedKgPerAcre: [2, 3] },
      { id: 'bjri8', nameBn: 'বিজেআরআই তোষা পাট-৮', nameEn: 'BJRI Tossa Pat-8', seasonTagBn: 'খরিপ-১', maxTonPerAcre: 1.5, idealSeedKgPerAcre: [2, 3] },
    ],
  },
  {
    id: 'tomato',
    emoji: '🍅',
    nameBn: 'টমেটো',
    nameEn: 'Tomato',
    pricePerTonBdt: 35000,
    seasons: [
      { id: 'rabi', nameBn: 'শীতকালীন রবি', nameEn: 'Winter Rabi', periodBn: 'অক্টোবর - মার্চ', periodEn: 'Oct - Mar', image: '/images/crop_tomato.jpg' },
      { id: 'summer', nameBn: 'গ্রীষ্মকালীন', nameEn: 'Summer', periodBn: 'এপ্রিল - আগস্ট', periodEn: 'Apr - Aug', image: '/images/aerial_field.jpg' },
      { id: 'late', nameBn: 'নাবি শীত', nameEn: 'Late Winter', periodBn: 'ডিসেম্বর - এপ্রিল', periodEn: 'Dec - Apr', image: '/images/crop_chili.jpg' },
    ],
    varieties: [
      { id: 'bari14_t', nameBn: 'বারি টমেটো-১৪ (রোগ প্রতিরোধী)', nameEn: 'BARI Tomato-14', seasonTagBn: 'রবি', maxTonPerAcre: 24, idealSeedKgPerAcre: [0.1, 0.2] },
      { id: 'bari15_t', nameBn: 'বারি টমেটো-১৫', nameEn: 'BARI Tomato-15', seasonTagBn: 'রবি', maxTonPerAcre: 26, idealSeedKgPerAcre: [0.1, 0.2] },
      { id: 'ratan', nameBn: 'রতন (জনপ্রিয় জাত)', nameEn: 'Ratan', seasonTagBn: 'রবি', maxTonPerAcre: 22, idealSeedKgPerAcre: [0.1, 0.2] },
    ],
  },
  {
    id: 'eggplant',
    emoji: '🍆',
    nameBn: 'বেগুন',
    nameEn: 'Eggplant (Brinjal)',
    pricePerTonBdt: 32000,
    seasons: [
      { id: 'rabi', nameBn: 'শীতকালীন', nameEn: 'Winter', periodBn: 'সেপ্টেম্বর - মার্চ', periodEn: 'Sep - Mar', image: '/images/crop_brinjal.jpg' },
      { id: 'kharif', nameBn: 'গ্রীষ্ম/বর্ষা', nameEn: 'Summer/Rainy', periodBn: 'মার্চ - আগস্ট', periodEn: 'Mar - Aug', image: '/images/aerial_field.jpg' },
      { id: 'year_round', nameBn: 'বারোমাসি', nameEn: 'Year-round', periodBn: 'সারা বছর', periodEn: 'All Year', image: '/images/crop_chili.jpg' },
    ],
    varieties: [
      { id: 'bari_bt2', nameBn: 'বারি বিটি বেগুন-২ (ডগা পোকা রোধী)', nameEn: 'BARI Bt Brinjal-2', seasonTagBn: 'বারোমাসি', maxTonPerAcre: 18, idealSeedKgPerAcre: [0.15, 0.25] },
      { id: 'bari8_e', nameBn: 'বারি বেগুন-৮', nameEn: 'BARI Begun-8', seasonTagBn: 'শীতকালীন', maxTonPerAcre: 16, idealSeedKgPerAcre: [0.15, 0.25] },
    ],
  },
  {
    id: 'onion',
    emoji: '🧅',
    nameBn: 'পেঁয়াজ',
    nameEn: 'Onion',
    pricePerTonBdt: 52000,
    seasons: [
      { id: 'rabi', nameBn: 'হালি / রবি', nameEn: 'Rabi', periodBn: 'নভেম্বর - মার্চ', periodEn: 'Nov - Mar', image: '/images/crop_onion.jpg' },
      { id: 'murikata', nameBn: 'মুড়িকাটা', nameEn: 'Murikata', periodBn: 'অক্টোবর - জানুয়ারি', periodEn: 'Oct - Jan', image: '/images/aerial_field.jpg' },
      { id: 'kharif', nameBn: 'গ্রীষ্মকালীন', nameEn: 'Summer', periodBn: 'জুন - অক্টোবর', periodEn: 'Jun - Oct', image: '/images/crop_potato.jpg' },
    ],
    varieties: [
      { id: 'taherpuri', nameBn: 'তাহেরপুরী (দেশি জাত)', nameEn: 'Taherpuri Local', seasonTagBn: 'রবি', maxTonPerAcre: 6.5, idealSeedKgPerAcre: [3, 4] },
      { id: 'bari_onion4', nameBn: 'বারি পেঁয়াজ-৪ (উচ্চফলনশীল)', nameEn: 'BARI Onion-4', seasonTagBn: 'রবি', maxTonPerAcre: 8.5, idealSeedKgPerAcre: [3, 4] },
    ],
  },
  {
    id: 'chili',
    emoji: '🌶️',
    nameBn: 'মরিচ',
    nameEn: 'Chili',
    pricePerTonBdt: 65000,
    seasons: [
      { id: 'rabi', nameBn: 'রবি (শীত)', nameEn: 'Rabi', periodBn: 'অক্টোবর - মার্চ', periodEn: 'Oct - Mar', image: '/images/crop_chili.jpg' },
      { id: 'kharif1', nameBn: 'খরিপ (বর্ষা)', nameEn: 'Kharif', periodBn: 'মার্চ - আগস্ট', periodEn: 'Mar - Aug', image: '/images/aerial_field.jpg' },
      { id: 'year_round', nameBn: 'বারোমাসি', nameEn: 'Year-round', periodBn: 'সারা বছর', periodEn: 'All Year', image: '/images/crop_tomato.jpg' },
    ],
    varieties: [
      { id: 'bogura_chili', nameBn: 'বগুড়া ঝাল মরিচ (উচ্চফলনশীল)', nameEn: 'Bogura Chili', seasonTagBn: 'রবি', maxTonPerAcre: 5.5, idealSeedKgPerAcre: [0.3, 0.5] },
      { id: 'bari_chili2', nameBn: 'বারি মরিচ-২', nameEn: 'BARI Morich-2', seasonTagBn: 'বারোমাসি', maxTonPerAcre: 6.0, idealSeedKgPerAcre: [0.3, 0.5] },
    ],
  },
  {
    id: 'mango',
    emoji: '🥭',
    nameBn: 'আম',
    nameEn: 'Mango',
    pricePerTonBdt: 60000,
    seasons: [
      { id: 'main', nameBn: 'মূল মৌসুম', nameEn: 'Main Season', periodBn: 'জানুয়ারি - জুলাই', periodEn: 'Jan - Jul', image: '/images/crop_mango.jpg' },
      { id: 'early', nameBn: 'আগাম', nameEn: 'Early', periodBn: 'মার্চ - মে', periodEn: 'Mar - May', image: '/images/aerial_field.jpg' },
      { id: 'late', nameBn: 'নাবি আম', nameEn: 'Late', periodBn: 'জুন - আগস্ট', periodEn: 'Jun - Aug', image: '/images/crop_rice.jpg' },
    ],
    varieties: [
      { id: 'amrapali', nameBn: 'আম্রপালি (উচ্চফলনশীল)', nameEn: 'Amrapali', seasonTagBn: 'মূল মৌসুম', maxTonPerAcre: 6.5, idealSeedKgPerAcre: [100, 160] },
      { id: 'himsagar', nameBn: 'হিমসাগর / ক্ষীরসাপাতি', nameEn: 'Himsagar', seasonTagBn: 'মূল মৌসুম', maxTonPerAcre: 5.8, idealSeedKgPerAcre: [40, 60] },
      { id: 'bari4_m', nameBn: 'বারি আম-৪ (নাবি)', nameEn: 'BARI Aam-4', seasonTagBn: 'নাবি', maxTonPerAcre: 7.0, idealSeedKgPerAcre: [60, 100] },
    ],
  },
];

interface YieldAdvice {
  tasks: string[];
  alerts: string[];
  fertilizer: string[];
  spacing: string[];
  pest: string[];
}

export const YieldMaxWizard: React.FC<YieldMaxWizardProps> = ({
  language,
  onBack,
  onOpenChatWithTopic,
  district = 'Bogura',
}) => {
  const isBn = language === 'bn';
  const districtBn = getDistrictNameBn(district);

  // Wizard Steps: 1 = Crop Info, 2 = Land Info, 3 = Input Info, 4 = Analysis, 5 = Results
  const [step, setStep] = useState<number>(1);

  // Step 1 state
  const [cropId, setCropId] = useState<string>('rice');
  const currentCrop = useMemo(
    () => CROP_CONFIGS.find((c) => c.id === cropId) || CROP_CONFIGS[0],
    [cropId]
  );
  const [varietyId, setVarietyId] = useState<string>(CROP_CONFIGS[0].varieties[0].id);
  const currentVariety = useMemo(
    () => currentCrop.varieties.find((v) => v.id === varietyId) || currentCrop.varieties[0],
    [currentCrop, varietyId]
  );
  const [seasonId, setSeasonId] = useState<string>(CROP_CONFIGS[0].seasons[0].id);

  // Step 2 state
  const [landArea, setLandArea] = useState<string>('2');
  const [landUnit, setLandUnit] = useState<'acre' | 'bigha' | 'decimal' | 'hectare'>('acre');
  const [soilType, setSoilType] = useState<string>('loam');
  const [hasPhReport, setHasPhReport] = useState<boolean>(false);
  const [soilPh, setSoilPh] = useState<string>('6.5');

  // Step 3 state
  const [sowingDate, setSowingDate] = useState<string>('2026-05-15');
  const [seedQuantity, setSeedQuantity] = useState<string>('8');
  const [irrigationMode, setIrrigationMode] = useState<string>('regular');
  const [currentStage, setCurrentStage] = useState<string>('transplanting');
  const [extraNotes, setExtraNotes] = useState<string>('');

  const [aiAdvice, setAiAdvice] = useState<YieldAdvice | null>(null);
  const [isAdviceFallback, setIsAdviceFallback] = useState<boolean>(false);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const analysisAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      analysisAbortRef.current?.abort();
    };
  }, []);

  const handleCropChange = (newCropId: string) => {
    setCropId(newCropId);
    const found = CROP_CONFIGS.find((c) => c.id === newCropId) || CROP_CONFIGS[0];
    setVarietyId(found.varieties[0].id);
    setSeasonId(found.seasons[0].id);
    const midSeed = Math.round(((found.varieties[0].idealSeedKgPerAcre[0] + found.varieties[0].idealSeedKgPerAcre[1]) / 2) * 10) / 10;
    setSeedQuantity(String(midSeed));
  };

  const handleRunAnalysis = async () => {
    analysisAbortRef.current?.abort();
    const controller = new AbortController();
    analysisAbortRef.current = controller;

    setAiAdvice(null);
    setIsAdviceFallback(false);
    setIsAnalyzing(true);
    setStep(4);

    const selectedSeason = currentCrop.seasons.find((s) => s.id === seasonId) || currentCrop.seasons[0];

    try {
      const response = await fetch('/api/gemini/yield-advice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          crop: isBn ? currentCrop.nameBn : currentCrop.nameEn,
          variety: isBn ? currentVariety.nameBn : currentVariety.nameEn,
          season: isBn ? selectedSeason.nameBn : selectedSeason.nameEn,
          district: isBn ? districtBn : district,
          soilType,
          soilPh: hasPhReport ? soilPh : '',
          sowingDate,
          irrigationMode,
          currentStage,
          extraNotes,
          score: results.score,
          language,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const advice = data?.advice;
      const isValid =
        advice &&
        Array.isArray(advice.tasks) &&
        advice.tasks.length > 0 &&
        Array.isArray(advice.alerts) &&
        advice.alerts.length > 0 &&
        Array.isArray(advice.fertilizer) &&
        advice.fertilizer.length > 0 &&
        Array.isArray(advice.spacing) &&
        advice.spacing.length > 0 &&
        Array.isArray(advice.pest) &&
        advice.pest.length > 0;

      if (!controller.signal.aborted) {
        if (isValid) {
          setAiAdvice(advice as YieldAdvice);
          setIsAdviceFallback(false);
        } else {
          setAiAdvice(null);
          setIsAdviceFallback(true);
        }
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      if (!controller.signal.aborted) {
        setAiAdvice(null);
        setIsAdviceFallback(true);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsAnalyzing(false);
        setStep(5);
      }
    }
  };

  // Dynamic Agronomic Yield, Score & Profit Engine
  const results = useMemo(() => {
    const areaNum = Math.max(0.1, parseFloat(landArea) || 2);
    const acres =
      landUnit === 'acre'
        ? areaNum
        : landUnit === 'bigha'
        ? areaNum * 0.33
        : landUnit === 'hectare'
        ? areaNum * 2.471
        : areaNum * 0.01;

    let score = 91;
    // Soil type calibration
    if (soilType === 'sandy_loam') score -= 4;
    else if (soilType === 'clay') score -= 6;
    else if (soilType === 'silt_loam') score += 1;

    // pH calibration
    if (hasPhReport) {
      const phVal = parseFloat(soilPh) || 6.5;
      if (phVal < 5.5 || phVal > 7.8) score -= 9;
      else if (phVal >= 6.0 && phVal <= 7.2) score += 2;
    }

    // Irrigation calibration
    if (irrigationMode === 'rainfed') score -= 11;
    else if (irrigationMode === 'deficit') score -= 18;
    else if (irrigationMode === 'awd') score += 2;

    // Seed rate alignment
    const [minSeed, maxSeed] = currentVariety.idealSeedKgPerAcre;
    const seedNum = parseFloat(seedQuantity) || minSeed;
    if (seedNum < minSeed * 0.7 || seedNum > maxSeed * 1.45) score -= 8;

    score = Math.max(42, Math.min(98, Math.round(score)));

    const maxYieldPerAcre = currentVariety.maxTonPerAcre;
    const efficiencyFactor = Math.min(0.92, Math.max(0.55, score / 118));
    const currentYieldPerAcre = Math.round(maxYieldPerAcre * efficiencyFactor * 10) / 10;

    const unitFactor =
      landUnit === 'acre'
        ? 1
        : landUnit === 'bigha'
        ? 0.33
        : landUnit === 'hectare'
        ? 2.471
        : 0.01;

    const isDecimalUnit = landUnit === 'decimal';
    const currentYieldPerUnit = isDecimalUnit
      ? Math.round(currentYieldPerAcre * 0.01 * 1000 * 10) / 10
      : Math.round(currentYieldPerAcre * unitFactor * 10) / 10;
    const maxYieldPerUnit = isDecimalUnit
      ? Math.round(maxYieldPerAcre * 0.01 * 1000 * 10) / 10
      : Math.round(maxYieldPerAcre * unitFactor * 10) / 10;

    // Added profit if farmer adopts full recommendations across their total land area
    const yieldGainTons = Math.max(0.2, (maxYieldPerAcre - currentYieldPerAcre) * acres);
    const addedProfitBdt = Math.round(yieldGainTons * currentCrop.pricePerTonBdt * 1.215);

    const unitLabelBn =
      landUnit === 'acre' ? 'একর' : landUnit === 'bigha' ? 'বিঘা' : landUnit === 'hectare' ? 'হেক্টর' : 'শতাংশ';
    const unitLabelEn =
      landUnit === 'acre' ? 'Acre' : landUnit === 'bigha' ? 'Bigha' : landUnit === 'hectare' ? 'Hectare' : 'Decimal';
    const yieldUnitBn = isDecimalUnit ? 'কেজি/শতাংশ' : `টন/${unitLabelBn}`;
    const yieldUnitEn = isDecimalUnit ? 'kg/Decimal' : `Ton/${unitLabelEn}`;

    const selectedSeasonObj = currentCrop.seasons.find((s) => s.id === seasonId) || currentCrop.seasons[0];

    return {
      score,
      currentYieldPerUnit,
      maxYieldPerUnit,
      addedProfitBdt,
      unitLabelBn,
      unitLabelEn,
      yieldUnitBn,
      yieldUnitEn,
      selectedSeasonObj,
      idealSeedRange: `${currentVariety.idealSeedKgPerAcre[0]}-${currentVariety.idealSeedKgPerAcre[1]}`,
    };
  }, [landArea, landUnit, soilType, hasPhReport, soilPh, irrigationMode, seedQuantity, currentVariety, currentCrop, seasonId]);

  const defaultAdvice: YieldAdvice = useMemo(
    () => ({
      tasks: [
        isBn
          ? 'জমিতে পরিমিত পানির স্তর (২-৩ সেমি) বজায় রাখা'
          : 'Maintain optimal 2-3 cm field moisture level',
        isBn
          ? 'চারা রোপণ ও গাছের ফাঁকা জায়গায় পুনরায় চারা লাগানো'
          : 'Inspect spacing and fill any missing gaps promptly',
        isBn
          ? 'আগাছা পরিষ্কার রাখা ও পাতার স্বাস্থ্য পর্যবেক্ষণ'
          : 'Keep plot weed-free and monitor early leaf health',
      ],
      alerts: [
        isBn
          ? `${districtBn} অঞ্চলে ${results.selectedSeasonObj.nameBn} মৌসুমে আবহাওয়া পরিবর্তনের দিকে খেয়াল রাখুন।`
          : `Monitor weather shifts during ${results.selectedSeasonObj.nameEn} season in ${district}.`,
        isBn
          ? `${currentVariety.nameBn} জাতটি সঠিক সময়ে রোপণ ও সেচ পরিচালনা করা জরুরি, অতিরিক্ত দেরি করলে ফলন কমে যেতে পারে।`
          : `Timely planting and irrigation for ${currentVariety.nameEn} is critical to prevent yield loss.`,
      ],
      fertilizer: [
        isBn
          ? `${currentVariety.nameBn} এর জন্য অনুমোদিত মাত্রায় টিএসপি এবং এমওপি সার জমি তৈরির শেষ চাষের সময় প্রয়োগ নিশ্চিত করুন।`
          : `Ensure recommended basal TSP and MoP application during final land preparation for ${currentVariety.nameEn}.`,
      ],
      spacing: [
        isBn
          ? 'সারিবদ্ধভাবে ২৫ সেমি x ১৫ সেমি দূরত্ব বজায় রেখে চারা বা বীজ রোপণ করুন যাতে পর্যাপ্ত আলো-বাতাস চলাচল করতে পারে।'
          : 'Maintain proper 25 cm x 15 cm row-to-plant spacing to maximize sunlight and airflow.',
      ],
      pest: [
        isBn
          ? 'রোপণের পর নিয়মিত জমি পর্যবেক্ষণ করুন এবং ক্ষতিকর পোকার ডিমের গাদা বা প্রাথমিক আক্রমণ দেখলে তা সংগ্রহ করে ধ্বংস করুন। কোনো ব্যবস্থা নেওয়ার আগে স্থানীয় উপ-সহকারী কৃষি কর্মকর্তা (DAE)-এর পরামর্শ নিন।'
          : 'Inspect fields weekly after establishment and remove egg masses or early pest infestations. Consult your local DAE officer before taking any crop protection action.',
      ],
    }),
    [isBn, districtBn, district, results.selectedSeasonObj.nameBn, results.selectedSeasonObj.nameEn, currentVariety.nameBn, currentVariety.nameEn]
  );

  const activeAdvice: YieldAdvice = aiAdvice && !isAdviceFallback ? aiAdvice : defaultAdvice;

  const fmtNum = (v: string | number) => (isBn ? toBnDigits(v) : String(v));

  const handleDownloadReport = () => {
    const content = [
      `Krishi Guide - ${isBn ? 'উৎপাদন বৃদ্ধি বিশ্লেষণ রিপোর্ট' : 'Yield Maximization Report'}`,
      `==================================================`,
      `${isBn ? 'এলাকা' : 'District'}: ${isBn ? districtBn : district}`,
      `${isBn ? 'ফসল' : 'Crop'}: ${isBn ? currentCrop.nameBn : currentCrop.nameEn}`,
      `${isBn ? 'জাত' : 'Variety'}: ${isBn ? currentVariety.nameBn : currentVariety.nameEn}`,
      `${isBn ? 'মৌসুম' : 'Season'}: ${isBn ? results.selectedSeasonObj.nameBn : results.selectedSeasonObj.nameEn}`,
      `${isBn ? 'জমির পরিমাণ' : 'Land Size'}: ${landArea} ${isBn ? results.unitLabelBn : results.unitLabelEn}`,
      `${isBn ? 'স্কোর' : 'Score'}: ${results.score}/100`,
      `${isBn ? 'বর্তমান সম্ভাব্য ফলন' : 'Current Est. Yield'}: ${results.currentYieldPerUnit} ${isBn ? results.yieldUnitBn : results.yieldUnitEn}`,
      `${isBn ? 'সর্বোচ্চ সম্ভাব্য ফলন' : 'Max Potential Yield'}: ${results.maxYieldPerUnit} ${isBn ? results.yieldUnitBn : results.yieldUnitEn}`,
      `${isBn ? 'সম্ভাব্য অতিরিক্ত লাভ' : 'Potential Added Profit'}: BDT ${results.addedProfitBdt.toLocaleString()}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `krishi-guide-yield-report-${cropId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const stepsMeta = [
    { num: 1, labelBn: 'ফসলের তথ্য', labelEn: 'Crop Info' },
    { num: 2, labelBn: 'জমির তথ্য', labelEn: 'Land Info' },
    { num: 3, labelBn: 'ইনপুট তথ্য', labelEn: 'Input Info' },
    { num: 4, labelBn: 'বিশ্লেষণ', labelEn: 'Analysis' },
    { num: 5, labelBn: 'ফলাফল', labelEn: 'Results' },
  ];

  // Semi-circle gauge dot coordinates (radius 64 centered at 90, 82)
  const gaugeAngleDeg = 180 - (results.score / 100) * 180;
  const gaugeRad = (gaugeAngleDeg * Math.PI) / 180;
  const needleX = 90 + 62 * Math.cos(gaugeRad);
  const needleY = 82 - 62 * Math.sin(gaugeRad);

  return (
    <div className="glass-panel rounded-3xl p-4 sm:p-6 pb-12 space-y-5">
      {/* Top Bar: Back Button + Centered Title */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={step > 1 && step !== 4 ? () => setStep(step === 5 ? 3 : step - 1) : onBack}
          className="w-10 h-10 rounded-full bg-slate-100/80 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 active:scale-95 flex items-center justify-center text-slate-800 dark:text-white transition-all cursor-pointer shadow-xs"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
          {isBn ? 'উৎপাদন বৃদ্ধি' : 'Yield Growth'}
        </h1>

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

      {/* ================= STEP 1: ফসলের তথ্য ================= */}
      {step === 1 && (
        <div className="space-y-4">
          {/* Card 1: Crop & Variety Selection */}
          <div id="tour-yield-crop-card" className="bg-emerald-50/75 dark:bg-emerald-500/10 backdrop-blur-sm border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 sm:p-5 space-y-3.5">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {isBn ? 'ফসল নির্বাচন করুন' : 'Select Crop'}
            </h2>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? 'ফসল নির্বাচন করুন' : 'Choose Crop'}
              </span>
              <span className="bg-emerald-100/85 dark:bg-emerald-500/20 text-[#0B5334] dark:text-emerald-200 border border-emerald-300 dark:border-emerald-400/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full font-mono-tabular">
                {isBn ? `${toBnDigits(CROP_CONFIGS.length)}টি ফসল` : `${CROP_CONFIGS.length} Crops`}
              </span>
            </div>

            <select
              value={cropId}
              onChange={(e) => handleCropChange(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {CROP_CONFIGS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {isBn ? c.nameBn : c.nameEn}
                </option>
              ))}
            </select>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? 'অনুমোদিত ও উচ্চফলনশীল জাত' : 'Approved High-Yield Variety'}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium font-mono-tabular">
                {isBn
                  ? `${toBnDigits(currentCrop.varieties.length)}টি জাত পাওয়া গেছে`
                  : `${currentCrop.varieties.length} varieties found`}
              </span>
            </div>

            <select
              value={currentVariety.id}
              onChange={(e) => setVarietyId(e.target.value)}
              className="w-full glass-input border-2 border-[#0D7A4F] dark:border-emerald-500/70 rounded-xl px-3.5 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {currentCrop.varieties.map((v) => (
                <option key={v.id} value={v.id}>
                  {isBn ? `${v.nameBn} [${v.seasonTagBn}]` : v.nameEn}
                </option>
              ))}
            </select>

            <div className="bg-white/80 dark:bg-white/[0.06] backdrop-blur-sm border border-emerald-200 dark:border-white/15 rounded-xl p-3 flex items-start gap-2 text-xs text-[#0B5334] dark:text-emerald-200 leading-relaxed">
              <Sprout className="w-4 h-4 text-[#10B981] dark:text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>
                {isBn
                  ? `নির্বাচিত জাত: ${currentVariety.nameBn} (${currentCrop.nameBn}) - রোগ সহনশীলতা ও স্থানীয় মাটির মান অনুযায়ী ফলন বিশ্লেষণ হবে।`
                  : `Selected: ${currentVariety.nameEn} (${currentCrop.nameEn}) - Yield will be analyzed for disease tolerance and local soil quality.`}
              </span>
            </div>
          </div>

          {/* Card 2: Season Selector */}
          <div id="tour-yield-season-card" className="bg-emerald-50/75 dark:bg-emerald-500/10 backdrop-blur-sm border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white text-center">
              {isBn ? 'আপনি যে মৌসুমে চাষ করছেন' : 'Select Cultivation Season'}
            </h3>

            <div className="grid grid-cols-3 gap-2.5">
              {currentCrop.seasons.map((s) => {
                const selected = seasonId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSeasonId(s.id)}
                    className={`rounded-2xl p-2.5 text-center transition-all cursor-pointer flex flex-col items-center ${
                      selected
                        ? 'bg-white/95 dark:bg-emerald-500/20 border-2 border-[#10B981] dark:border-emerald-400 shadow-md'
                        : 'bg-white/75 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
                    }`}
                  >
                    <img
                      src={s.image}
                      alt={s.nameEn}
                      className="w-14 h-14 rounded-xl object-cover mb-2 border border-white/80 dark:border-white/20 shadow-xs"
                    />
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      {isBn ? s.nameBn : s.nameEn}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-tight">
                      ( {isBn ? s.periodBn : s.periodEn} )
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Next Button */}
          <button
            type="button"
            onClick={() => setStep(2)}
            className="w-full py-3.5 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 text-base cursor-pointer"
          >
            <span>{isBn ? 'পরবর্তী' : 'Next'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================= STEP 2: জমির তথ্য ================= */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {isBn ? 'জমির তথ্য দিন' : 'Provide Land Information'}
            </h2>

            <div className="bg-emerald-50/75 dark:bg-emerald-500/10 backdrop-blur-sm border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 flex items-center">
              <div className="flex-1 pr-3">
                <label className="block text-xs text-slate-500 dark:text-slate-400 font-semibold mb-1">
                  {isBn ? 'জমির পরিমাণ' : 'Land Area'}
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
                  <option value="acre">{isBn ? 'একর' : 'Acre'}</option>
                  <option value="bigha">{isBn ? 'বিঘা (৩৩ শতক)' : 'Bigha'}</option>
                  <option value="decimal">{isBn ? 'শতাংশ' : 'Decimal'}</option>
                  <option value="hectare">{isBn ? 'হেক্টর' : 'Hectare'}</option>
                </select>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 ml-1" />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-bold text-slate-900 dark:text-white">
              {isBn ? 'মাটির ধরন' : 'Soil Type'}
            </label>
            <select
              value={soilType}
              onChange={(e) => setSoilType(e.target.value)}
              className="w-full glass-input rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <option value="loam">{isBn ? 'দোআঁশ (আদর্শ মাটি)' : 'Loam (Ideal Soil)'}</option>
              <option value="clay_loam">{isBn ? 'এঁটেল দোআঁশ' : 'Clay Loam'}</option>
              <option value="sandy_loam">{isBn ? 'বেলে দোআঁশ' : 'Sandy Loam'}</option>
              <option value="silt_loam">{isBn ? 'পলি দোআঁশ' : 'Silt Loam'}</option>
              <option value="clay">{isBn ? 'এঁটেল মাটি' : 'Heavy Clay'}</option>
            </select>
          </div>

          {/* DAE Soil pH Report Card */}
          <div className="bg-emerald-50/75 dark:bg-emerald-500/10 backdrop-blur-sm border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {isBn ? 'কৃষি অধিদপ্তরের মাটির pH রিপোর্ট' : 'DAE Soil pH Report'}
              </h3>
              <span className="border border-emerald-300 dark:border-emerald-400/30 bg-white/85 dark:bg-emerald-500/20 text-[#0D7A4F] dark:text-emerald-300 text-[11px] font-bold px-2.5 py-0.5 rounded-md flex-shrink-0">
                {isBn ? 'ঐচ্ছিক' : 'Optional'}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isBn
                ? 'কৃষি অধিদপ্তর ১৫ দিন পর পর পরীক্ষা করে মাটির pH মান জানালে তা এখানে বসান। জানা না থাকলে খালি রাখুন।'
                : 'Enter the soil pH measured by the Department of Agricultural Extension if available. Leave unselected if unknown.'}
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setHasPhReport(false)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  !hasPhReport
                    ? 'glass-hero-emerald text-white shadow-xs'
                    : 'bg-white/80 dark:bg-white/[0.07] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
                }`}
              >
                {isBn ? 'এখনো রিপোর্ট নেই' : 'No Report Yet'}
              </button>
              <button
                type="button"
                onClick={() => setHasPhReport(true)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  hasPhReport
                    ? 'glass-hero-emerald text-white shadow-xs'
                    : 'bg-white/80 dark:bg-white/[0.07] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-white/[0.12]'
                }`}
              >
                {isBn ? 'pH মান আছে (বসান)' : 'Have pH Value'}
              </button>
            </div>

            {hasPhReport && (
              <div className="pt-2 flex items-center gap-3">
                <input
                  type="number"
                  step="0.1"
                  min="3.5"
                  max="9.5"
                  value={soilPh}
                  onChange={(e) => setSoilPh(e.target.value)}
                  className="w-28 glass-input rounded-xl px-3 py-2 text-sm font-black text-slate-900 dark:text-slate-100 font-mono-tabular"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                  {parseFloat(soilPh) < 5.5
                    ? isBn ? 'অম্লীয় মাটি (ডলোচুন প্রয়োজন)' : 'Acidic (Needs Lime)'
                    : parseFloat(soilPh) > 7.6
                    ? isBn ? 'ক্ষারীয় মাটি (জিপসাম ও জৈব সার)' : 'Alkaline (Add Gypsum)'
                    : isBn ? 'আদর্শ নিরপেক্ষ মাত্রা (৬.০ - ৭.২)' : 'Ideal Neutral Range'}
                </span>
              </div>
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

      {/* ================= STEP 3: ইনপুট তথ্য ================= */}
      {step === 3 && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              {isBn ? 'বপন বা রোপনের তারিখ' : 'Sowing / Transplanting Date'}
            </label>
            <input
              type="date"
              value={sowingDate}
              onChange={(e) => setSowingDate(e.target.value)}
              className="w-full glass-input rounded-2xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isBn ? `বীজের পরিমাণ (প্রতি ${results.unitLabelBn})` : `Seed Quantity (Per ${results.unitLabelEn})`}
              </label>
              <span className="bg-emerald-50/85 dark:bg-emerald-500/15 text-[#0B5334] dark:text-emerald-200 border border-emerald-200 dark:border-emerald-400/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full font-mono-tabular">
                {isBn ? `আদর্শ: ${toBnDigits(results.idealSeedRange)} কেজি` : `Ideal: ${results.idealSeedRange} kg`}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                type="number"
                step="0.5"
                min="0.1"
                value={seedQuantity}
                onChange={(e) => setSeedQuantity(e.target.value)}
                className="flex-1 glass-input rounded-2xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 font-mono-tabular"
              />
              <div className="glass-panel-subtle rounded-2xl px-5 py-3 text-sm font-bold text-slate-900 dark:text-white flex-shrink-0">
                {isBn ? 'কেজি' : 'Kg'}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              {isBn ? 'সেচের অবস্থা' : 'Irrigation Status'}
            </label>
            <select
              value={irrigationMode}
              onChange={(e) => setIrrigationMode(e.target.value)}
              className="w-full glass-input rounded-2xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <option value="regular">{isBn ? 'নিয়মিত সেচ হচ্ছে (অনুকূল)' : 'Regular Irrigation (Optimal)'}</option>
              <option value="awd">{isBn ? 'পরিমিত / AWD পদ্ধতি' : 'Controlled AWD Method'}</option>
              <option value="rainfed">{isBn ? 'বৃষ্টির পানি নির্ভর' : 'Rainfed Dependent'}</option>
              <option value="deficit">{isBn ? 'সেচের ঘাটতি রয়েছে' : 'Water Deficit / Drought Stress'}</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              {isBn ? 'বর্তমান অবস্থা' : 'Current Growth Stage'}
            </label>
            <select
              value={currentStage}
              onChange={(e) => setCurrentStage(e.target.value)}
              className="w-full glass-input rounded-2xl px-4 py-3 text-sm font-bold text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              <option value="transplanting">{isBn ? 'চারা রোপণ হচ্ছে' : 'Transplanting Seedlings'}</option>
              <option value="germination">{isBn ? 'বীজ বপন / অঙ্কুরোদগম' : 'Sowing / Germination'}</option>
              <option value="tillering">{isBn ? 'কুশি / প্রাথমিক বৃদ্ধি' : 'Vegetative / Tillering'}</option>
              <option value="flowering">{isBn ? 'কাইচ থোড় / ফুল আসা' : 'Panicle / Flowering'}</option>
              <option value="ripening">{isBn ? 'দানা পুষ্ট হওয়া / পরিপক্ক' : 'Grain Filling / Ripening'}</option>
            </select>
          </div>

          {/* Auto-linked District Pill */}
          <div className="glass-panel-subtle rounded-2xl px-3.5 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <MapPin className="w-4 h-4 text-[#0D7A4F] dark:text-emerald-400" />
              <span>
                {isBn ? `নির্বাচিত এলাকা: ${districtBn}` : `Selected Location: ${district}`}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              {isBn ? 'স্বয়ংক্রিয়ভাবে যুক্ত' : 'Auto-linked'}
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              {isBn ? 'অতিরিক্ত বিবরণ (ঐচ্ছিক)' : 'Additional Notes (Optional)'}
            </label>
            <textarea
              value={extraNotes}
              onChange={(e) => setExtraNotes(e.target.value)}
              placeholder={
                isBn
                  ? 'সার প্রয়োগ, বালাইনাশক বা কোনো নির্দিষ্ট সমস্যার বিবরণ...'
                  : 'Details on fertilizer, pesticide or specific field issues...'
              }
              className="w-full glass-input rounded-2xl p-3.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 min-h-[84px] resize-none"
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
              onClick={handleRunAnalysis}
              className="py-3.5 glass-hero-emerald hover:brightness-110 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer"
            >
              <TrendingUp className="w-4 h-4" />
              <span>{isBn ? 'AI বিশ্লেষণ' : 'AI Analysis'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 4: বিশ্লেষণ ================= */}
      {step === 4 && (
        <div className="py-10 px-2 flex flex-col items-center text-center space-y-8">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            {isBn ? 'AI বিশ্লেষণ চলছে' : 'AI Analysis in Progress'}
          </h2>

          {/* Dotted Circular Green Spinner */}
          <div className="relative w-24 h-24 animate-spin" style={{ animationDuration: '2.2s' }}>
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              const radius = 38;
              const cx = 48 + radius * Math.cos(angle);
              const cy = 48 + radius * Math.sin(angle);
              const size = 5 + ((i % 4) * 1.6);
              return (
                <span
                  key={i}
                  style={{
                    left: `${cx}px`,
                    top: `${cy}px`,
                    width: `${size}px`,
                    height: `${size}px`,
                    transform: 'translate(-50%, -50%)',
                    opacity: 0.35 + (i / 12) * 0.65,
                  }}
                  className="absolute rounded-full bg-[#10B981]"
                />
              );
            })}
          </div>

          <div className="w-full max-w-sm space-y-3">
            <div className="glass-panel-subtle rounded-2xl px-4 py-3.5 flex items-center gap-3.5 text-left">
              <span className="w-5 h-5 rounded-full border-2 border-purple-500 border-t-transparent animate-spin flex-shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                {isBn
                  ? 'সঠিক একক অনুযায়ী ফলন ও লাভ-ক্ষতি হিসাব হচ্ছে...'
                  : 'Computing unit-adjusted yield & profit potential...'}
              </span>
            </div>

            <div className="glass-panel-subtle rounded-2xl px-4 py-3.5 flex items-center gap-3.5 text-left">
              <span className="w-5 h-5 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin flex-shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                {isBn
                  ? 'কৃষি গবেষণা ইনস্টিটিউটের বৈজ্ঞানিক স্ট্যান্ডার্ড পর্যালোচনা'
                  : 'Reviewing BARI / BRRI scientific agronomy standards'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 5: ফলাফল ================= */}
      {step === 5 && (
        <div className="space-y-4">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                {isBn ? 'ফলাফল' : 'Results'}
              </h2>
              {isAdviceFallback && (
                <span className="bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-400/35 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                  {isBn ? 'সাধারণ পরামর্শ (AI নয়)' : 'General Advice (Not AI)'}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => setStep(1)}
              className="bg-emerald-50/85 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-400/30 text-[#0B5334] dark:text-emerald-200 text-xs font-bold px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isBn ? 'পুনরায় পরীক্ষা' : 'Recalculate'}</span>
            </button>
          </div>

          {/* Score + Credit Score Arc Gauge Card */}
          <div className="bg-emerald-50/75 dark:bg-emerald-500/10 backdrop-blur-sm border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-4 grid grid-cols-12 gap-3 items-center">
            <div className="col-span-5 space-y-1">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                {isBn ? 'স্কোর' : 'Score'}
              </span>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-none font-mono-tabular">
                {fmtNum(results.score)}/{fmtNum(100)}
              </div>
              <div className="text-xs font-black text-[#0D7A4F] dark:text-emerald-300 pt-1">
                {results.score >= 80
                  ? isBn ? 'খুব ভালো' : 'Very Good'
                  : results.score >= 60
                  ? isBn ? 'ভালো' : 'Good'
                  : isBn ? 'উন্নতি প্রয়োজন' : 'Needs Care'}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                {isBn
                  ? 'ইনপুট সামঞ্জস্যতা ও মাটির পুষ্টি উপাদানের ভিত্তিতে নির্ধারিত মানদণ্ড।'
                  : 'Benchmark calculated from input balance & soil fertility.'}
              </p>
            </div>

            <div className="col-span-7 bg-white/80 dark:bg-white/[0.06] backdrop-blur-sm rounded-2xl p-3 border border-slate-200 dark:border-white/15 shadow-xs text-center">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold block">
                {isBn ? 'ক্রেডিট স্কোর' : 'Agri Score'}
              </span>
              <div className="text-2xl font-black text-slate-900 dark:text-white leading-tight mb-1 font-mono-tabular">
                {fmtNum(results.score)}
              </div>

              {/* Semi-Circle 3-Segment SVG Gauge */}
              <svg viewBox="0 0 180 98" className="w-full max-w-[175px] mx-auto overflow-visible">
                {/* Segment 1: Red (0-35 -> 180° to 117°) */}
                <path
                  d="M 26 82 A 64 64 0 0 1 61 25"
                  fill="none"
                  stroke="#FCA5A5"
                  strokeWidth="15"
                  strokeLinecap="round"
                />
                {/* Segment 2: Yellow (36-70 -> 113° to 54°) */}
                <path
                  d="M 65 23 A 64 64 0 0 1 127 30"
                  fill="none"
                  stroke="#FDE047"
                  strokeWidth="15"
                  strokeLinecap="round"
                />
                {/* Segment 3: Green (71-100 -> 50° to 0°) */}
                <path
                  d="M 131 33 A 64 64 0 0 1 154 82"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="15"
                  strokeLinecap="round"
                />

                {/* Pointer Needle */}
                <line
                  x1="90"
                  y1="82"
                  x2={90 + (needleX - 90) * 0.42}
                  y2={82 + (needleY - 82) * 0.42}
                  stroke="#10B981"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <circle cx="90" cy="82" r="6" fill="#065F46" />
              </svg>

              <div className="inline-block bg-emerald-50/85 dark:bg-emerald-500/15 text-[#0B5334] dark:text-emerald-200 border border-emerald-200 dark:border-emerald-400/30 text-xs font-bold px-4 py-0.5 rounded-full">
                {results.score >= 71
                  ? isBn ? 'ভাল' : 'Good'
                  : results.score >= 36
                  ? isBn ? 'মাঝারি' : 'Moderate'
                  : isBn ? 'খারাপ' : 'Low'}
              </div>

              <div className="flex items-center justify-center gap-2 text-[9px] text-slate-500 dark:text-slate-400 font-semibold mt-2 flex-wrap">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                  {isBn ? '০-৩৫ খারাপ' : '0-35 Poor'}
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  {isBn ? '৩৬-৭০ মাঝারি' : '36-70 Fair'}
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {isBn ? '৭১-১০০ ভালো' : '71-100 Good'}
                </span>
              </div>
            </div>
          </div>

          {/* Current vs Max Potential Yield 2-Col Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-emerald-50/75 dark:bg-emerald-500/10 backdrop-blur-sm border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-3.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {isBn ? 'বর্তমান সম্ভাব্য ফলন' : 'Current Est. Yield'}
              </span>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-mono-tabular">
                  {fmtNum(results.currentYieldPerUnit)}
                </span>
                <span className="text-xs font-bold text-[#C2410C] dark:text-amber-300">
                  {isBn ? results.yieldUnitBn : results.yieldUnitEn}
                </span>
              </div>
            </div>

            <div className="bg-emerald-50/75 dark:bg-emerald-500/10 backdrop-blur-sm border border-emerald-200/80 dark:border-emerald-400/25 rounded-2xl p-3.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                {isBn ? 'সর্বোচ্চ সম্ভাব্য ফলন' : 'Max Potential Yield'}
              </span>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white font-mono-tabular">
                  {fmtNum(results.maxYieldPerUnit)}
                </span>
                <span className="text-xs font-bold text-[#0D7A4F] dark:text-emerald-300">
                  {isBn ? results.yieldUnitBn : results.yieldUnitEn}
                </span>
              </div>
            </div>
          </div>

          {/* Potential Added Profit Banner */}
          <div className="bg-emerald-50/80 dark:bg-emerald-500/15 backdrop-blur-sm border border-emerald-300 dark:border-emerald-400/30 rounded-2xl p-4 flex items-center justify-between gap-2 shadow-xs">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {isBn ? 'সম্ভাব্য অতিরিক্ত লাভ' : 'Potential Added Profit'}
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                {isBn ? 'পরামর্শ অনুযায়ী ফলন বৃদ্ধি করলে' : 'If recommended yield protocol is followed'}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <div className="text-xl sm:text-2xl font-black text-[#0B5334] dark:text-emerald-300 font-mono-tabular">
                ৳ {fmtNum(results.addedProfitBdt.toLocaleString('en-IN'))}
              </div>
              <span className="text-[11px] text-slate-600 dark:text-slate-300 block">
                {isBn ? 'BDT আনুমানিক' : 'BDT Estimated'}
              </span>
            </div>
          </div>

          {/* Daily Tasks Card */}
          <div className="glass-panel-subtle rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              {isBn ? 'আজকের কাজ (Daily Tasks)' : "Today's Tasks (Daily Tasks)"}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {activeAdvice.tasks.map((task, idx) => (
                <div
                  key={idx}
                  className="bg-emerald-50/75 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-400/25 rounded-xl p-2.5 flex items-start gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#10B981] dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>{task}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Alerts Card */}
          <div className="bg-amber-50/80 dark:bg-amber-500/12 backdrop-blur-sm border border-amber-200 dark:border-amber-400/30 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-sm font-black text-amber-950 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <span>{isBn ? 'জরুরি সতর্কতা (Alerts)' : 'Urgent Alerts'}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-amber-950 dark:text-amber-100 font-medium pl-1">
              {activeAdvice.alerts.map((alertItem, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span>•</span>
                  <span>{alertItem}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* AI Actionable Recommendations Card */}
          <div className="glass-panel-subtle rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-sm font-black text-slate-900 dark:text-white flex-wrap">
                <Sprout className="w-4 h-4 text-[#10B981] dark:text-emerald-400" />
                <span>
                  {isAdviceFallback
                    ? isBn
                      ? 'সাধারণ পরামর্শ (AI নয়)'
                      : 'General Advice (Not AI)'
                    : isBn
                    ? 'AI কৃষি পরামর্শ (Actionable Recommendations)'
                    : 'AI Actionable Recommendations'}
                </span>
              </div>
              {onOpenChatWithTopic && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenChatWithTopic(
                      isBn
                        ? `${currentVariety.nameBn} (${currentCrop.nameBn}) চাষে সর্বোচ্চ ফলন পেতে আমার করণীয় কী?`
                        : `What steps should I follow to achieve maximum yield for ${currentVariety.nameEn} (${currentCrop.nameEn})?`
                    )
                  }
                  className="text-[11px] font-bold text-[#0D7A4F] dark:text-emerald-300 hover:underline cursor-pointer flex-shrink-0"
                >
                  {isBn ? 'আরও জানুন' : 'Ask AI'}
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="bg-slate-50/75 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-sky-100/85 dark:bg-sky-500/20 text-sky-900 dark:text-sky-200 text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                    {isBn ? 'সার ব্যবস্থাপনা' : 'Fertilizer Mgmt'}
                  </span>
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    {isBn ? 'সুষম সার প্রয়োগ' : 'Balanced Fertilization'}
                  </span>
                </div>
                <div className="space-y-1">
                  {activeAdvice.fertilizer.map((tip, idx) => (
                    <p key={idx} className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeAdvice.fertilizer.length > 1 ? `• ${tip}` : tip}
                    </p>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50/75 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-emerald-100/85 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                    {isBn ? 'চারা রোপণ' : 'Planting Spacing'}
                  </span>
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    {isBn ? 'রোপণ ঘনত্ব' : 'Planting Density'}
                  </span>
                </div>
                <div className="space-y-1">
                  {activeAdvice.spacing.map((tip, idx) => (
                    <p key={idx} className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeAdvice.spacing.length > 1 ? `• ${tip}` : tip}
                    </p>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50/75 dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 rounded-xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-teal-100/85 dark:bg-teal-500/20 text-teal-900 dark:text-teal-200 text-[11px] font-bold px-2.5 py-0.5 rounded-md">
                    {isBn ? 'পোকামাকড় দমন' : 'Pest Control'}
                  </span>
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    {isBn ? 'মাজরা ও ক্ষতিকর পোকা দমন' : 'Proactive Pest Control'}
                  </span>
                </div>
                <div className="space-y-1">
                  {activeAdvice.pest.map((tip, idx) => (
                    <p key={idx} className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeAdvice.pest.length > 1 ? `• ${tip}` : tip}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom 2 Action Buttons */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadReport}
              className="py-3.5 bg-slate-100/80 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white font-bold rounded-2xl transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer shadow-xs"
            >
              <Download className="w-4 h-4" />
              <span>{isBn ? 'রিপোর্ট ডাউনলোড' : 'Download Report'}</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="py-3.5 glass-hero-emerald hover:brightness-110 text-white font-bold rounded-2xl shadow-md transition-all flex items-center justify-center gap-1.5 text-sm cursor-pointer"
            >
              <span>{isBn ? 'হোমে ফিরে যান' : 'Back to Home'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
