import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  X,
  ArrowRight,
  ArrowLeft,
  ListOrdered,
  Check,
  ExternalLink,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { Language } from '../types';
import {
  RonguAvatar,
  RonguController,
  loadRonguModule,
  publishRonguPortrait,
} from './RonguAvatar';

export interface RonguTourStep {
  id: string;
  targetSelector: string;
  chapterBn: string;
  chapterEn: string;
  messageBn: string;
  messageEn: string;
  gesture: string;
  mood?: 'calm' | 'happy' | 'heat' | 'drought' | 'flood' | 'cold' | 'shy';
  tabletMode?: 'home' | 'chart';
  actionTab?: string;
  actionLabelBn?: string;
  actionLabelEn?: string;
}

export interface RonguSectionGuide {
  tabId: string;
  titleBn: string;
  titleEn: string;
  introBn: string;
  introEn: string;
  introGesture: string;
  introMood?: 'calm' | 'happy' | 'heat' | 'drought' | 'flood' | 'cold' | 'shy';
  introTablet?: 'home' | 'chart';
  steps: RonguTourStep[];
}

export const RONGU_TOUR_STEPS: RonguTourStep[] = [
  {
    id: 'today',
    targetSelector: '#hero-todays-weather-widget',
    chapterBn: 'আজকের আবহাওয়া',
    chapterEn: 'Today',
    messageBn:
      'আসসালামু আলাইকুম! আমি রঙ্গু। এখানে আপনার জেলার আজকের তাপমাত্রা, আর্দ্রতা, বৃষ্টির সম্ভাবনা ও জমির তথ্য এক নজরে দেখতে পাবেন।',
    messageEn:
      'Assalamu Alaikum! I am Rongu. Here you can see today’s temperature, humidity, rain chance, and farm area at a glance.',
    gesture: 'salam',
    mood: 'happy',
    tabletMode: 'home',
  },
  {
    id: 'advice',
    targetSelector: '#tour-ai-suggestion',
    chapterBn: 'আজকের পরামর্শ',
    chapterEn: 'AI Advice',
    messageBn:
      'এখানে আপনার জেলার লাইভ আবহাওয়া অনুযায়ী আজকের বপন, সার ও রোগ-বালাইয়ের করণীয় দেখতে পাবেন।',
    messageEn:
      'Here you will find daily planting, fertilizer, and pest-check suggestions tuned to your local weather.',
    gesture: 'readTablet',
    mood: 'calm',
    tabletMode: 'home',
  },
  {
    id: 'tools',
    targetSelector: '#tour-quick-services',
    chapterBn: 'রোগ শনাক্তকরণ ও সেবা',
    chapterEn: 'Scan & Tools',
    messageBn:
      "ছবি তুলে সাথে সাথে রোগ ধরতে 'রোগ শনাক্তকরণ' এবং মাটি, ফসল ও বাজারদর সেবা এখান থেকেই খুলুন।",
    messageEn:
      'Open Disease Detection to diagnose crops from a photo, or jump straight to Soil, Crops, and Market prices.',
    gesture: 'point',
    mood: 'calm',
    tabletMode: 'home',
    actionTab: 'scan',
    actionLabelBn: 'স্ক্যান খুলুন',
    actionLabelEn: 'Open Scan',
  },
  {
    id: 'satellite',
    targetSelector: '#nasa-earth-data-banner',
    chapterBn: 'স্যাটেলাইট',
    chapterEn: 'Satellite',
    messageBn:
      'নাসা স্যাটেলাইট (MODIS ও IMERG) ও ৬৪ জেলার মানচিত্র থেকে বৃষ্টি, খরা ও বপনের সেরা সময় জানুন।',
    messageEn:
      'Explore NASA MODIS & IMERG satellite telemetry and the 64-district map for rainfall and planting windows.',
    gesture: 'skySoil',
    mood: 'calm',
    tabletMode: 'home',
    actionTab: 'nasa',
    actionLabelBn: 'মানচিত্র দেখুন',
    actionLabelEn: 'Open Map',
  },
  {
    id: 'profit',
    targetSelector: '#supplies-profit-calculator-banner',
    chapterBn: 'খরচ ও লাভ',
    chapterEn: 'Profit Tracker',
    messageBn:
      'সার, বীজ ও সেচের খরচ লিখে রাখুন এবং মৌসুম শেষে সম্ভাব্য লাভ-ক্ষতি এখান থেকেই হিসাব করুন।',
    messageEn:
      'Track seed, fertilizer, and irrigation expenses to estimate your net harvest profit.',
    gesture: 'showTablet',
    mood: 'happy',
    tabletMode: 'chart',
    actionTab: 'supplies',
    actionLabelBn: 'হিসাব খুলুন',
    actionLabelEn: 'Open Calculator',
  },
  {
    id: 'assistant',
    targetSelector: '#navbar-ai-assistant-btn',
    chapterBn: 'এআই কৃষিবিদ',
    chapterEn: 'AI Agronomist',
    messageBn:
      'যেকোনো সময় ফসল, সার বা পোকা নিয়ে বাংলায় লিখে বা মুখে বলে প্রশ্ন করতে এআই কৃষিবিদের সাথে কথা বলুন!',
    messageEn:
      'Chat anytime by text or voice with the AI Agronomist for quick field help!',
    gesture: 'cheer',
    mood: 'happy',
    tabletMode: 'home',
    actionTab: '__open_chat__',
    actionLabelBn: 'এআই চ্যাট খুলুন',
    actionLabelEn: 'Open AI Chat',
  },
];

