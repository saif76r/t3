/**
 * Copyright 2026 Scarlet (NASA Space Apps Challenge)
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { PlantingCropType } from './plantingWindowData';

export type BarcCropId = 'aman' | 'boro' | 'wheat' | 'potato' | 'maize' | 'mustard';

export interface BarcCropOption {
  id: BarcCropId;
  nameEn: string;
  nameBn: string;
}

export const BARC_CROPS: BarcCropOption[] = [
  { id: 'aman', nameEn: 'T. Aman Rice (HYV)', nameBn: 'রোপা আমন (উফশী)' },
  { id: 'boro', nameEn: 'Boro Rice (HYV)', nameBn: 'বোরো ধান (উফশী)' },
  { id: 'wheat', nameEn: 'Wheat (BARI Gom)', nameBn: 'গম' },
  { id: 'potato', nameEn: 'Potato (HYV)', nameBn: 'আলু' },
  { id: 'maize', nameEn: 'Hybrid Maize', nameBn: 'ভুট্টা (হাইব্রিড)' },
  { id: 'mustard', nameEn: 'Mustard (BARI-14/17)', nameBn: 'সরিষা' },
];

export interface BarcSoilFertilityAdjustment {
  aezCode: string;
  nFactor: number; // >1 means soil is Low N -> needs higher dose
  pFactor: number;
  kFactor: number;
  sFactor: number;
  znFactor: number;
  bFactor: number;
  organicMatterEn: string;
  organicMatterBn: string;
  sulfurEn: string;
  sulfurBn: string;
  zincEn: string;
  zincBn: string;
  amendmentEn: string;
  amendmentBn: string;
}

// BARC Fertilizer Recommendation Guide (FRG) AEZ fertility factors
const AEZ_FERTILITY_MAP: Record<string, BarcSoilFertilityAdjustment> = {
  'AEZ-1': {
    aezCode: 'AEZ-1',
    nFactor: 1.05,
    pFactor: 0.9,
    kFactor: 0.95,
    sFactor: 1.1,
    znFactor: 1.15,
    bFactor: 1.3,
    organicMatterEn: 'Low–Medium (1.2–1.7%)',
    organicMatterBn: 'কম–মাঝারি (১.২–১.৭%)',
    sulfurEn: 'Low',
    sulfurBn: 'কম',
    zincEn: 'Low',
    zincBn: 'কম',
    amendmentEn: 'Apply Dolomite lime (130 kg/bigha) for acidic soils + Boron for potato/wheat.',
    amendmentBn: 'অম্লীয় মাটিতে বিঘাপ্রতি ১৩০ কেজি ডলোচুন ও আলু-গমে বোরন সার প্রয়োগ করুন।',
  },
  'AEZ-3': {
    aezCode: 'AEZ-3',
    nFactor: 1.0,
    pFactor: 1.0,
    kFactor: 0.95,
    sFactor: 1.05,
    znFactor: 1.1,
    bFactor: 1.15,
    organicMatterEn: 'Low–Medium (1.3–1.8%)',
    organicMatterBn: 'কম–মাঝারি (১.৩–১.৮%)',
    sulfurEn: 'Low–Medium',
    sulfurBn: 'কম–মাঝারি',
    zincEn: 'Low–Medium',
    zincBn: 'কম–মাঝারি',
    amendmentEn: 'Add 650 kg/bigha well-decomposed cowdung or vermicompost before final plowing.',
    amendmentBn: 'শেষ চাষে বিঘাপ্রতি ৬৫০ কেজি পচা গোবর বা কেঁচো সার ব্যবহার করুন।',
  },
  'AEZ-4': {
    aezCode: 'AEZ-4',
    nFactor: 1.0,
    pFactor: 0.9,
    kFactor: 0.9,
    sFactor: 1.0,
    znFactor: 1.05,
    bFactor: 1.05,
    organicMatterEn: 'Medium (1.6–2.1%)',
    organicMatterBn: 'মাঝারি (১.৬–২.১%)',
    sulfurEn: 'Medium',
    sulfurBn: 'মাঝারি',
    zincEn: 'Medium',
    zincBn: 'মাঝারি',
    amendmentEn: 'Maintain balanced NPK with 1.2 kg/bigha Zinc Sulfate for rice-potato sequence.',
    amendmentBn: 'ধান-আলু শস্যবিন্যাসে বিঘাপ্রতি ১.২ কেজি জিংক সালফেটসহ সুষম সার দিন।',
  },
  'AEZ-8': {
    aezCode: 'AEZ-8',
    nFactor: 1.05,
    pFactor: 1.0,
    kFactor: 1.0,
    sFactor: 1.05,
    znFactor: 1.1,
    bFactor: 1.1,
    organicMatterEn: 'Low–Medium (1.2–1.7%)',
    organicMatterBn: 'কম–মাঝারি (১.২–১.৭%)',
    sulfurEn: 'Low',
    sulfurBn: 'কম',
    zincEn: 'Low–Medium',
    zincBn: 'কম–মাঝারি',
    amendmentEn: 'Split Urea in 3 equal doses; include Gypsum (S) on sandy-loam levee soils.',
    amendmentBn: 'বেলে-দোআঁশ উঁচু জমিতে জিপসাম ও ৩ কিস্তিতে ইউরিয়া সার প্রয়োগ করুন।',
  },
  'AEZ-9': {
    aezCode: 'AEZ-9',
    nFactor: 1.0,
    pFactor: 0.9,
    kFactor: 1.0,
    sFactor: 1.05,
    znFactor: 1.1,
    bFactor: 1.0,
    organicMatterEn: 'Medium (1.5–2.0%)',
    organicMatterBn: 'মাঝারি (১.৫–২.০%)',
    sulfurEn: 'Low–Medium',
    sulfurBn: 'কম–মাঝারি',
    zincEn: 'Low',
    zincBn: 'কম',
    amendmentEn: 'Apply Zinc Sulfate separately from TSP (minimum 7-day gap or basal mix).',
    amendmentBn: 'টিএসপি ও দস্তা (জিংক) একসাথে না মিশিয়ে আলাদাভাবে শেষ চাষে প্রয়োগ করুন।',
  },
  'AEZ-11': {
    aezCode: 'AEZ-11',
    nFactor: 1.05,
    pFactor: 1.0,
    kFactor: 0.9,
    sFactor: 1.05,
    znFactor: 1.15,
    bFactor: 1.15,
    organicMatterEn: 'Low (1.1–1.5%)',
    organicMatterBn: 'কম (১.১–১.৫%)',
    sulfurEn: 'Low',
    sulfurBn: 'কম',
    zincEn: 'Low (Calcareous Fixation)',
    zincBn: 'কম (চুনযুক্ত মাটিতে আবদ্ধ)',
    amendmentEn: 'Calcareous high-pH soil fixes Zinc & Phosphorus; apply chelated/hepta Zinc.',
    amendmentBn: 'চুনযুক্ত ক্ষারীয় মাটিতে দস্তা ও ফসফরাস কমে যায়, তাই জিপসাম ও জিংক নিশ্চিত করুন।',
  },
  'AEZ-12': {
    aezCode: 'AEZ-12',
    nFactor: 1.0,
    pFactor: 1.0,
    kFactor: 0.9,
    sFactor: 1.0,
    znFactor: 1.1,
    bFactor: 1.05,
    organicMatterEn: 'Medium (1.7–2.3%)',
    organicMatterBn: 'মাঝারি (১.৭–২.৩%)',
    sulfurEn: 'Medium',
    sulfurBn: 'মাঝারি',
    zincEn: 'Low–Medium',
    zincBn: 'কম–মাঝারি',
    amendmentEn: 'Floodplain silt supplies Potassium; prioritize split Nitrogen and Zinc.',
    amendmentBn: 'পলি মাটিতে পটাশ ভালো থাকে; ইউরিয়ার ৩ কিস্তি ও জিংক প্রয়োগে অগ্রাধিকার দিন।',
  },
  'AEZ-13': {
    aezCode: 'AEZ-13',
    nFactor: 1.05,
    pFactor: 1.0,
    kFactor: 0.95,
    sFactor: 1.1,
    znFactor: 1.1,
    bFactor: 1.0,
    organicMatterEn: 'Medium (1.8–2.4%)',
    organicMatterBn: 'মাঝারি (১.৮–২.৪%)',
    sulfurEn: 'Medium–High',
    sulfurBn: 'মাঝারি–উচ্চ',
    zincEn: 'Low–Medium',
    zincBn: 'কম–মাঝারি',
    amendmentEn: 'For saline soils, add Gypsum + extra 20% MoP (Potash) to reduce Na+ toxicity.',
    amendmentBn: 'লবণাক্ততা সহনশীলতা বাড়াতে জিপসাম ও ২০% অতিরিক্ত এমওপি (পটাশ) ব্যবহার করুন।',
  },
  'AEZ-18': {
    aezCode: 'AEZ-18',
    nFactor: 1.0,
    pFactor: 1.0,
    kFactor: 0.9,
    sFactor: 1.0,
    znFactor: 1.05,
    bFactor: 1.0,
    organicMatterEn: 'Medium (1.6–2.2%)',
    organicMatterBn: 'মাঝারি (১.৬–২.২%)',
    sulfurEn: 'Medium',
    sulfurBn: 'মাঝারি',
    zincEn: 'Medium',
    zincBn: 'মাঝারি',
    amendmentEn: 'Deep-place Urea (USG) or 3-split prilled Urea to avoid tidal washout.',
    amendmentBn: 'জোয়ার-ভাটার জমিতে সার ধুয়ে যাওয়া রোধে গুঁটি ইউরিয়া বা ৩ কিস্তি অনুসরণ করুন।',
  },
  'AEZ-19': {
    aezCode: 'AEZ-19',
    nFactor: 1.0,
    pFactor: 1.0,
    kFactor: 0.95,
    sFactor: 1.05,
    znFactor: 1.1,
    bFactor: 1.05,
    organicMatterEn: 'Medium (1.7–2.2%)',
    organicMatterBn: 'মাঝারি (১.৭–২.২%)',
    sulfurEn: 'Low–Medium',
    sulfurBn: 'কম–মাঝারি',
    zincEn: 'Low–Medium',
    zincBn: 'কম–মাঝারি',
    amendmentEn: 'Incorporate rice straw/dhaincha green manure to sustain topsoil Nitrogen.',
    amendmentBn: 'মাটির নাইট্রোজেন ও জৈব পদার্থ ধরে রাখতে ধৈঞ্চা বা খড় মাটিতে মিশিয়ে দিন।',
  },
  'AEZ-20': {
    aezCode: 'AEZ-20',
    nFactor: 0.9,
    pFactor: 1.05,
    kFactor: 1.05,
    sFactor: 1.0,
    znFactor: 1.1,
    bFactor: 1.05,
    organicMatterEn: 'High (2.5–3.8%)',
    organicMatterBn: 'উচ্চ (২.৫–৩.৮%)',
    sulfurEn: 'Medium',
    sulfurBn: 'মাঝারি',
    zincEn: 'Low–Medium',
    zincBn: 'কম–মাঝারি',
    amendmentEn: 'Acidic basin soil (pH ~5.1): apply agricultural lime (130 kg/bigha) for Rabi crops.',
    amendmentBn: 'তীব্র অম্লীয় মাটি (pH ~৫.১): রবি মৌসুমের আগে বিঘাপ্রতি ১৩০ কেজি ডলোচুন দিন।',
  },
  'AEZ-23': {
    aezCode: 'AEZ-23',
    nFactor: 1.0,
    pFactor: 0.95,
    kFactor: 1.0,
    sFactor: 1.0,
    znFactor: 1.05,
    bFactor: 1.05,
    organicMatterEn: 'Low–Medium (1.3–1.8%)',
    organicMatterBn: 'কম–মাঝারি (১.৩–১.৮%)',
    sulfurEn: 'Medium',
    sulfurBn: 'মাঝারি',
    zincEn: 'Medium',
    zincBn: 'মাঝারি',
    amendmentEn: 'Combine organic compost (700 kg/bigha) with split Potash against coastal leaching.',
    amendmentBn: 'বর্ষায় সার চুইয়ে পড়া কমাতে জৈব সার (৭০০ কেজি/বিঘা) ও কিস্তিতে পটাশ দিন।',
  },
  'AEZ-25': {
    aezCode: 'AEZ-25',
    nFactor: 1.12,
    pFactor: 1.12,
    kFactor: 0.95,
    sFactor: 1.15,
    znFactor: 1.2,
    bFactor: 1.15,
    organicMatterEn: 'Very Low (0.8–1.2%)',
    organicMatterBn: 'অত্যন্ত কম (০.৮–১.২%)',
    sulfurEn: 'Low',
    sulfurBn: 'কম',
    zincEn: 'Very Low',
    zincBn: 'অত্যন্ত কম',
    amendmentEn: 'Barind compact clay has low organic matter & Zinc; add compost + 1.5 kg/bigha Zinc.',
    amendmentBn: 'বরেন্দ্র শক্ত মাটিতে জৈব পদার্থ ও দস্তা কম; বিঘায় ৮০০ কেজি গোবর ও ১.৫ কেজি জিংক দিন।',
  },
  'AEZ-28': {
    aezCode: 'AEZ-28',
    nFactor: 1.1,
    pFactor: 1.05,
    kFactor: 1.05,
    sFactor: 1.1,
    znFactor: 1.15,
    bFactor: 1.15,
    organicMatterEn: 'Low (1.0–1.4%)',
    organicMatterBn: 'কম (১.০–১.৪%)',
    sulfurEn: 'Low',
    sulfurBn: 'কম',
    zincEn: 'Low',
    zincBn: 'কম',
    amendmentEn: 'Red terrace acidic soil: apply Dolomite lime (100 kg/bigha) + compost for Rabi crops.',
    amendmentBn: 'মধুপুর লালচে অম্লীয় মাটিতে ডলোচুন (১০০ কেজি/বিঘা) ও জৈব সার প্রয়োগ করুন।',
  },
  'AEZ-29': {
    aezCode: 'AEZ-29',
    nFactor: 0.95,
    pFactor: 1.15,
    kFactor: 1.05,
    sFactor: 1.1,
    znFactor: 1.1,
    bFactor: 1.1,
    organicMatterEn: 'Medium–High (2.0–3.0%)',
    organicMatterBn: 'মাঝারি–উচ্চ (২.০–৩.০%)',
    sulfurEn: 'Low',
    sulfurBn: 'কম',
    zincEn: 'Medium',
    zincBn: 'মাঝারি',
    amendmentEn: 'Steep acidic hill soil: apply Dolomite lime & Phosphorus in contour furrows.',
    amendmentBn: 'পাহাড়ি অম্লীয় মাটিতে কন্টুর পদ্ধতিতে ফসফরাস (টিএসপি) ও ডলোচুন প্রয়োগ করুন।',
  },
};

// Base BARC FRG recommended fertilizer rates (kg/hectare) for medium fertility soil
// 1 Bigha = 33 decimals = 0.1335 hectare (approx. ha * 0.1335)
const BARC_BASE_KG_PER_HA: Record<
  BarcCropId,
  { urea: number; tsp: number; mop: number; gypsum: number; zinc: number; boron: number; noteEn: string; noteBn: string }
> = {
  aman: {
    urea: 195, // ~26 kg/bigha
    tsp: 65,   // ~9 kg/bigha
    mop: 105,  // ~14 kg/bigha
    gypsum: 60,// ~8 kg/bigha
    zinc: 7.5, // ~1 kg/bigha
    boron: 0,
    noteEn: 'Basal: Full TSP, Gypsum, Zinc & 2/3 MoP at final plowing. Top-dress Urea at 15, 30 & 45 DAT (+ 1/3 MoP at 30 DAT).',
    noteBn: 'শেষ চাষে সম্পূর্ণ টিএসপি, জিপসাম, জিংক ও ২/৩ ভাগ এমওপি দিন। ইউরিয়া ৩ কিস্তিতে (রোপণের ১৫, ৩০ ও ৪৫ দিনে) উপরিপ্রয়োগ করুন।',
  },
  boro: {
    urea: 300, // ~40 kg/bigha
    tsp: 105,  // ~14 kg/bigha
    mop: 135,  // ~18 kg/bigha
    gypsum: 90,// ~12 kg/bigha
    zinc: 10,  // ~1.3 kg/bigha
    boron: 0,
    noteEn: 'Basal: Full TSP, Gypsum, Zinc & 2/3 MoP. Urea in 3 splits: 15-20 DAT, 30-35 DAT & 50-55 DAT (panicle initiation).',
    noteBn: 'শেষ চাষে সম্পূর্ণ টিএসপি, জিপসাম, জিংক ও ২/৩ ভাগ এমওপি দিন। ইউরিয়া ৩ কিস্তিতে (রোপণের ১৫-২০, ৩০-৩৫ ও ৫০-৫৫ দিনে) দিন।',
  },
  wheat: {
    urea: 220,
    tsp: 135,
    mop: 110,
    gypsum: 90,
    zinc: 8,
    boron: 6.5,
    noteEn: 'Basal: 2/3 Urea + full TSP, MoP, Gypsum, Zinc & Boric Acid. Top-dress remaining 1/3 Urea after 1st irrigation (17-21 DAS).',
    noteBn: 'শেষ চাষে ২/৩ ভাগ ইউরিয়া ও অন্য সব সার সম্পূর্ণ দিন। বাকি ১/৩ ভাগ ইউরিয়া প্রথম সেচের পর (১৭-২১ দিনে) উপরিপ্রয়োগ করুন।',
  },
  potato: {
    urea: 300,
    tsp: 200,
    mop: 240,
    gypsum: 105,
    zinc: 10,
    boron: 7.5,
    noteEn: 'Basal: 1/2 Urea + full TSP, MoP, Gypsum, Zinc & Boron at planting. Remaining 1/2 Urea side-dressed at earthing up (30-35 DAP).',
    noteBn: 'বপনের সময় অর্ধেক ইউরিয়া ও বাকি সব সার দিন। অবশিষ্ট অর্ধেক ইউরিয়া ৩০-৩৫ দিন পর মাটি তোলার সময় প্রয়োগ করুন।',
  },
  maize: {
    urea: 450,
    tsp: 220,
    mop: 180,
    gypsum: 140,
    zinc: 12,
    boron: 7.5,
    noteEn: 'Basal: 1/3 Urea + full TSP, MoP, Gypsum, Zinc, Boron. Top-dress 1/3 Urea at 30-35 DAS (8-10 leaf) & 1/3 at 55-60 DAS.',
    noteBn: 'শেষ চাষে ১/৩ ইউরিয়া ও অন্য সব সার দিন। বাকি ইউরিয়া ৮-১০ পাতা (৩০-৩৫ দিন) ও ফুল আসার আগে (৫৫-৬০ দিন) ২ কিস্তিতে দিন।',
  },
  mustard: {
    urea: 210,
    tsp: 150,
    mop: 90,
    gypsum: 135,
    zinc: 7.5,
    boron: 7.5,
    noteEn: 'Basal: 1/2 Urea + full TSP, MoP, Gypsum (crucial for oilseed sulfur), Zinc & Boron. Apply remaining 1/2 Urea before flowering (20-25 DAS).',
    noteBn: 'শেষ চাষে অর্ধেক ইউরিয়া ও সম্পূর্ণ টিএসপি, এমওপি, জিপসাম (সালফার তেল বাড়ায়), জিংক ও বোরন দিন। বাকি ইউরিয়া ২০-২৫ দিনে দিন।',
  },
};

export interface BarcFertilizerDose {
  aezCode: string;
  cropId: BarcCropId;
  perBighaKg: {
    urea: number;
    tsp: number;
    mop: number;
    gypsum: number;
    zinc: number;
    boron: number;
  };
  perHectareKg: {
    urea: number;
    tsp: number;
    mop: number;
    gypsum: number;
    zinc: number;
    boron: number;
  };
  applicationNoteEn: string;
  applicationNoteBn: string;
  soilAmendmentEn: string;
  soilAmendmentBn: string;
}

export function getBarcSoilFertility(aezNameEn: string): BarcSoilFertilityAdjustment {
  const match = aezNameEn.match(/AEZ-\d+/i);
  const code = match ? match[0].toUpperCase() : 'AEZ-28';
  return AEZ_FERTILITY_MAP[code] || AEZ_FERTILITY_MAP['AEZ-28'];
}

export function getBarcFertilizerRecommendation(aezNameEn: string, cropId: BarcCropId): BarcFertilizerDose {
  const soil = getBarcSoilFertility(aezNameEn);
  const base = BARC_BASE_KG_PER_HA[cropId] || BARC_BASE_KG_PER_HA.aman;

  const perHa = {
    urea: Math.round(base.urea * soil.nFactor),
    tsp: Math.round(base.tsp * soil.pFactor),
    mop: Math.round(base.mop * soil.kFactor),
    gypsum: Math.round(base.gypsum * soil.sFactor),
    zinc: Math.round(base.zinc * soil.znFactor * 10) / 10,
    boron: base.boron > 0 ? Math.round(base.boron * soil.bFactor * 10) / 10 : 0,
  };

  // Convert kg/ha to kg/bigha (33 decimals = 0.1335 ha)
  const toBigha = (kgHa: number, decimals = 1) => {
    const raw = kgHa * 0.1335;
    const factor = Math.pow(10, decimals);
    return Math.round(raw * factor) / factor;
  };

  return {
    aezCode: soil.aezCode,
    cropId,
    perHectareKg: perHa,
    perBighaKg: {
      urea: Math.round(perHa.urea * 0.1335),
      tsp: Math.round(perHa.tsp * 0.1335),
      mop: Math.round(perHa.mop * 0.1335),
      gypsum: Math.round(perHa.gypsum * 0.1335),
      zinc: toBigha(perHa.zinc, 1),
      boron: perHa.boron > 0 ? toBigha(perHa.boron, 1) : 0,
    },
    applicationNoteEn: base.noteEn,
    applicationNoteBn: base.noteBn,
    soilAmendmentEn: soil.amendmentEn,
    soilAmendmentBn: soil.amendmentBn,
  };
}

export interface BrriCultivationProtocol {
  zoneTraitEn: string;
  zoneTraitBn: string;
  varietiesEn: string;
  varietiesBn: string;
  durationDays: string;
  seedlingAgeEn: string;
  seedlingAgeBn: string;
  spacingEn: string;
  spacingBn: string;
  seedRateEn: string;
  seedRateBn: string;
  ureaSplitsEn: string;
  ureaSplitsBn: string;
  awdIrrigationEn: string;
  awdIrrigationBn: string;
}

export function getBrriProtocol(district: string, crop: PlantingCropType): BrriCultivationProtocol {
  const d = (district || '').toLowerCase();
  const isBarind = ['rajshahi', 'chapainawabganj', 'naogaon', 'natore', 'pabna', 'bogura', 'joypurhat', 'kushtia', 'jashore', 'chuadanga', 'meherpur', 'jhenaidah'].some((k) => d.includes(k));
  const isCoastal = ['khulna', 'satkhira', 'bagerhat', 'barishal', 'barisal', 'patuakhali', 'barguna', 'bhola', 'pirojpur', 'jhalokathi', 'coxs', "cox's", 'noakhali', 'feni', 'lakshmipur'].some((k) => d.includes(k));
  const isHaorOrFlood = ['sylhet', 'sunamganj', 'habiganj', 'moulvibazar', 'netrokona', 'kishoreganj', 'kurigram', 'gaibandha', 'lalmonirhat', 'rangpur', 'sirajganj', 'jamalpur'].some((k) => d.includes(k));

  if (crop === 'boro') {
    if (isCoastal) {
      return {
        zoneTraitEn: 'Saline-Tolerant Boro (Coastal)',
        zoneTraitBn: 'লবণাক্ততা সহনশীল বোরো জাত',
        varietiesEn: 'BRRI dhan67, BRRI dhan97, BRRI dhan99 (salt-tolerant up to 8–10 dS/m)',
        varietiesBn: 'ব্রি ধান-৬৭, ব্রি ধান-৯৭, ব্রি ধান-৯৯ (লবণাক্ততা সহনশীল)',
        durationDays: '140–152',
        seedlingAgeEn: '35–40 days old',
        seedlingAgeBn: '৩৫–৪০ দিন বয়সী চারা',
        spacingEn: '20 cm × 20 cm (2–3 seedlings/hill)',
        spacingBn: '২০ × ২০ সেমি (গোছায় ২–৩টি চারা)',
        seedRateEn: '35–40 kg/ha (~5 kg/bigha)',
        seedRateBn: 'বিঘাপ্রতি ৫ কেজি ভালো বীজ',
        ureaSplitsEn: '3 splits: 15 DAT, 35 DAT & 50 DAT (before panicle initiation)',
        ureaSplitsBn: '৩ কিস্তি: রোপণের ১৫, ৩৫ ও ৫০ দিনে (কাইচথোড়ের আগে)',
        awdIrrigationEn: 'Use AWD pipe; keep 3–5 cm fresh water at flowering to prevent salt rise.',
        awdIrrigationBn: 'AWD পাইপে পানি ১৫ সেমি নিচে নামলে সেচ দিন; থোড় অবস্থায় ৩–৫ সেমি মিঠা পানি রাখুন।',
      };
    }
    if (isHaorOrFlood) {
      return {
        zoneTraitEn: 'Short-Duration Flash-Flood Escape Boro',
        zoneTraitBn: 'স্বল্পমেয়াদি আগাম বোরো (ঢল এড়াতে)',
        varietiesEn: 'BRRI dhan88, BRRI dhan96, BRRI dhan67, BRRI dhan28 (early harvest before Apr floods)',
        varietiesBn: 'ব্রি ধান-৮৮, ব্রি ধান-৯৬, ব্রি ধান-৬৭, ব্রি ধান-২৮ (আগাম কাটার উপযোগী)',
        durationDays: '138–143',
        seedlingAgeEn: '35–45 days (cover seedbed with polythene during cold nights)',
        seedlingAgeBn: '৩৫–৪৫ দিন (শীতে বীজতলায় পলিথিন ছাউনি)',
        spacingEn: '20 cm × 15 cm (2–3 seedlings/hill)',
        spacingBn: '২০ × ১৫ সেমি (গোছায় ২–৩টি চারা)',
        seedRateEn: '40 kg/ha (~5.3 kg/bigha)',
        seedRateBn: 'বিঘাপ্রতি ৫–৫.৫ কেজি বীজ',
        ureaSplitsEn: '3 splits: 15 DAT, 30 DAT & 45 DAT (or USG deep-placement)',
        ureaSplitsBn: '৩ কিস্তি: রোপণের ১৫, ৩০ ও ৪৫ দিনে (অথবা গুঁটি ইউরিয়া)',
        awdIrrigationEn: 'Maintain 2–3 cm early, AWD mid-season, drain 10 days before harvest.',
        awdIrrigationBn: 'প্রথমে ২–৩ সেমি পানি, পরে AWD পদ্ধতি ও কাটার ১০ দিন আগে জমি শুকান।',
      };
    }
    return {
      zoneTraitEn: 'High-Yield Mega Boro Varieties',
      zoneTraitBn: 'উচ্চফলনশীল মেগা বোরো জাত',
      varietiesEn: 'BRRI dhan89, BRRI dhan92, Bangabandhu dhan100, BRRI dhan102',
      varietiesBn: 'ব্রি ধান-৮৯, ব্রি ধান-৯২, বঙ্গবন্ধু ধান-১০০, ব্রি ধান-১০২',
      durationDays: '150–158',
      seedlingAgeEn: '35–45 days old',
      seedlingAgeBn: '৩৫–৪৫ দিন বয়সী সতেজ চারা',
      spacingEn: '20 cm × 20 cm (2–3 seedlings/hill)',
      spacingBn: '২০ × ২০ সেমি (গোছায় ২–৩টি চারা)',
      seedRateEn: '35–40 kg/ha (~5 kg/bigha)',
      seedRateBn: 'বিঘাপ্রতি ৫ কেজি বীজ',
      ureaSplitsEn: '3 splits: 15–20 DAT, 30–35 DAT & 50–55 DAT',
      ureaSplitsBn: '৩ কিস্তি: রোপণের ১৫–২০, ৩০–৩৫ ও ৫০–৫৫ দিনে',
      awdIrrigationEn: 'BRRI AWD saves 25–30% water; maintain water at flowering stage.',
      awdIrrigationBn: 'ব্রি AWD পদ্ধতিতে ২৫–৩০% সেচ সাশ্রয় হয়; ফুল ফোটার সময় দাঁড়ানো পানি রাখুন।',
    };
  }

  if (crop === 'aus') {
    return {
      zoneTraitEn: 'Heat & Drought Resilient Aus Rice',
      zoneTraitBn: 'খরা ও তাপ সহনশীল আউশ জাত',
      varietiesEn: 'BRRI dhan48, BRRI dhan82, BRRI dhan85, BRRI dhan98',
      varietiesBn: 'ব্রি ধান-৪৮, ব্রি ধান-৮২, ব্রি ধান-৮৫, ব্রি ধান-৯৮',
      durationDays: '105–112',
      seedlingAgeEn: '20–25 days old (strictly avoid older seedlings)',
      seedlingAgeBn: '২০–২৫ দিন বয়সী কচি চারা',
      spacingEn: '20 cm × 15 cm (2–3 seedlings/hill)',
      spacingBn: '২০ × ১৫ সেমি (গোছায় ২–৩টি চারা)',
      seedRateEn: '35–40 kg/ha (~5 kg/bigha)',
      seedRateBn: 'বিঘাপ্রতি ৫ কেজি বীজ',
      ureaSplitsEn: '2–3 splits: 10–12 DAT, 22–25 DAT & 35 DAT',
      ureaSplitsBn: '২–৩ কিস্তি: রোপণের ১০–১২, ২২–২৫ ও ৩৫ দিনে',
      awdIrrigationEn: 'Provide 1–2 supplemental irrigations if pre-monsoon dry spell >10 days.',
      awdIrrigationBn: 'বৃষ্টি না থাকলে ১০ দিনের বেশি শুষ্কতায় ১–২টি সম্পূরক সেচ দিন।',
    };
  }

  // AMAN RICE
  if (isBarind) {
    return {
      zoneTraitEn: 'Drought-Tolerant Aman (Barind / Western)',
      zoneTraitBn: 'খরা সহনশীল ও স্বল্পমেয়াদি আমন জাত',
      varietiesEn: 'BRRI dhan56, BRRI dhan71, BRRI dhan75, BRRI dhan87',
      varietiesBn: 'ব্রি ধান-৫৬, ব্রি ধান-৭১, ব্রি ধান-৭৫, ব্রি ধান-৮৭',
      durationDays: '105–127',
      seedlingAgeEn: '20–25 days for short-duration (71/75); 25–30 days for BRRI dhan87',
      seedlingAgeBn: 'স্বল্পমেয়াদিতে ২০–২৫ দিন; ব্রি ধান-৮৭ এ ২৫–৩০ দিন বয়সী চারা',
      spacingEn: '20 cm × 20 cm (20 × 15 cm for early varieties)',
      spacingBn: '২০ × ২০ সেমি (স্বল্পমেয়াদি জাতে ২০ × ১৫ সেমি)',
      seedRateEn: '30–35 kg/ha (~4.5 kg/bigha)',
      seedRateBn: 'বিঘাপ্রতি ৪.৫ কেজি বীজ',
      ureaSplitsEn: '3 splits: 15 DAT, 30 DAT & 42–45 DAT (skip if soil dry until rain)',
      ureaSplitsBn: '৩ কিস্তি: রোপণের ১৫, ৩০ ও ৪২–৪৫ দিনে (ভেজা মাটিতে)',
      awdIrrigationEn: 'Keep bunds (আইল) 15 cm high to trap rainwater; provide 1–2 life-saving irrigations.',
      awdIrrigationBn: 'বৃষ্টির পানি ধরে রাখতে জমির আইল ১৫ সেমি উঁচু রাখুন; খরায় ১–২টি সম্পূরক সেচ দিন।',
    };
  }

  if (isCoastal) {
    return {
      zoneTraitEn: 'Tidal-Submergence & Salinity Resilient Aman',
      zoneTraitBn: 'জোয়ার-ভাটা ও লবণাক্ততা সহনশীল আমন',
      varietiesEn: 'BRRI dhan73, BRRI dhan76, BRRI dhan77, BRRI dhan87',
      varietiesBn: 'ব্রি ধান-৭৩, ব্রি ধান-৭৬, ব্রি ধান-৭৭, ব্রি ধান-৮৭',
      durationDays: '125–155',
      seedlingAgeEn: '30–35 days (taller seedlings withstand tidal water)',
      seedlingAgeBn: '৩০–৩৫ দিন বয়সী লম্বা ও শক্ত চারা (জোয়ার সহনশীল)',
      spacingEn: '20 cm × 20 cm (3–4 seedlings/hill)',
      spacingBn: '২০ × ২০ সেমি (গোছায় ৩–৪টি চারা)',
      seedRateEn: '35 kg/ha (~4.8 kg/bigha)',
      seedRateBn: 'বিঘাপ্রতি ৪.৮ কেজি বীজ',
      ureaSplitsEn: '3 splits after tidal recession: 15 DAT, 30 DAT & 45 DAT',
      ureaSplitsBn: 'জোয়ার নামার পর ভেজা মাটিতে ৩ কিস্তিতে ইউরিয়া দিন (১৫, ৩০ ও ৪৫ দিনে)',
      awdIrrigationEn: 'Drain excess tidal stagnation via sluice channels after panicle initiation.',
      awdIrrigationBn: 'কাইচথোড়ের সময় অতিরিক্ত জলাবদ্ধ পানি নালা দিয়ে বের করে দিন।',
    };
  }

  if (isHaorOrFlood) {
    return {
      zoneTraitEn: 'Submergence & Flash-Flood Tolerant Aman',
      zoneTraitBn: 'জলমগ্নতা সহনশীল ও বন্যামুক্ত আমন জাত',
      varietiesEn: 'BRRI dhan51, BRRI dhan52 (14-day submergence tolerant), BRRI dhan79, BRRI dhan87',
      varietiesBn: 'ব্রি ধান-৫১, ব্রি ধান-৫২ (১৪ দিন পানির নিচে টিকে থাকে), ব্রি ধান-৭৯, ব্রি ধান-৮৭',
      durationDays: '127–145',
      seedlingAgeEn: '25–30 days old',
      seedlingAgeBn: '২৫–৩০ দিন বয়সী সতেজ চারা',
      spacingEn: '20 cm × 20 cm (2–3 seedlings/hill)',
      spacingBn: '২০ × ২০ সেমি (গোছায় ২–৩টি চারা)',
      seedRateEn: '30–35 kg/ha (~4.5 kg/bigha)',
      seedRateBn: 'বিঘাপ্রতি ৪.৫ কেজি বীজ',
      ureaSplitsEn: '3 splits: 15 DAT, 30 DAT & 45 DAT (or 5–7 days after flood recedes)',
      ureaSplitsBn: '৩ কিস্তি: রোপণের ১৫, ৩০ ও ৪৫ দিনে (বন্যা নামলে ৫–৭ দিন পর প্রথম কিস্তি)',
      awdIrrigationEn: 'Ensure open field drainage outlets during peak August rains.',
      awdIrrigationBn: 'অতিরিক্ত বর্ষণের সময় পানি নিষ্কাশন নালা পরিষ্কার ও সচল রাখুন।',
    };
  }

  return {
    zoneTraitEn: 'High-Yield Premium Aman Varieties',
    zoneTraitBn: 'উচ্চফলনশীল আধুনিক আমন জাত',
    varietiesEn: 'BRRI dhan49, BRRI dhan87, BRRI dhan93, BRRI dhan95, Bina-7',
    varietiesBn: 'ব্রি ধান-৪৯, ব্রি ধান-৮৭, ব্রি ধান-৯৩, ব্রি ধান-৯৫, বিনা-৭',
    durationDays: '125–135',
    seedlingAgeEn: '25–30 days old (avoid >35 days overaged seedlings)',
    seedlingAgeBn: '২৫–৩০ দিন বয়সী চারা (৩৫ দিনের বেশি বুড়ো চারা নয়)',
    spacingEn: '20 cm × 20 cm (2–3 seedlings/hill)',
    spacingBn: '২০ × ২০ সেমি লাইনে (গোছায় ২–৩টি চারা)',
    seedRateEn: '30–35 kg/ha (~4.5 kg/bigha)',
    seedRateBn: 'বিঘাপ্রতি ৪.৫ কেজি বীজ',
    ureaSplitsEn: '3 splits: 15 DAT, 30 DAT & 45 DAT (panicle initiation)',
    ureaSplitsBn: '৩ কিস্তি: রোপণের ১৫, ৩০ ও ৪৫ দিনে (কাইচথোড় অবস্থায়)',
    awdIrrigationEn: 'Maintain 3–5 cm standing water during active tillering & flowering; drain before harvest.',
    awdIrrigationBn: 'কুশি ও ফুল ফোটার সময় ৩–৫ সেমি পানি রাখুন এবং কাটার ১০–১৫ দিন আগে শুকিয়ে নিন।',
  };
}