export const SECTION_GUIDES: Record<string, RonguSectionGuide> = {
  home: {
    tabId: 'home',
    titleBn: 'হোম ড্যাশবোর্ড',
    titleEn: 'Home Dashboard',
    introBn: 'এটা আপনার হোম ড্যাশবোর্ড—এখানে আজকের আবহাওয়া, পরামর্শ, দ্রুত সেবা ও সচেতনতামূলক ভিডিও পাবেন।',
    introEn: 'This is your Home Dashboard with today’s weather, smart tips, quick tools, and awareness video.',
    introGesture: 'wave',
    introMood: 'happy',
    introTablet: 'home',
    steps: RONGU_TOUR_STEPS,
  },
  scan: {
    tabId: 'scan',
    titleBn: 'রোগ শনাক্তকরণ',
    titleEn: 'Disease Detection',
    introBn: 'এখানে আক্রান্ত ফসলের ছবি তুললেই এআই রোগ শনাক্ত করে জৈব ও রাসায়নিক সমাধান বলে দেবে।',
    introEn: 'Upload or snap a crop photo here and AI will detect the disease with organic and chemical remedies.',
    introGesture: 'readTablet',
    introMood: 'calm',
    introTablet: 'home',
    steps: [
      {
        id: 'scan-crop',
        targetSelector: '#tour-scan-crop-bar',
        chapterBn: 'ফসল বেছে নিন',
        chapterEn: 'Select Crop',
        messageBn: 'প্রথমে উপরের তালিকা থেকে ধান, আলু, টমেটো, আম ইত্যাদি ফসল বেছে নিন। না বেছে নিলেও এআই নিজে থেকেই ফসল চিনে নেবে।',
        messageEn: 'First, optionally pick a crop above (Rice, Potato, Tomato, Mango, etc.). Even without selecting one, AI auto-detects it.',
        gesture: 'point',
        mood: 'happy',
        tabletMode: 'home',
      },
      {
        id: 'scan-upload',
        targetSelector: '#tour-scan-upload-box',
        chapterBn: 'আক্রান্ত পাতার ছবি তুলুন',
        chapterEn: 'Capture Affected Leaf',
        messageBn: 'এবার আক্রান্ত পাতা বা ফলের একটি পরিষ্কার ছবি ক্যামেরা দিয়ে তুলুন বা গ্যালারি থেকে আপলোড করুন। কয়েক সেকেন্ডেই রোগের নাম ও লক্ষণ পেয়ে যাবেন।',
        messageEn: 'Next, take a clear photo of the affected leaf or fruit or upload one from your gallery for instant diagnosis.',
        gesture: 'readTablet',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'scan-remedy',
        targetSelector: '#tour-scan-preview-box',
        chapterBn: 'লাইভ প্রিভিউ ও সমাধান',
        chapterEn: 'Preview & Treatment',
        messageBn: 'এখানে ছবি প্রিভিউ, শনাক্তকৃত রোগের চিহ্নিত অংশ ও সমাধান দেখাবে—রাসায়নিক মাত্রা, জৈব উপায় ও প্রতিরোধমূলক পরামর্শসহ।',
        messageEn: 'Your photo preview, detected disease regions, chemical dosages, organic remedies, and prevention tips appear right here.',
        gesture: 'showTablet',
        mood: 'happy',
        tabletMode: 'chart',
        actionTab: '__open_chat__',
        actionLabelBn: 'এআই কৃষিবিদকে জিজ্ঞেস করুন',
        actionLabelEn: 'Ask AI Agronomist',
      },
    ],
  },
  nasa: {
    tabId: 'nasa',
    titleBn: 'স্যাটেলাইট ও মানচিত্র',
    titleEn: 'Satellite & Map',
    introBn: 'এখানে নাসার স্যাটেলাইট ডেটা, ৬৪ জেলার মানচিত্র, মাটির অবস্থা ও ৭ দিনের আবহাওয়া বিশ্লেষণ দেখা যায়।',
    introEn: 'Explore NASA satellite data, the 64-district interactive map, soil profile, and 7-day weather here.',
    introGesture: 'skySoil',
    introMood: 'calm',
    introTablet: 'chart',
    steps: [
      {
        id: 'nasa-district',
        targetSelector: '#nasa-header-district-select',
        chapterBn: 'জেলা নির্বাচন',
        chapterEn: 'Select District',
        messageBn: 'এখান থেকে বাংলাদেশের যেকোনো জেলা বেছে নিন—সঙ্গে সঙ্গে সেই জেলার স্যাটেলাইট ডেটা ও আবহাওয়া আপডেট হয়ে যাবে।',
        messageEn: 'Pick any of the 64 districts here to update live satellite metrics and weather forecasts instantly.',
        gesture: 'point',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'nasa-tabs',
        targetSelector: '#tour-nasa-tabs',
        chapterBn: 'তথ্য বিভাগসমূহ',
        chapterEn: 'Data Tabs',
        messageBn: 'ঝুঁকি ও ফসল, জমির অবস্থা, ৭ দিনের আবহাওয়া এবং মাটি ও আর্দ্রতা—এই চারটি বিভাগ থেকে নাসা স্যাটেলাইট বিশ্লেষণ দেখুন।',
        messageEn: 'Switch between Risk & Crops, Land Condition, Weather Forecast, and Soil & Moisture satellite insights.',
        gesture: 'skySoil',
        mood: 'calm',
        tabletMode: 'chart',
      },
      {
        id: 'nasa-map',
        targetSelector: '#tour-nasa-map',
        chapterBn: '৬৪ জেলার মানচিত্র',
        chapterEn: '64-District Map',
        messageBn: 'মানচিত্রে যেকোনো জেলায় ক্লিক করলেই সেই এলাকার তাপমাত্রা, বৃষ্টিপাত ও উপযোগী ফসলের তথ্য সামনে চলে আসবে।',
        messageEn: 'Tap any district on the interactive map to view its live temperature, rainfall, and crop suitability.',
        gesture: 'showTablet',
        mood: 'happy',
        tabletMode: 'chart',
      },
    ],
  },
  hub: {
    tabId: 'hub',
    titleBn: 'সকল কৃষি সার্ভিস',
    titleEn: 'Services Hub',
    introBn: 'এটা সকল কৃষি সেবার হাব—এখান থেকে এক ক্লিকে রোগ শনাক্তকরণ, মাটি পরীক্ষা, বাজারদর ও ক্যালকুলেটরে যেতে পারবেন।',
    introEn: 'This is your Services Hub—jump in one tap to Disease Detection, Soil Test, Market Prices, and calculators.',
    introGesture: 'point',
    introMood: 'happy',
    introTablet: 'home',
    steps: [
      {
        id: 'hub-grid',
        targetSelector: '#tour-hub-services-grid',
        chapterBn: 'সব সেবা এক জায়গায়',
        chapterEn: 'All Services',
        messageBn: 'উপরের কার্ডগুলো থেকে রোগ শনাক্তকরণ, স্যাটেলাইট আবহাওয়া, ফসলের তথ্য, মাটি পরীক্ষা, বাজারদর ও লাভ-ক্ষতির হিসাব খুলুন।',
        messageEn: 'Tap any service card to open Disease Detection, Weather, Crops, Soil, Market, or Calculators.',
        gesture: 'point',
        mood: 'happy',
        tabletMode: 'home',
      },
      {
        id: 'hub-settings',
        targetSelector: '#bottom-settings-language-card',
        chapterBn: 'জেলা, ভাষা ও থিম',
        chapterEn: 'Settings & Language',
        messageBn: 'এখান থেকে আপনার জেলা পরিবর্তন, বাংলা/ইংরেজি ভাষা নির্বাচন এবং দিন/রাতের থিম বদলাতে পারবেন।',
        messageEn: 'Update your district, switch between Bengali and English, or toggle day/night themes here.',
        gesture: 'readTablet',
        mood: 'calm',
        tabletMode: 'home',
      },
    ],
  },
  crops: {
    tabId: 'crops',
    titleBn: 'ফসল তথ্য ভাণ্ডার',
    titleEn: 'Crop Library',
    introBn: 'এখানে বাংলাদেশের ১২টি প্রধান ফসলের চাষ পদ্ধতি, সারের মাত্রা, সেচ ও রোগবালাই দমনের পূর্ণাঙ্গ বাংলা গাইড আছে।',
    introEn: 'Browse complete cultivation guides for 12 major crops in Bangladesh—including soil, fertilizer, pests, and storage.',
    introGesture: 'readTablet',
    introMood: 'calm',
    introTablet: 'home',
    steps: [
      {
        id: 'crops-search',
        targetSelector: '#tour-crops-search-filter',
        chapterBn: 'ফসল খুঁজুন',
        chapterEn: 'Search & Filter',
        messageBn: 'সার্চ বক্সে নাম লিখে বা দানাশস্য, শাকসবজি, ফলমূল ও মসলা ক্যাটাগরি বেছে সহজেই যেকোনো ফসল খুঁজে নিন।',
        messageEn: 'Use the search bar or category chips (Cereals, Vegetables, Fruits, Spices) to find your crop quickly.',
        gesture: 'point',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'crops-detail',
        targetSelector: '#tour-crops-first-card',
        chapterBn: 'সম্পূর্ণ গাইড',
        chapterEn: 'Full Crop Guide',
        messageBn: 'যেকোনো ফসলে ট্যাপ করলে চাষের সময়সূচি, মাটি ও বীজ প্রস্তুতি, সারের সুপারিশ, সেচ, পোকা, রোগ ও সংরক্ষণের নিয়ম বাংলায় দেখতে পাবেন।',
        messageEn: 'Tap any crop card for planting calendar, soil/seed prep, fertilizer doses, irrigation, IPM tips, and storage guide.',
        gesture: 'showTablet',
        mood: 'happy',
        tabletMode: 'chart',
      },
    ],
  },
  soil: {
    tabId: 'soil',
    titleBn: 'মাটি পরীক্ষা',
    titleEn: 'Soil Test',
    introBn: 'এখানে আপনার জমির মাটির ধরন ও pH অনুযায়ী কোন ফসল চাষ করলে ভালো ফলন হবে ও কী সার লাগবে তা জানতে পারবেন।',
    introEn: 'Check recommended crops, pH balance, and fertilizer adjustments based on your soil sample.',
    introGesture: 'skySoil',
    introMood: 'calm',
    introTablet: 'chart',
    steps: [
      {
        id: 'soil-input',
        targetSelector: '#tour-soil-method-card',
        chapterBn: 'মাটি পরীক্ষার নিয়ম',
        chapterEn: 'Testing Method',
        messageBn: 'মাটি ভেজা অবস্থায় হাতের মুঠোয় চেপে বল বানিয়ে দেখুন—এর থেকেই সহজে জমির মাটির ধরন বুঝতে পারবেন।',
        messageEn: 'Press moist soil in your fist to form a ball and follow the guide to identify your field soil texture.',
        gesture: 'skySoil',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'soil-result',
        targetSelector: '#tour-soil-first-card',
        chapterBn: 'পরামর্শ ও সংশোধন',
        chapterEn: 'Recommendations',
        messageBn: 'আপনার মাটির সাথে মেলা কার্ডে ট্যাপ করুন—pH মান, জৈব পদার্থ, উপযুক্ত ফসল ও সুষম সার-সেচের পরামর্শ এখানেই খুলবে।',
        messageEn: 'Tap your matching soil card to expand pH range, organic matter, suitable crops, and fertilizer/irrigation advice.',
        gesture: 'showTablet',
        mood: 'happy',
        tabletMode: 'chart',
      },
    ],
  },
  market: {
    tabId: 'market',
    titleBn: 'দৈনিক বাজারদর',
    titleEn: 'Market Prices',
    introBn: 'এখানে ধান, আলু, টমেটো, আমসহ বিভিন্ন ফসলের আজকের বাজারদর ও দামের ওঠানামা দেখতে পারবেন।',
    introEn: 'Track today’s local market prices and price trends for rice, potato, tomato, mango, and more.',
    introGesture: 'showTablet',
    introMood: 'happy',
    introTablet: 'chart',
    steps: [
      {
        id: 'market-filter',
        targetSelector: '#tour-market-filter-card',
        chapterBn: 'ফসল বাছাই',
        chapterEn: 'Filter Crops',
        messageBn: 'জেলা, ক্যাটাগরি বা সার্চ করে আপনার পছন্দের ফসলের বর্তমান পাইকারি বাজারদর দেখে নিন।',
        messageEn: 'Select your district, search, or filter by category to check today’s wholesale prices.',
        gesture: 'point',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'market-trend',
        targetSelector: '#tour-market-first-card',
        chapterBn: 'দামের প্রবণতা',
        chapterEn: 'Price Trends',
        messageBn: 'প্রতিটি কার্ডে দাম বাড়ছে, কমছে নাকি স্থিতিশীল আছে—তা দেখেই সঠিক সময়ে ফসল বিক্রির সিদ্ধান্ত নিন।',
        messageEn: 'Check up, down, or stable price trend indicators on each card to decide the best time to sell.',
        gesture: 'cheer',
        mood: 'happy',
        tabletMode: 'chart',
      },
    ],
  },
  planting: {
    tabId: 'planting',
    titleBn: 'বপনের সেরা সময়',
    titleEn: 'Planting Window',
    introBn: 'এখানে নাসার বৃষ্টি ও তাপমাত্রার রেকর্ড বিশ্লেষণ করে বপনের সেরা সময় ও ঝুঁকি যাচাই করা হয়।',
    introEn: 'Analyze NASA rainfall and temperature baselines to find the safest planting window for your crop.',
    introGesture: 'skySoil',
    introMood: 'calm',
    introTablet: 'chart',
    steps: [
      {
        id: 'planting-select',
        targetSelector: '#advisory-district-select',
        chapterBn: 'জেলা ও ফসল',
        chapterEn: 'District & Crop',
        messageBn: 'আপনার জেলা এবং যে ফসলটি বপন করতে চান তা এখানে নির্বাচন করুন।',
        messageEn: 'Choose your district and the crop you plan to sow.',
        gesture: 'point',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'planting-crop',
        targetSelector: '#advisory-crop-select',
        chapterBn: 'ফসল পরিবর্তন',
        chapterEn: 'Compare Crops',
        messageBn: 'ভিন্ন ভিন্ন ফসল নির্বাচন করে তুলনা করুন কোন সময়ে বপন করলে আবহাওয়ার ঝুঁকি সবচেয়ে কম থাকবে।',
        messageEn: 'Switch crops to compare which one has the lowest weather risk right now.',
        gesture: 'readTablet',
        mood: 'calm',
        tabletMode: 'chart',
      },
      {
        id: 'planting-verdict',
        targetSelector: '#farmer-final-verdict-card',
        chapterBn: 'চূড়ান্ত পরামর্শ',
        chapterEn: 'Final Verdict',
        messageBn: 'এখানে সহজ ভাষায় চূড়ান্ত সিদ্ধান্ত দেওয়া আছে—এখন বপন নিরাপদ, অপেক্ষা করবেন নাকি সতর্ক থাকবেন।',
        messageEn: 'Read the plain-language recommendation here on whether to plant now, wait, or proceed with caution.',
        gesture: 'showTablet',
        mood: 'happy',
        tabletMode: 'chart',
      },
    ],
  },
  yield: {
    tabId: 'yield',
    titleBn: 'ফলন বৃদ্ধি পরামর্শ',
    titleEn: 'Yield Max Wizard',
    introBn: 'এখানে জমির পরিমাণ ও ফসলের তথ্য দিলে বেশি ফলন পাওয়ার জন্য ধাপে ধাপে পরামর্শ তৈরি হয়।',
    introEn: 'Enter your crop and field size here to generate a step-by-step plan for maximizing yield.',
    introGesture: 'showTablet',
    introMood: 'happy',
    introTablet: 'chart',
    steps: [
      {
        id: 'yield-steps',
        targetSelector: '#tour-yield-steps-bar',
        chapterBn: '৫ ধাপের পরিকল্পনা',
        chapterEn: '5-Step Wizard',
        messageBn: 'ফসল, জমি ও ইনপুট তথ্য এই ৫টি ধাপে পূরণ করলে আপনার জন্য পূর্ণাঙ্গ ফলন বৃদ্ধির রিপোর্ট তৈরি হবে।',
        messageEn: 'Follow these 5 steps to build a personalized yield maximization report for your field.',
        gesture: 'point',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'yield-crop',
        targetSelector: '#tour-yield-crop-card',
        chapterBn: 'ফসল ও জাত',
        chapterEn: 'Crop & Variety',
        messageBn: 'এখানে আপনার ফসল এবং উচ্চফলনশীল অনুমোদিত জাত নির্বাচন করুন—জাত ভেদে সম্ভাব্য ফলন ও বীজের মাত্রা হিসাব হয়।',
        messageEn: 'Select your crop and high-yield approved variety to tailor expected yield and seed rate.',
        gesture: 'readTablet',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'yield-season',
        targetSelector: '#tour-yield-season-card',
        chapterBn: 'চাষের মৌসুম',
        chapterEn: 'Season',
        messageBn: 'আপনি কোন মৌসুমে চাষ করছেন তা বাছাই করে "পরবর্তী" চাপলেই ধাপে ধাপে পরামর্শ ও লাভের হিসাব পাবেন।',
        messageEn: 'Pick your growing season and tap Next to calculate optimal inputs and expected profit.',
        gesture: 'cheer',
        mood: 'happy',
        tabletMode: 'chart',
      },
    ],
  },
  supplies: {
    tabId: 'supplies',
    titleBn: 'খরচ ও লাভ-ক্ষতি হিসাব',
    titleEn: 'Profit Calculator',
    introBn: 'এখানে বীজ, সার, কীটনাশক, সেচ ও শ্রমিকের খরচ লিখে রাখলে মোট খরচ ও লাভ-ক্ষতির হিসাব স্বয়ংক্রিয়ভাবে বের হয়।',
    introEn: 'Log seed, fertilizer, irrigation, and labor expenses here to automatically calculate profit or loss.',
    introGesture: 'showTablet',
    introMood: 'happy',
    introTablet: 'chart',
    steps: [
      {
        id: 'supplies-summary',
        targetSelector: '#tour-supplies-summary-bar',
        chapterBn: 'মোট হিসাব',
        chapterEn: 'Summary Bar',
        messageBn: 'এখানে এক নজরে আপনার মোট উপকরণ খরচ, ফসল বিক্রির আয় ও নিট লাভ বা ক্ষতি দেখতে পাবেন।',
        messageEn: 'See your total input cost, crop sales revenue, and net profit or loss live at a glance.',
        gesture: 'showTablet',
        mood: 'happy',
        tabletMode: 'chart',
      },
      {
        id: 'supplies-tabs',
        targetSelector: '#tour-supplies-tabs-bar',
        chapterBn: 'খরচ ও বিক্রি ট্যাব',
        chapterEn: 'Expenses & Sales',
        messageBn: 'প্রথম ট্যাবে সার-বীজ-সেচের খরচ যোগ করুন এবং দ্বিতীয় ট্যাবে ফসল বিক্রির আয় বসিয়ে লাভ-ক্ষতি হিসাব করুন।',
        messageEn: 'Switch between logging input expenses and entering harvest sales revenue.',
        gesture: 'point',
        mood: 'calm',
        tabletMode: 'home',
      },
      {
        id: 'supplies-form',
        targetSelector: '#tour-supplies-form-card',
        chapterBn: 'খরচ যোগ করুন',
        chapterEn: 'Add Expenses',
        messageBn: 'উপকরণের ধরন বেছে নাম, পরিমাণ ও টাকা লিখে "তালিকায় খরচ যোগ করুন" চাপলেই ক্লাউডে সেভ হয়ে যাবে।',
        messageEn: 'Pick a category, enter item details and cost, and save it straight to your cloud tracker.',
        gesture: 'readTablet',
        mood: 'happy',
        tabletMode: 'chart',
      },
    ],
  },
  profile: {
    tabId: 'profile',
    titleBn: 'কৃষক প্রোফাইল',
    titleEn: 'Farmer Profile',
    introBn: 'এখানে আপনার নাম, জেলা, জমির পরিমাণ ও প্রিয় ফসলগুলো দেখতে ও পরিবর্তন করতে পারবেন।',
    introEn: 'View and edit your farmer profile, district, land size, and saved farm details here.',
    introGesture: 'salam',
    introMood: 'happy',
    introTablet: 'home',
    steps: [
      {
        id: 'profile-info',
        targetSelector: '#tour-profile-header-card',
        chapterBn: 'আপনার তথ্য',
        chapterEn: 'Account Info',
        messageBn: 'আপনার ছবি, জেলা ও জমির পরিমাণ সঠিক রাখলে হোম ড্যাশবোর্ডে আরও নির্ভুল আবহাওয়া ও পরামর্শ পাবেন।',
        messageEn: 'Keeping your photo, district, and land size accurate ensures tailored local weather and advice.',
        gesture: 'point',
        mood: 'happy',
        tabletMode: 'home',
      },
      {
        id: 'profile-health',
        targetSelector: '#tour-profile-health-card',
        chapterBn: 'খামার পাসবুক',
        chapterEn: 'Farm Passbook',
        messageBn: 'এখানে গাছের সতেজতা (NDVI), মাটির আর্দ্রতা, আর্থিক সারসংক্ষেপ ও সরকারি কৃষি হটলাইন ১৬১২৩ একসাথে পাবেন।',
        messageEn: 'Track canopy vigor (NDVI), soil moisture, seasonal financial snapshot, and Govt. hotline 16123 here.',
        gesture: 'showTablet',
        mood: 'calm',
        tabletMode: 'chart',
      },
      {
        id: 'profile-plots',
        targetSelector: '#tour-profile-plots-card',
        chapterBn: 'নিবন্ধিত জমি',
        chapterEn: 'Registered Plots',
        messageBn: 'আপনার ফসলি জমি ও প্লটের তথ্য এখান থেকে দেখুন এবং "জমি সম্পাদনা" বাটনে ক্লিক করে আপডেট করুন।',
        messageEn: 'Review your registered plots and tap Manage Land to update your farm records.',
        gesture: 'readTablet',
        mood: 'calm',
        tabletMode: 'home',
      },
    ],
  },
};

const toBnDigits = (val: number | string) =>
  String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
  bottom: number;
  right: number;
}

interface RonguGuideOverlayProps {
  isOpen: boolean;
  currentTab?: string;
  language: Language;
  farmerName?: string;
  districtName?: string;
  tempC?: number;
  showGreetingBubble?: boolean;
  isSuppressed?: boolean;
  onDismissGreetingBubble?: () => void;
  onStartTour?: () => void;
  onOpenChat?: () => void;
  onClose: () => void;
  onComplete?: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const RonguGuideOverlay: React.FC<RonguGuideOverlayProps> = ({
  isOpen,
  currentTab = 'home',
  language,
  farmerName,
  districtName,
  tempC,
  showGreetingBubble = false,
  isSuppressed = false,
  onDismissGreetingBubble,
  onStartTour,
  onOpenChat,
  onClose,
  onComplete,
  onNavigateTab,
}) => {
  const isBn = language === 'bn';
  const activeGuide = SECTION_GUIDES[currentTab] || SECTION_GUIDES.home;
  const tourSteps = activeGuide.steps;

  const [stepIndex, setStepIndex] = useState(0);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [targetRect, setTargetRect] = useState<RectBox | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  // Free-roaming Rongu state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<RonguController | null>(null);
  const [isWebGLReady, setIsWebGLReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isHidden, setIsHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('krishi_rongu_hidden') === 'true';
    } catch {
      return false;
    }
  });
  const [pokeBubbleOpen, setPokeBubbleOpen] = useState(false);
  const [sectionBubbleOpen, setSectionBubbleOpen] = useState(false);
  const [draggedDuringTour, setDraggedDuringTour] = useState(false);
  const prevTabRef = useRef<string>(currentTab);

  const isMobile = viewport.w < 640;
  const dockW = isMobile ? 116 : 196;
  const dockH = isMobile ? 146 : 244;

  const getDefaultFreePos = useCallback((vw: number, vh: number) => {
    const mobile = vw < 640;
    const w = mobile ? 116 : 196;
    const h = mobile ? 146 : 244;
    return {
      x: mobile ? 4 : 16,
      y: Math.max(64, vh - h - (mobile ? 74 : 16)),
      w,
    };
  }, []);

  const clampFreePos = useCallback(
    (x: number, y: number, vw = viewport.w, vh = viewport.h) => {
      const mobile = vw < 640;
      const w = mobile ? 116 : 196;
      const h = mobile ? 146 : 244;
      return {
        x: clamp(x, -10, Math.max(-10, vw - w + 10)),
        y: clamp(y, 56, Math.max(56, vh - h - (mobile ? 68 : 8))),
      };
    },
    [viewport.h, viewport.w]
  );

  const [freePos, setFreePos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 16, y: 520 };
    const def = getDefaultFreePos(window.innerWidth, window.innerHeight);
    return { x: def.x, y: def.y };
  });
  const [tourManualPos, setTourManualPos] = useState<{ x: number; y: number } | null>(null);

  const freePosRef = useRef(freePos);
  freePosRef.current = freePos;
  const tourManualPosRef = useRef(tourManualPos);
  tourManualPosRef.current = tourManualPos;
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const isHiddenRef = useRef(isHidden);
  isHiddenRef.current = isHidden;
  const dragOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const chaptersRef = useRef<HTMLDivElement>(null);

  const currentStep = tourSteps[stepIndex] || tourSteps[0];
  const totalSteps = tourSteps.length;
  const isLastStep = stepIndex === totalSteps - 1;

  // Keep viewport tracked & freePos clamped on resize
  useEffect(() => {
    const onResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport({ w: vw, h: vh });
      setFreePos((prev) => clampFreePos(prev.x, prev.y, vw, vh));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampFreePos]);

  // If tour starts while Rongu was tucked away, wake him up automatically
  useEffect(() => {
    if (isOpen && isHidden) {
      setIsHidden(false);
      try {
        localStorage.removeItem('krishi_rongu_hidden');
      } catch {}
    }
  }, [isOpen, isHidden]);

  const measureTarget = useCallback(() => {
    if (!isOpen) return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });

    if (!currentStep.targetSelector) {
      setTargetRect(null);
      return;
    }

    let el: HTMLElement | null = null;
    try {
      el = document.querySelector(currentStep.targetSelector) as HTMLElement | null;
    } catch {
      el = null;
    }
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setTargetRect(null);
      return;
    }
    const pad = 6;
    setTargetRect({
      top: Math.max(4, r.top - pad),
      left: Math.max(4, r.left - pad),
      width: Math.min(window.innerWidth - 8, r.width + pad * 2),
      height: r.height + pad * 2,
      bottom: Math.min(window.innerHeight - 4, r.bottom + pad),
      right: Math.min(window.innerWidth - 4, r.right + pad),
    });
  }, [isOpen, currentStep.targetSelector]);

  // Reset step whenever tour opens or section changes
  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
      setChaptersOpen(false);
      setPokeBubbleOpen(false);
      setSectionBubbleOpen(false);
      setDraggedDuringTour(false);
      setTourManualPos(null);
    }
  }, [isOpen, currentTab]);

  // When the user switches sections, have Rongu introduce what that section is!
  useEffect(() => {
    if (prevTabRef.current === currentTab) return;
    prevTabRef.current = currentTab;

    if (isOpen || isHidden || isSuppressed) return;

    const guide = SECTION_GUIDES[currentTab] || SECTION_GUIDES.home;
    setPokeBubbleOpen(false);
    setSectionBubbleOpen(true);

    const ctrl = controllerRef.current;
    if (ctrl && isWebGLReady) {
      ctrl.setTablet(guide.introTablet || 'home', {
        title: isBn ? guide.titleBn : guide.titleEn,
      });
      if (guide.introMood) ctrl.mood(guide.introMood);
      ctrl.gesture(guide.introGesture || 'wave');
      ctrl.say(isBn ? guide.introBn : guide.introEn, { seconds: 4.5 });
    }
  }, [currentTab, isOpen, isHidden, isSuppressed, isWebGLReady, isBn]);

  useEffect(() => {
    if (!isOpen) return;
    setDraggedDuringTour(false);
    setTourManualPos(null);

    if (currentStep.targetSelector) {
      try {
        const el = document.querySelector(currentStep.targetSelector) as HTMLElement | null;
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      } catch {}
    }

    const t1 = window.setTimeout(measureTarget, 80);
    const t2 = window.setTimeout(measureTarget, 360);
    const t3 = window.setTimeout(measureTarget, 650);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [isOpen, currentTab, stepIndex, currentStep.targetSelector, measureTarget]);

  const handleNext = useCallback(() => {
    setChaptersOpen(false);
    if (isLastStep) {
      onComplete?.();
      onClose();
    } else {
      setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1));
    }
  }, [isLastStep, onComplete, onClose, totalSteps]);

  const handlePrev = useCallback(() => {
    setChaptersOpen(false);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (chaptersOpen) setChaptersOpen(false);
        else onClose();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, chaptersOpen, onClose, handleNext, handlePrev]);

  // Compute Tour bubble + Rongu coordinates when tour is open
  const tourLayout = (() => {
    if (!isOpen) return null;
    const cardEstH = 275;
    const bubbleW = Math.min(430, Math.max(220, viewport.w - dockW - (isMobile ? 20 : 40)));
    const groupW = bubbleW + dockW - 22;
    const groupLeft = clamp((viewport.w - groupW) / 2, 10, Math.max(10, viewport.w - groupW - 10));

    const placeBelow = targetRect && viewport.h - targetRect.bottom >= cardEstH + 22;
    const placeAbove = targetRect && !placeBelow && targetRect.top >= cardEstH + 22;

    let bubbleTop = Math.max(66, Math.round((viewport.h - cardEstH) / 2));
    if (placeBelow && targetRect) {
      bubbleTop = Math.min(viewport.h - cardEstH - 16, targetRect.bottom + 14);
    } else if (placeAbove && targetRect) {
      bubbleTop = Math.max(64, targetRect.top - cardEstH - 14);
    } else if (targetRect) {
      // Tall target: dock bubble near the bottom edge so the highlighted UI stays visible above it
      bubbleTop = Math.max(66, viewport.h - cardEstH - 20);
    }

    const ronguX = clamp(groupLeft + bubbleW - 18, -10, viewport.w - dockW + 10);
    const ronguY = clamp(bubbleTop + cardEstH - dockH + 14, 56, viewport.h - dockH - 8);

    return { bubbleW, bubbleLeft: groupLeft, bubbleTop, ronguX, ronguY };
  })();

  const activeDockPos = (() => {
    if (isOpen && tourLayout) {
      if (draggedDuringTour && tourManualPos) return tourManualPos;
      return { x: tourLayout.ronguX, y: tourLayout.ronguY };
    }
    return freePos;
  })();

  const activeDockPosRef = useRef(activeDockPos);
  activeDockPosRef.current = activeDockPos;

  // Mount ONE persistent free-roaming 3D WebGL Rongu canvas with passThrough + carry
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    const unsubs: Array<() => void> = [];

    (async () => {
      try {
        const mod = await loadRonguModule();
        if (disposed || !canvasRef.current) return;

        const coarse =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(pointer: coarse)').matches;
        const smallViewport =
          typeof window !== 'undefined' && window.innerWidth < 640;
        const mobilePerf = Boolean(coarse || smallViewport);

        const ctrl = await mod.createRongu(canvasRef.current, {
          framing: 'dock',
          interactive: true,
          passThrough: true,
          carry: true,
          followPointer: !coarse,
          lookAtViewer: true,
          shadows: !mobilePerf,
          maxPixelRatio: mobilePerf ? 1.25 : 2,
          quality: mobilePerf ? 0.62 : 0.9,
          restYaw: -0.52,
        });

        if (disposed) {
          ctrl.destroy();
          return;
        }

        controllerRef.current = ctrl;
        ctrl.setFrameRate(mobilePerf ? 24 : 45);
        ctrl.setTablet('home', { title: 'Krishi Guide' });
        ctrl.gesture('wave');
        setIsWebGLReady(true);
        window.requestAnimationFrame(() => {
          if (disposed || !canvasRef.current) return;
          const rect = canvasRef.current.getBoundingClientRect();
          if (rect.width > 10 && rect.height > 10) {
            try {
              publishRonguPortrait(ctrl.portrait(96));
            } catch {}
          }
        });

        unsubs.push(
          ctrl.on('carry-start', () => {
            setIsDragging(true);
            dragOriginRef.current = { ...activeDockPosRef.current };
          }),
          ctrl.on('carry', (payload) => {
            const p = payload as { dx?: number; dy?: number } | undefined;
            if (!p) return;
            const next = clampFreePos(
              dragOriginRef.current.x + (p.dx || 0),
              dragOriginRef.current.y + (p.dy || 0)
            );
            if (isOpenRef.current) {
              setDraggedDuringTour(true);
              setTourManualPos(next);
            } else {
              setFreePos(next);
            }
          }),
          ctrl.on('carry-end', () => {
            setIsDragging(false);
          }),
          ctrl.on('poke', (kind) => {
            if (isOpenRef.current || isHiddenRef.current) return;
            if (kind === 'pet' || kind === 'backflip') return;
            setSectionBubbleOpen(false);
            setPokeBubbleOpen((v) => !v);
          })
        );
      } catch {
        if (!disposed) setWebglFailed(true);
      }
    })();

    return () => {
      disposed = true;
      setIsWebGLReady(false);
      for (const off of unsubs) off();
      if (controllerRef.current) {
        controllerRef.current.destroy();
        controllerRef.current = null;
      }
    };
  }, [clampFreePos]);

  // Pause WebGL + hide canvas when suppressed by full-screen modal or user-hidden
  const shouldHideCanvas = isSuppressed || (isHidden && !isOpen);
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (shouldHideCanvas) {
      ctrl.pause();
    } else {
      ctrl.resume();
    }
  }, [shouldHideCanvas]);

  // Dynamically boost FPS during active tour/drag, and keep idle light on mobile
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    const coarse =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;
    const mobilePerf = Boolean(coarse || isMobile);
    if (isOpen || isDragging || pokeBubbleOpen || sectionBubbleOpen) {
      ctrl.setFrameRate(mobilePerf ? 36 : 60);
    } else {
      ctrl.setFrameRate(mobilePerf ? 24 : 45);
    }
  }, [isMobile, isOpen, isDragging, pokeBubbleOpen, sectionBubbleOpen]);

  // Personalized Step 1 greeting on Home if farmer name is known
  const messageText = (() => {
    if (currentTab === 'home' && stepIndex === 0 && farmerName) {
      return isBn
        ? `আসসালামু আলাইকুম, ${farmerName}! আমি রঙ্গু। এখানে আপনার জেলার আজকের তাপমাত্রা, আর্দ্রতা, বৃষ্টির সম্ভাবনা ও জমির তথ্য এক নজরে দেখতে পাবেন।`
        : `Assalamu Alaikum, ${farmerName}! I am Rongu. Here you can see today’s temperature, humidity, rain chance, and farm area at a glance.`;
    }
    return isBn ? currentStep.messageBn : currentStep.messageEn;
  })();

  // Trigger expressive gesture + speech + tablet screen on tour step changes
  useEffect(() => {
    const ctrl = controllerRef.current;
    if (!ctrl || !isWebGLReady || !isOpen) return;

    ctrl.setTablet(currentStep.tabletMode || 'home', {
      title: isBn ? activeGuide.titleBn : activeGuide.titleEn,
    });
    if (currentStep.mood) ctrl.mood(currentStep.mood);
    if (currentStep.gesture) ctrl.gesture(currentStep.gesture);
    ctrl.say(messageText);
  }, [isOpen, stepIndex, isWebGLReady, currentStep, messageText, isBn, activeGuide]);

  // Auto-hide free/section bubble after timeout unless hovered
  const freeBubbleVisible =
    !isOpen &&
    !isHidden &&
    !isSuppressed &&
    (pokeBubbleOpen || sectionBubbleOpen || showGreetingBubble);
  const bubbleHoveredRef = useRef(false);

  useEffect(() => {
    if (!freeBubbleVisible) return;
    const delay = sectionBubbleOpen && !pokeBubbleOpen ? 7500 : 11000;
    const t = window.setInterval(() => {
      if (!bubbleHoveredRef.current) {
        setPokeBubbleOpen(false);
        setSectionBubbleOpen(false);
        onDismissGreetingBubble?.();
      }
    }, delay);
    return () => window.clearInterval(t);
  }, [freeBubbleVisible, sectionBubbleOpen, pokeBubbleOpen, onDismissGreetingBubble]);

  const handleHideRongu = useCallback(() => {
    setPokeBubbleOpen(false);
    setSectionBubbleOpen(false);
    onDismissGreetingBubble?.();
    const ctrl = controllerRef.current;
    if (ctrl) {
      ctrl.say(isBn ? 'মাটির নিচে যাচ্ছি, দরকার হলে ডাকবেন!' : 'Going underground—call me anytime!', {
        seconds: 1.6,
      });
      ctrl.dive({ splash: 'soil', stay: true }).then(() => {
        setIsHidden(true);
        try {
          localStorage.setItem('krishi_rongu_hidden', 'true');
        } catch {}
      });
    } else {
      setIsHidden(true);
    }
  }, [isBn, onDismissGreetingBubble]);

  const handleSummonRongu = useCallback(() => {
    setIsHidden(false);
    try {
      localStorage.removeItem('krishi_rongu_hidden');
    } catch {}
    const ctrl = controllerRef.current;
    if (ctrl) {
      ctrl.resume();
      ctrl.act('emerge', { splash: 'soil' }).then(() => {
        ctrl.gesture('wave');
        ctrl.say(isBn ? 'এই যে, ফিরে এসেছি!' : 'Here I am again!', { seconds: 2.2 });
      });
    }
  }, [isBn]);

  const stepCounterText = isBn
    ? `${toBnDigits(stepIndex + 1)}/${toBnDigits(totalSteps)} · ${activeGuide.titleBn} — ${currentStep.chapterBn}`
    : `${stepIndex + 1}/${totalSteps} · ${activeGuide.titleEn} — ${currentStep.chapterEn}`;

  // Free bubble anchor computed relative to Rongu's current free position
  const freeBubbleStyle = (() => {
    if (!freeBubbleVisible) return undefined;
    const bw = Math.min(296, viewport.w - 24);
    const bh = 180;
    const centerX = activeDockPos.x + dockW / 2;
    const left = clamp(centerX - bw / 2, 12, viewport.w - bw - 12);
    const placeAbove = activeDockPos.y >= bh + 66;
    const top = placeAbove
      ? Math.max(64, activeDockPos.y - bh + 18)
      : Math.min(viewport.h - bh - 16, activeDockPos.y + dockH - 12);
    return { left, top, width: bw };
  })();

  const allGuideTabs = Object.values(SECTION_GUIDES);

  return (
    <>
      {/* 1. TOUR SPOTLIGHT + SPEECH BUBBLE OVERLAY (WORKS IN EVERY SECTION) */}
      {isOpen && tourLayout && (
        <div
          className="fixed inset-0 z-[70] pointer-events-none"
          role="dialog"
          aria-modal="true"
          data-rongu-dialog="true"
          aria-label={isBn ? 'রঙ্গু পোর্টাল গাইড' : 'Rongu Portal Guide'}
        >
          {targetRect ? (
            <div
              className="fixed rounded-[24px] ring-2 ring-[#BFE84C] transition-all duration-300 ease-out pointer-events-none"
              style={{
                top: targetRect.top,
                left: targetRect.left,
                width: targetRect.width,
                height: targetRect.height,
                boxShadow: '0 0 0 9999px rgba(4, 18, 13, 0.62)',
              }}
              aria-hidden="true"
            />
          ) : (
            <div
              className="fixed inset-0 bg-[#04120D]/45 pointer-events-none transition-opacity"
              aria-hidden="true"
            />
          )}

          {/* Click blocker behind bubble during tour */}
          <div
            className="fixed inset-0 pointer-events-auto"
            onClick={() => {
              if (chaptersOpen) setChaptersOpen(false);
            }}
            aria-hidden="true"
          />

          {/* Tour Speech Bubble Card */}
          <div
            style={{
              top: tourLayout.bubbleTop,
              left: tourLayout.bubbleLeft,
              width: tourLayout.bubbleW,
            }}
            className="fixed z-[72] pointer-events-auto transition-all duration-300 ease-out"
          >
            <div className="relative rounded-[24px] bg-[#F7F2E8] dark:bg-[#0D281D] text-slate-900 dark:text-slate-100 border border-[#E6DEC8] dark:border-emerald-400/25 shadow-[0_24px_56px_-12px_rgba(3,16,11,0.55)] p-4 sm:p-6">
              <div
                className="hidden sm:block absolute -right-2 top-10 w-4 h-4 rotate-45 bg-[#F7F2E8] dark:bg-[#0D281D] border-t border-r border-[#E6DEC8] dark:border-emerald-400/25 pointer-events-none"
                aria-hidden="true"
              />

              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs sm:text-[13px] font-extrabold tracking-tight text-[#0E4A45] dark:text-[#BFE84C] truncate">
                  {stepCounterText}
                </span>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isBn ? 'গাইড বন্ধ করুন' : 'Close guide'}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[14px] sm:text-[16px] leading-[1.6] font-medium text-slate-800 dark:text-slate-100 min-h-[54px]">
                {messageText}
              </p>

              {currentStep.actionTab && (onNavigateTab || currentStep.actionTab === '__open_chat__') && (
                <div className="mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const tab = currentStep.actionTab!;
                      onClose();
                      if (tab === '__open_chat__') {
                        onOpenChat?.();
                      } else {
                        onNavigateTab?.(tab);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0E4A45] dark:text-[#BFE84C] hover:underline cursor-pointer"
                  >
                    <span>{isBn ? currentStep.actionLabelBn : currentStep.actionLabelEn}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              )}

              {chaptersOpen && (
                <div
                  ref={chaptersRef}
                  className="mt-3 p-2.5 rounded-2xl bg-white/85 dark:bg-black/35 border border-[#DFD5BE] dark:border-white/12 space-y-2.5 shadow-sm max-h-56 overflow-y-auto"
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 mb-1">
                      {isBn ? `${activeGuide.titleBn}-এর ধাপসমূহ` : `${activeGuide.titleEn} Steps`}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {tourSteps.map((st, idx) => {
                        const active = idx === stepIndex;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setStepIndex(idx);
                              setChaptersOpen(false);
                            }}
                            className={`text-left px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer truncate ${
                              active
                                ? 'bg-[#0B4643] text-white dark:bg-[#BFE84C] dark:text-slate-950'
                                : 'text-slate-700 dark:text-slate-200 hover:bg-[#EDE5D3] dark:hover:bg-white/10'
                            }`}
                          >
                            <span className="font-mono-tabular opacity-75">
                              {isBn ? toBnDigits(idx + 1) : idx + 1}.
                            </span>
                            <span className="truncate">{isBn ? st.chapterBn : st.chapterEn}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {onNavigateTab && (
                    <div className="pt-2 border-t border-[#E6DEC8] dark:border-white/10">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 mb-1">
                        {isBn ? 'অন্যান্য সেকশনের গাইড' : 'Other Section Guides'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {allGuideTabs.map((sec) => {
                          const isCurrent = sec.tabId === activeGuide.tabId;
                          return (
                            <button
                              key={sec.tabId}
                              type="button"
                              onClick={() => {
                                setChaptersOpen(false);
                                if (!isCurrent) {
                                  onNavigateTab(sec.tabId);
                                }
                              }}
                              className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-[#0B4643]/15 dark:bg-[#BFE84C]/20 text-[#0B4643] dark:text-[#BFE84C]'
                                  : 'bg-[#F2ECE0] dark:bg-white/8 text-slate-700 dark:text-slate-200 hover:bg-[#E5DEC9] dark:hover:bg-white/15'
                              }`}
                            >
                              {isBn ? sec.titleBn : sec.titleEn}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setChaptersOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                      chaptersOpen
                        ? 'bg-[#E5DEC9] dark:bg-white/15 text-[#0B4643] dark:text-[#BFE84C]'
                        : 'text-[#0E4A45] dark:text-[#BFE84C] hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <ListOrdered className="w-4 h-4 shrink-0" />
                    <span>{isBn ? 'সব সেকশন' : 'Sections'}</span>
                  </button>

                  {stepIndex > 0 && (
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label={isBn ? 'আগের ধাপ' : 'Previous step'}
                      title={isBn ? 'আগের ধাপ' : 'Previous'}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-full bg-[#0B4643] hover:bg-[#083835] dark:bg-[#BFE84C] dark:hover:bg-[#d1f36b] text-white dark:text-slate-950 text-xs sm:text-sm font-extrabold shadow-md active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {isLastStep
                      ? isBn
                        ? 'বুঝেছি'
                        : 'Got it'
                      : isBn
                      ? 'পরের ধাপ'
                      : 'Next'}
                  </span>
                  {isLastStep ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="mt-4 flex gap-1.5" aria-hidden="true">
                {tourSteps.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStepIndex(idx)}
                    aria-label={`${idx + 1}`}
                    className={`flex-1 h-1.5 rounded-full transition-all cursor-pointer ${
                      idx <= stepIndex
                        ? 'bg-[#0B4643] dark:bg-[#BFE84C]'
                        : 'bg-[#E2DAC6] dark:bg-white/15 hover:bg-[#CFC4AB]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. CONTEXT-AWARE FREE-MODE BUBBLE (EXPLAINS CURRENT SECTION ON TAB SWITCH OR CLICK) */}
      {freeBubbleVisible && freeBubbleStyle && (
        <div
          style={freeBubbleStyle}
          onMouseEnter={() => {
            bubbleHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            bubbleHoveredRef.current = false;
          }}
          className="fixed z-[39] pointer-events-auto rounded-2xl bg-[#F7F2E8]/98 dark:bg-[#0D281D]/98 text-slate-900 dark:text-slate-100 border border-[#DFD5BE] dark:border-emerald-400/30 shadow-[0_18px_40px_-10px_rgba(3,16,11,0.42)] p-3.5 animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <button
            type="button"
            onClick={() => {
              setPokeBubbleOpen(false);
              setSectionBubbleOpen(false);
              onDismissGreetingBubble?.();
            }}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <p className="text-[11px] font-black text-[#0B4643] dark:text-[#BFE84C] mb-1 pr-5 truncate">
            {isBn ? `রঙ্গু · ${activeGuide.titleBn}` : `Rongu · ${activeGuide.titleEn}`}
          </p>
          <p className="text-xs leading-relaxed font-medium text-slate-800 dark:text-slate-200 pr-2">
            {isBn ? activeGuide.introBn : activeGuide.introEn}
            {pokeBubbleOpen && currentTab === 'home' && districtName && tempC !== undefined && (
              <span className="block mt-1 text-[11px] text-slate-600 dark:text-emerald-200/80">
                {isBn
                  ? `${districtName} (${toBnDigits(tempC)}°C)`
                  : `${districtName} (${tempC}°C)`}
              </span>
            )}
          </p>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {onStartTour && (
              <button
                type="button"
                onClick={() => {
                  setPokeBubbleOpen(false);
                  setSectionBubbleOpen(false);
                  onStartTour();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0B4643] dark:bg-[#BFE84C] text-white dark:text-slate-950 text-[11px] font-extrabold shadow-sm hover:brightness-110 transition-all cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{isBn ? 'বিস্তারিত গাইড' : 'Guide Me'}</span>
              </button>
            )}
            {onOpenChat && (
              <button
                type="button"
                onClick={() => {
                  setPokeBubbleOpen(false);
                  setSectionBubbleOpen(false);
                  onOpenChat();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 dark:bg-white/10 text-[#0B5334] dark:text-emerald-300 border border-[#DFD5BE] dark:border-white/15 text-[11px] font-extrabold hover:brightness-105 transition-all cursor-pointer"
              >
                <span>{isBn ? 'এআই চ্যাট' : 'Ask AI'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              onClick={handleHideRongu}
              title={isBn ? 'রঙ্গুকে লুকান' : 'Hide Rongu'}
              className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white cursor-pointer"
            >
              <EyeOff className="w-3 h-3" />
              <span>{isBn ? 'লুকান' : 'Hide'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. PERSISTENT FREE-ROAMING 3D RONGU DOCK (PASS-THROUGH CANVAS + DRAG-CARRY ANYWHERE) */}
      {!webglFailed && (
        <div
          style={{
            display: shouldHideCanvas ? 'none' : 'block',
            width: dockW,
            height: dockH,
            transform: `translate3d(${activeDockPos.x.toFixed(1)}px, ${activeDockPos.y.toFixed(1)}px, 0)`,
            transition: isDragging
              ? 'none'
              : 'transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`fixed top-0 left-0 pointer-events-none select-none ${
            isOpen ? 'z-[74]' : 'z-[38]'
          }`}
        >
          <canvas
            ref={canvasRef}
            aria-label={isBn ? 'রঙ্গু - মুক্ত কৃষি সহচর' : 'Rongu - Free Companion'}
            className={`w-full h-full block transition-opacity duration-300 ${
              isWebGLReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      )}

      {/* 4. SUMMON PILL WHEN USER HIDES RONGU */}
      {isHidden && !isOpen && !isSuppressed && (
        <button
          type="button"
          onClick={handleSummonRongu}
          className="fixed left-3 sm:left-5 bottom-[78px] sm:bottom-6 z-[38] inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F7F2E8] dark:bg-[#0D281D] text-[#0B4643] dark:text-[#BFE84C] border border-[#DFD5BE] dark:border-[#BFE84C]/35 shadow-lg hover:brightness-105 active:scale-95 transition-all cursor-pointer"
          aria-label={isBn ? 'রঙ্গুকে ডাকুন' : 'Call Rongu'}
        >
          <RonguAvatar alt="Rongu" className="w-6 h-6 object-contain shrink-0" />
          <span className="text-xs font-extrabold whitespace-nowrap">
            {isBn ? 'রঙ্গুকে ডাকুন' : 'Call Rongu'}
          </span>
        </button>
      )}
    </>
  );
};
