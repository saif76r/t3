import React, { useState, useEffect, useMemo } from 'react';
import {
  Sprout,
  FlaskConical,
  Bug,
  ChevronRight,
  Plus,
  Check,
  Sparkles,
  CloudRain,
  Sun,
  ArrowUpRight,
  Trash2,
  Heart,
} from 'lucide-react';
import { Language, FarmerUser } from '../types';
import { AgronomicDailyCard, getCropImage } from '../utils/agronomicEngine';
import { LiveWeatherPayload } from '../utils/weatherClient';
import { DistrictWeatherInfo } from '../data/weatherData';
import { getDistrictNameBn } from '../data/bangladeshAgriData';

const toBnDigits = (val: number | string) =>
  String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

/* -------------------------------------------------------------------------- */
/* 1. TODAY'S AI SUGGESTION CARD (Center Screen Motif)                        */
/* -------------------------------------------------------------------------- */
interface TodaysAiSuggestionCardProps {
  language: Language;
  weather: DistrictWeatherInfo;
  district: string;
  onNavigateTab: (tab: string) => void;
  onOpenChat: (topic?: string) => void;
}

export const TodaysAiSuggestionCard: React.FC<TodaysAiSuggestionCardProps> = ({
  language,
  weather,
  district,
  onNavigateTab,
  onOpenChat,
}) => {
  const isBn = language === 'bn';
  const districtLabel = isBn ? getDistrictNameBn(district) : district;

  const suggestions = [
    {
      id: 'plant',
      icon: Sprout,
      title: isBn ? 'বীজ বপন ও রোপণ সময়' : 'Plant Seeds',
      subtitle:
        weather.rainChance >= 50
          ? isBn
            ? `${districtLabel}-এ বৃষ্টির সম্ভাবনা (${toBnDigits(weather.rainChance)}%), নিষ্কাশন যাচাই করুন`
            : `Rain expected (${weather.rainChance}%), verify field drainage first`
          : isBn
          ? `${districtLabel}-এ (${toBnDigits(weather.temp)}°C) রোপণ ও পরিচর্যার উপযুক্ত আবহাওয়া`
          : `Favorable ${weather.temp}°C climate for sowing & transplanting`,
      onClick: () => onNavigateTab('planting'),
    },
    {
      id: 'fertilize',
      icon: FlaskConical,
      title: isBn ? 'সুষম সার ও মাটি যত্ন' : 'Fertilize Plant',
      subtitle:
        weather.rainChance >= 45
          ? isBn
            ? 'বৃষ্টির ঝুঁকি থাকায় আজ ইউরিয়া উপরিপ্রয়োগ স্থগিত রাখুন'
            : 'Hold Urea top-dressing until rain passes'
          : isBn
          ? 'BARC সুষম NPK মাত্রা অনুযায়ী মাটির স্বাস্থ্য যাচাই করুন'
          : 'NPK-19 & BARC soil nutrient check recommended',
      onClick: () => onNavigateTab('soil'),
    },
    {
      id: 'pest',
      icon: Bug,
      title: isBn ? 'পোকা ও পাতার রোগ পরীক্ষা' : 'Check Pest & Disease',
      subtitle:
        weather.humidity >= 75
          ? isBn
            ? `উচ্চ আর্দ্রতা (${toBnDigits(weather.humidity)}%) — পাতায় ব্লাস্ট/ধসা স্ক্যান করুন`
            : `High humidity (${weather.humidity}%) — pest & fungal risk detected`
          : isBn
          ? 'এআই ক্যামেরায় পাতার ছবি তুলে তাৎক্ষণিক রোগ পরীক্ষা করুন'
          : 'Scan crop leaves to confirm zero early blight spots',
      onClick: () => onNavigateTab('scan'),
    },
  ];

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
            {isBn ? 'আজকের এআই পরামর্শ' : "Today's AI Suggestion"}
          </h2>
          <p className="text-xs text-slate-600 dark:text-emerald-100/70 truncate">
            {isBn
              ? `${districtLabel} · লাইভ আবহাওয়াভিত্তিক করণীয়`
              : `${districtLabel} · Live climate-tuned field actions`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenChat()}
          title={isBn ? 'এআই কৃষিবিদের সাথে কথা বলুন' : 'Ask AI Agronomist'}
          aria-label={isBn ? 'এআই কৃষিবিদের সাথে কথা বলুন' : 'Ask AI Agronomist'}
          className="w-9 h-9 rounded-full bg-emerald-500/12 dark:bg-white/10 hover:bg-emerald-500/20 dark:hover:bg-white/18 backdrop-blur-md border border-emerald-500/20 dark:border-white/15 flex items-center justify-center text-slate-800 dark:text-white transition-all active:scale-95 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2.5">
        {suggestions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="w-full glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/12 active:scale-[0.99] rounded-2xl p-3 sm:p-3.5 flex items-center justify-between gap-3 text-left transition-all duration-200 cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-emerald-500/12 dark:bg-white/10 border border-emerald-500/20 dark:border-white/15 flex items-center justify-center text-[#0B5334] dark:text-[#D8E9A8] shrink-0 group-hover:scale-105 transition-transform">
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-emerald-100/75 truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              <span className="w-8 h-8 rounded-full bg-slate-900/5 dark:bg-white/10 border border-slate-900/10 dark:border-white/15 flex items-center justify-center text-slate-600 dark:text-white/80 group-hover:translate-x-0.5 group-hover:text-emerald-800 dark:group-hover:text-[#D8E9A8] transition-all shrink-0">
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. MY CULTIVATION HUB CARD (Left Screen Motif)                             */
/* -------------------------------------------------------------------------- */
interface MyCultivationHubCardProps {
  language: Language;
  currentUser: FarmerUser;
  agronomicUpdates: AgronomicDailyCard[];
  onSelectCrop: (cropId: string) => void;
  onOpenHub: () => void;
}

export const MyCultivationHubCard: React.FC<MyCultivationHubCardProps> = ({
  language,
  currentUser,
  agronomicUpdates,
  onSelectCrop,
  onOpenHub,
}) => {
  const isBn = language === 'bn';

  const plots = useMemo(() => {
    const baseLand = parseFloat(currentUser.landSize) || 2.4;
    const rawCrops =
      currentUser.primaryCrops && currentUser.primaryCrops.length > 0
        ? currentUser.primaryCrops
        : [];

    const cards = agronomicUpdates.slice(0, 3).map((item, idx) => ({
      id: item.id,
      cropId: item.cropId || 'rice',
      image: item.image || getCropImage(item.cropId || 'rice'),
      title: isBn ? item.cropTagBn : item.cropTagEn,
      desc: isBn ? item.titleBn : item.titleEn,
      areaText: isBn
        ? `${toBnDigits((baseLand / (idx + 1)).toFixed(1))} একর`
        : `${(baseLand / (idx + 1)).toFixed(1)} ac`,
      stageText: isBn ? item.stageBn : item.stageEn,
    }));

    if (rawCrops.length > 0 && cards.length < 3) {
      rawCrops.forEach((cropKey) => {
        if (cards.length < 3 && !cards.some((c) => c.cropId === cropKey)) {
          cards.push({
            id: `user-${cropKey}`,
            cropId: cropKey,
            image: getCropImage(cropKey),
            title: cropKey.charAt(0).toUpperCase() + cropKey.slice(1),
            desc: isBn
              ? 'নিয়মিত সেচ, আগাছা দমন ও সার পর্যবেক্ষণ'
              : 'Scheduled irrigation & nutrient monitoring',
            areaText: isBn ? `${toBnDigits(baseLand.toFixed(1))} একর` : `${baseLand.toFixed(1)} ac`,
            stageText: isBn ? 'চলমান মৌসুম' : 'Active Season',
          });
        }
      });
    }

    return cards;
  }, [currentUser, agronomicUpdates, isBn]);

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
              {isBn ? 'আমার চাষাবাদ হাব' : 'My Cultivation Hub'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-emerald-100/70 truncate">
              {isBn ? 'চলমান ফসল ও মৌসুমি জমি ব্যবস্থাপনা' : 'Active crop zones & seasonal guidance'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenHub}
            title={isBn ? 'সব কৃষি সেবা দেখুন' : 'View all services'}
            className="w-9 h-9 rounded-full bg-emerald-500/12 dark:bg-white/10 hover:bg-emerald-500/20 dark:hover:bg-white/18 backdrop-blur-md border border-emerald-500/20 dark:border-white/15 flex items-center justify-center text-[#0B5334] dark:text-[#D8E9A8] transition-all cursor-pointer shrink-0"
          >
            <Sprout className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {plots.map((plot) => (
            <button
              key={plot.id}
              type="button"
              onClick={() => onSelectCrop(plot.cropId)}
              className="w-full glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/12 active:scale-[0.99] rounded-2xl p-3 flex items-center gap-3.5 text-left transition-all cursor-pointer group"
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0 border border-white/60 dark:border-white/15 bg-emerald-950">
                <img
                  src={plot.image}
                  alt={plot.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate group-hover:text-[#0B5334] dark:group-hover:text-[#D8E9A8] transition-colors">
                  {plot.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-emerald-100/75 line-clamp-2 leading-snug">
                  {plot.desc}
                </p>
                <div className="flex items-center gap-2 text-[11px] font-semibold font-mono-tabular text-slate-600 dark:text-emerald-200/80 pt-0.5 truncate">
                  <span>{plot.areaText}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{plot.stageText}</span>
                </div>
              </div>

              <ChevronRight className="w-4 h-4 text-slate-400 dark:text-white/55 group-hover:translate-x-0.5 group-hover:text-emerald-700 dark:group-hover:text-[#D8E9A8] shrink-0 transition-all" />
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenHub}
        className="w-full py-2.5 px-4 rounded-2xl bg-emerald-500/12 dark:bg-white/10 hover:bg-emerald-500/20 dark:hover:bg-white/16 backdrop-blur-md border border-emerald-500/20 dark:border-white/15 text-xs font-extrabold text-slate-900 dark:text-white tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99] whitespace-nowrap"
      >
        <span>{isBn ? 'সকল ফসল ও কৃষি টুলস দেখুন' : 'OPEN ALL CROPS & SERVICES'}</span>
        <ArrowUpRight className="w-4 h-4 text-[#0B5334] dark:text-[#BFE84C]" />
      </button>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. TODAY ACTIVITIES INTERACTIVE CHECKLIST (Top-Center Screen Motif)        */
/* -------------------------------------------------------------------------- */
interface FieldTask {
  id: string;
  label: string;
  done: boolean;
}

interface TodayActivitiesCardProps {
  language: Language;
  weather: DistrictWeatherInfo;
}

export const TodayActivitiesCard: React.FC<TodayActivitiesCardProps> = ({
  language,
  weather,
}) => {
  const isBn = language === 'bn';
  const todayKey = new Date().toISOString().split('T')[0];
  const storageKey = `krishi_today_activities_${todayKey}_${language}`;

  const defaultTasks: FieldTask[] = useMemo(
    () => [
      {
        id: 't1',
        label:
          weather.rainChance >= 45
            ? isBn
              ? 'সকাল ৮টা: জমির পানি নিষ্কাশন নালা পরিষ্কার করা'
              : 'Drain excess rainwater channels at 8:00 AM'
            : isBn
            ? 'সকাল ৮টা: ফসলের জমিতে পরিমিত সেচ দেওয়া'
            : 'Give measured water to field at 8:00 AM',
        done: true,
      },
      {
        id: 't2',
        label: isBn
          ? 'সকাল ১০টা: জৈব বালাইনাশক / নিম তেল পর্যবেক্ষণ'
          : 'Inspect leaves & apply Neem oil spray at 10:00 AM',
        done: false,
      },
      {
        id: 't3',
        label: isBn
          ? 'বেলা ১১টা: মাটির আর্দ্রতা ও আগাছা পরীক্ষা করা'
          : 'Check soil moisture & weed control at 11:00 AM',
        done: false,
      },
    ],
    [isBn, weather.rainChance]
  );

  const [tasks, setTasks] = useState<FieldTask[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return defaultTasks;
  });

  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTasks(parsed);
          return;
        }
      }
    } catch {
      // ignore
    }
    setTasks(defaultTasks);
  }, [storageKey, defaultTasks]);

  const persistTasks = (next: FieldTask[]) => {
    setTasks(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleTask = (id: string) => {
    persistTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const deleteTask = (id: string) => {
    persistTasks(tasks.filter((t) => t.id !== id));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    persistTasks([...tasks, { id: `custom-${Date.now()}`, label: trimmed, done: false }]);
    setNewTaskText('');
  };

  const completedCount = tasks.filter((t) => t.done).length;

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
          {isBn ? 'আজকের মাঠের কাজ' : 'Today Activities'}
        </h2>
        <span className="text-xs font-mono-tabular font-bold text-[#0B5334] dark:text-[#BFE84C]">
          {isBn
            ? `${toBnDigits(completedCount)}/${toBnDigits(tasks.length)} সম্পন্ন`
            : `${completedCount}/${tasks.length} Done`}
        </span>
      </div>

      <div className="space-y-2">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex items-center justify-between gap-2.5 glass-panel-subtle rounded-2xl px-3 py-2.5 group"
          >
            <button
              type="button"
              onClick={() => toggleTask(task.id)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                  task.done
                    ? 'bg-[#0B5334] dark:bg-[#BFE84C] border-[#0B5334] dark:border-[#BFE84C] text-white dark:text-slate-950'
                    : 'border-slate-400 dark:border-white/30 bg-white/60 dark:bg-white/5'
                }`}
              >
                {task.done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
              <span
                className={`text-xs sm:text-sm truncate transition-colors ${
                  task.done
                    ? 'line-through text-slate-400 dark:text-white/45'
                    : 'text-slate-800 dark:text-white/90 font-medium'
                }`}
              >
                {task.label}
              </span>
            </button>

            <button
              type="button"
              onClick={() => deleteTask(task.id)}
              aria-label="Remove task"
              className="opacity-60 hover:opacity-100 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 p-1 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={handleAddTask} className="flex items-center gap-2 pt-0.5">
        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder={isBn ? 'নতুন কাজের তালিকা লিখুন...' : 'Add field activity...'}
          className="flex-1 min-w-0 glass-input rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white"
        />
        <button
          type="submit"
          className="px-3.5 py-2 rounded-xl glass-hero-emerald text-white text-xs font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          {isBn ? 'যোগ করুন' : 'Add'}
        </button>
      </form>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. CROP HEALTH TIMELINE & LAND OVERVIEW CARD (Top-Left & Right Screens)    */
/* -------------------------------------------------------------------------- */
interface CropHealthTimelineCardProps {
  language: Language;
  currentUser: FarmerUser;
  onNavigateTab: (tab: string) => void;
}

const CROP_TIMELINES = [
  {
    id: 'rice',
    labelBn: 'আমন/বোরো ধান',
    labelEn: 'Paddy Rice',
    daysPlanted: 63,
    totalDays: 110,
    harvestProgress: 57,
    sowingProgress: 92,
  },
  {
    id: 'potato',
    labelBn: 'গোল আলু',
    labelEn: 'Potato Field',
    daysPlanted: 48,
    totalDays: 85,
    harvestProgress: 56,
    sowingProgress: 88,
  },
  {
    id: 'wheat',
    labelBn: 'বারি গম',
    labelEn: 'Wheat Zone',
    daysPlanted: 72,
    totalDays: 105,
    harvestProgress: 69,
    sowingProgress: 95,
  },
];

export const CropHealthTimelineCard: React.FC<CropHealthTimelineCardProps> = ({
  language,
  currentUser,
  onNavigateTab,
}) => {
  const isBn = language === 'bn';
  const [activeIdx, setActiveIdx] = useState(0);
  const current = CROP_TIMELINES[activeIdx];
  const daysRemaining = Math.max(0, current.totalDays - current.daysPlanted);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (current.harvestProgress / 100) * circumference;

  const landVal = parseFloat(currentUser.landSize) || 2.5;

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isBn ? 'ফসলের স্বাস্থ্য ও সময়সীমা' : 'Crop Health Timeline'}
          </h2>
          <p className="text-xs text-slate-600 dark:text-emerald-100/70">
            {isBn ? 'রোপণ থেকে ফসল কর্তন অগ্রগতি' : 'Track growth metrics for your planted field'}
          </p>
        </div>

        {/* Interactive Crop Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/5 dark:bg-white/8 backdrop-blur-md border border-slate-900/10 dark:border-white/12">
          {CROP_TIMELINES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                idx === activeIdx
                  ? 'bg-[#0B5334] dark:bg-[#BFE84C] text-white dark:text-slate-950 shadow-xs'
                  : 'text-slate-700 dark:text-white/75 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {isBn ? item.labelBn : item.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Main Ring + Stage Overview */}
      <div className="glass-panel-subtle rounded-2xl p-4 flex items-center justify-between gap-4">
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black font-mono-tabular text-slate-900 dark:text-white">
              {isBn ? `${toBnDigits(landVal)} একর` : `${landVal} Ac.`}
            </span>
            <span className="text-xs text-slate-600 dark:text-emerald-100/70 truncate">
              {isBn ? 'মোট আবাদি জমি' : 'Total Farming Land'}
            </span>
          </div>

          <p className="text-xs font-semibold text-[#0B5334] dark:text-[#BFE84C]">
            {isBn
              ? `ফসল কাটার বাকি প্রায় ${toBnDigits(daysRemaining)} দিন`
              : `To Harvest in ${daysRemaining} Days`}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-white/75 pt-1">
            <span>{isBn ? 'বীজতলা' : 'Seeding'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#0B5334] dark:text-[#BFE84C]">
              {isBn ? 'বাড়ন্ত চারা' : 'Sprout'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{isBn ? 'পরিপক্কতা' : 'Maturity'}</span>
            <span aria-hidden="true">·</span>
            <span>{isBn ? 'কর্তন' : 'Harvest'}</span>
          </div>
        </div>

        {/* Glowing Lime Circular Progress Ring */}
        <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90">
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-slate-900/10 dark:text-white/15"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="#BFE84C"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-lg font-black font-mono-tabular text-slate-900 dark:text-white leading-none">
              {isBn ? toBnDigits(current.daysPlanted) : current.daysPlanted}
            </span>
            <span className="text-[10px] font-bold text-slate-600 dark:text-emerald-100/75 mt-0.5">
              {isBn ? 'দিন' : 'Days'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom 2 Zone Progress Shortcuts */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('yield')}
          className="glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/12 rounded-2xl p-3 text-left transition-all cursor-pointer group"
        >
          <p className="text-[11px] font-bold text-slate-600 dark:text-emerald-100/70 truncate">
            {isBn ? 'ফলন ও কর্তন লক্ষ্য' : 'HARVEST PROGRESS'}
          </p>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-base font-black font-mono-tabular text-slate-900 dark:text-white">
              {isBn ? `${toBnDigits(current.harvestProgress)}%` : `${current.harvestProgress}%`}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-emerald-700 dark:group-hover:text-[#BFE84C] transition-all" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('supplies')}
          className="glass-panel-subtle hover:bg-white/80 dark:hover:bg-white/12 rounded-2xl p-3 text-left transition-all cursor-pointer group"
        >
          <p className="text-[11px] font-bold text-slate-600 dark:text-emerald-100/70 truncate">
            {isBn ? 'খরচ ও লাভ হিসাব' : 'SOWING & PROFIT'}
          </p>
          <div className="flex items-center justify-between mt-1.5">
            <span className="text-base font-black font-mono-tabular text-slate-900 dark:text-white">
              {isBn ? `${toBnDigits(current.sowingProgress)}%` : `${current.sowingProgress}%`}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-emerald-700 dark:group-hover:text-[#BFE84C] transition-all" />
          </div>
        </button>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. WEATHER ANALYSIS BAR CHART & AI INSIGHT (Top-Right & Bottom-Left)       */
/* -------------------------------------------------------------------------- */
interface WeatherAnalysisInsightCardProps {
  language: Language;
  liveWeather: LiveWeatherPayload | null;
  fallbackWeather: DistrictWeatherInfo;
  onOpenNasa: () => void;
  onOpenChat: (topic?: string) => void;
}

export const WeatherAnalysisInsightCard: React.FC<WeatherAnalysisInsightCardProps> = ({
  language,
  liveWeather,
  fallbackWeather,
  onOpenNasa,
  onOpenChat,
}) => {
  const isBn = language === 'bn';
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  const dayNamesBn = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];
  const dayNamesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const forecastBars = useMemo(() => {
    const baseDow = new Date().getDay();
    if (liveWeather?.forecast7d && liveWeather.forecast7d.length > 0) {
      return liveWeather.forecast7d.slice(0, 7).map((d, idx) => ({
        label: isBn ? dayNamesBn[d.dayOfWeekIdx] : dayNamesEn[d.dayOfWeekIdx],
        tempMax: Math.round(d.tempMax),
        tempMin: Math.round(d.tempMin),
        rainMm: Math.round(d.rainMm ?? 0),
        rainChance: Math.round(d.rainChance ?? 0),
        isPeak: idx === 0,
      }));
    }
    return [0, 1, 2, 3, 4, 5, 6].map((offset) => ({
      label: isBn ? dayNamesBn[(baseDow + offset) % 7] : dayNamesEn[(baseDow + offset) % 7],
      tempMax: fallbackWeather.temp + ((offset % 3) - 1),
      tempMin: Math.max(12, fallbackWeather.temp - 6),
      rainMm: offset === 2 ? 4 : 0,
      rainChance: fallbackWeather.rainChance,
      isPeak: offset === 0,
    }));
  }, [liveWeather, fallbackWeather, isBn]);

  const maxTempInWeek = Math.max(...forecastBars.map((d) => d.tempMax), 35);
  const activeDay = forecastBars[selectedDayIdx] || forecastBars[0];

  const recommendations = useMemo(() => {
    const items: string[] = [];
    if (activeDay.rainChance >= 45 || activeDay.rainMm >= 5) {
      items.push(
        isBn
          ? `${activeDay.label} বৃষ্টির সম্ভাবনা (${toBnDigits(activeDay.rainChance)}%) — স্প্রে ও ইউরিয়া প্রয়োগ আগেভাগে শেষ করুন`
          : `${activeDay.label} rain risk (${activeDay.rainChance}%) — pause foliar sprays and clear drainage`
      );
    } else {
      items.push(
        isBn
          ? `${activeDay.label} শুষ্ক ও অনুকূল (${toBnDigits(activeDay.tempMax)}°C) — সার ও নিড়ানির জন্য উত্তম সময়`
          : `${activeDay.label} offers clear field window (${activeDay.tempMax}°C) for fertilizing & weeding`
      );
    }

    if (activeDay.tempMax >= 33) {
      items.push(
        isBn
          ? 'দুপুরের তাপ এড়িয়ে সকাল বা বিকেলে সেচ দিয়ে মাটির আর্দ্রতা রক্ষা করুন'
          : 'Irrigate early morning or late afternoon to prevent heat stress'
      );
    } else {
      items.push(
        isBn
          ? 'মাটির রস ধরে রাখতে মাল্চিং ও নিয়মিত পাতার নিচের অংশ পর্যবেক্ষণ করুন'
          : 'Monitor soil moisture levels closely and inspect lower leaves'
      );
    }

    items.push(
      isBn
        ? `বাতাসের গতি ${toBnDigits(fallbackWeather.windSpeed)} কিমি/ঘণ্টা — নিরাপদে কীটনাশক ব্যবহার করুন`
        : `Wind speed near ${fallbackWeather.windSpeed} km/h — check drift before spraying`
    );
    return items;
  }, [activeDay, fallbackWeather.windSpeed, isBn]);

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
            {isBn ? '৭ দিনের আবহাওয়া বিশ্লেষণ' : 'Weather Analysis'}
          </h2>
          <p className="text-xs text-slate-600 dark:text-emerald-100/70">
            {isBn ? 'দৈনিক তাপমাত্রা ও বৃষ্টির তুলনামূলক গ্রাফ' : '7-day temperature & rainfall outlook'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNasa}
          className="text-xs font-bold text-[#0B5334] dark:text-[#BFE84C] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <span>{isBn ? 'পূর্ণ রিপোর্ট' : 'Full Forecast'}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Vertical Rounded Bar Chart (Cultiveq Signature Style) */}
      <div className="glass-panel-subtle rounded-2xl p-4">
        <div className="flex items-center justify-between text-xs mb-3">
          <div className="flex items-center gap-3 text-slate-700 dark:text-white/85 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-amber-500 dark:text-[#BFE84C]" />
              <span className="font-mono-tabular">
                {activeDay.label}:{' '}
                {isBn
                  ? `${toBnDigits(activeDay.tempMax)}°/${toBnDigits(activeDay.tempMin)}°C`
                  : `${activeDay.tempMax}°/${activeDay.tempMin}°C`}
              </span>
            </span>
            <span className="text-slate-400">·</span>
            <span className="inline-flex items-center gap-1 font-mono-tabular text-sky-700 dark:text-sky-300">
              <CloudRain className="w-3.5 h-3.5" />
              {isBn ? `${toBnDigits(activeDay.rainMm)} মিমি` : `${activeDay.rainMm} mm`}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-emerald-100/60 hidden sm:inline">
            {isBn ? 'দিনে ক্লিক করুন' : 'Tap any bar'}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-32 pt-2">
          {forecastBars.map((bar, idx) => {
            const heightPct = Math.max(26, Math.round((bar.tempMax / maxTempInWeek) * 100));
            const isSelected = idx === selectedDayIdx;
            return (
              <button
                key={`${bar.label}-${idx}`}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className="flex flex-col items-center justify-end h-full gap-1.5 group cursor-pointer focus:outline-none"
              >
                <span
                  className={`text-[10px] font-mono-tabular font-bold transition-colors ${
                    isSelected
                      ? 'text-[#0B5334] dark:text-[#BFE84C]'
                      : 'text-slate-500 dark:text-white/60'
                  }`}
                >
                  {isBn ? `${toBnDigits(bar.tempMax)}°` : `${bar.tempMax}°`}
                </span>
                <div className="w-full max-w-[26px] h-20 rounded-full bg-slate-900/10 dark:bg-white/10 p-0.5 flex items-end overflow-hidden">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-full transition-all duration-300 ${
                      isSelected
                        ? 'bg-gradient-to-t from-emerald-600 to-[#BFE84C] shadow-[0_0_12px_rgba(191,232,76,0.45)]'
                        : 'bg-emerald-700/45 dark:bg-emerald-300/35 group-hover:bg-emerald-500/70'
                    }`}
                  />
                </div>
                <span
                  className={`text-[11px] font-bold ${
                    isSelected
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-500 dark:text-white/65'
                  }`}
                >
                  {bar.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI Weather Insight Card */}
      <div className="glass-panel-subtle rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0B5334] dark:text-[#BFE84C]" />
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {isBn ? 'এআই আবহাওয়া করণীয়' : 'AI Weather Insight'}
            </h3>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenChat(
                isBn
                  ? `আগামী ৭ দিনের আবহাওয়া (${activeDay.tempMax}°C, বৃষ্টি ${activeDay.rainChance}%) অনুযায়ী আমার জমিতে কী করণীয়?`
                  : `What field actions should I take for ${activeDay.label} weather (${activeDay.tempMax}°C, ${activeDay.rainChance}% rain)?`
              )
            }
            className="text-[11px] font-bold text-[#0B5334] dark:text-[#BFE84C] hover:underline cursor-pointer whitespace-nowrap"
          >
            {isBn ? 'বিস্তারিত জিজ্ঞাসা →' : 'Ask AI →'}
          </button>
        </div>

        <ul className="space-y-1.5 text-xs text-slate-700 dark:text-emerald-50/85">
          {recommendations.map((rec, i) => (
            <li key={i} className="flex items-start gap-2 leading-relaxed">
              <span className="text-[#0B5334] dark:text-[#BFE84C] font-bold mt-0.5">•</span>
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. MY FIELDS SHOWCASE CARD (Center Screen "My Fields" + Category Filter)   */
/* -------------------------------------------------------------------------- */
export type FieldCategory = 'all' | 'fruit' | 'grain' | 'orchards' | 'vegetables';

interface FieldCropShowcaseItem {
  id: string;
  category: Exclude<FieldCategory, 'all'>;
  image: string;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
}

const SHOWCASE_CROPS: FieldCropShowcaseItem[] = [
  {
    id: 'rice',
    category: 'grain',
    image: '/images/crop_rice.jpg',
    titleBn: 'সুস্থ ধান চাষ গাইড',
    titleEn: 'Grow Healthy Rice',
    descBn: 'বোরো ও আমন ধানের বীজতলা, সেচ ও সুষম সার ব্যবস্থাপনা।',
    descEn: 'Learn to transplant, irrigate, and protect paddy fields.',
  },
  {
    id: 'tomato',
    category: 'vegetables',
    image: '/images/crop_tomato.jpg',
    titleBn: 'টমেটো ও সবজি যত্ন',
    titleEn: 'Grow Fresh Tomatoes',
    descBn: 'রোগমুক্ত চারা রোপণ, খুঁটি দেওয়া ও ফল পচা প্রতিরোধ করুন।',
    descEn: 'Learn to plant, stake, and harvest ripe tomatoes.',
  },
  {
    id: 'wheat',
    category: 'grain',
    image: '/images/crop_wheat.jpg',
    titleBn: 'বারি গম উৎপাদন',
    titleEn: 'Grow Golden Wheat',
    descBn: 'শীতকালীন গমের ব্লাস্ট প্রতিরোধ ও সময়মতো সেচ পরামর্শ।',
    descEn: 'Optimal winter sowing, irrigation, and rust prevention.',
  },
  {
    id: 'mango',
    category: 'orchards',
    image: '/images/crop_mango.jpg',
    titleBn: 'আম বাগান পরিচর্যা',
    titleEn: 'Sweet Mango Orchard',
    descBn: 'মুকুল আসা, ফ্রুট ব্যাগিং ও অ্যানথ্রাকনোজ দমন পদ্ধতি।',
    descEn: 'Manage flowering, fruit bagging, and orchard care.',
  },
  {
    id: 'potato',
    category: 'vegetables',
    image: '/images/crop_potato.jpg',
    titleBn: 'গোল আলু চাষাবাদ',
    titleEn: 'Grow Crispy Potatoes',
    descBn: 'মড়ক রোগ (লেট ব্লাইট) থেকে আলু রক্ষায় আগাম সতর্কতা।',
    descEn: 'Soil hilling, moisture control, and late blight defense.',
  },
  {
    id: 'chili',
    category: 'fruit',
    image: '/images/crop_chili.jpg',
    titleBn: 'উচ্চফলনশীল মরিচ',
    titleEn: 'Grow Spicy Chili',
    descBn: 'পাতা কোঁকড়ানো ভাইরাস ও থ্রিপস পোকা দমনে জৈব সমাধান।',
    descEn: 'Prevent leaf curl virus and boost continuous harvest.',
  },
];

interface MyFieldsShowcaseCardProps {
  language: Language;
  onSelectCrop: (cropId: string) => void;
  onSeeAll: () => void;
}

export const MyFieldsShowcaseCard: React.FC<MyFieldsShowcaseCardProps> = ({
  language,
  onSelectCrop,
  onSeeAll,
}) => {
  const isBn = language === 'bn';
  const [activeCategory, setActiveCategory] = useState<FieldCategory>('all');
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('krishi_favorite_crops');
      return saved ? JSON.parse(saved) : ['rice'];
    } catch {
      return ['rice'];
    }
  });

  const toggleFavorite = (e: React.MouseEvent, cropId: string) => {
    e.stopPropagation();
    setFavorites((prev) => {
      const next = prev.includes(cropId)
        ? prev.filter((id) => id !== cropId)
        : [...prev, cropId];
      try {
        localStorage.setItem('krishi_favorite_crops', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const categories: { id: FieldCategory; labelBn: string; labelEn: string }[] = [
    { id: 'all', labelBn: 'সব', labelEn: 'All' },
    { id: 'fruit', labelBn: 'ফল ও মরিচ', labelEn: 'Fruit' },
    { id: 'grain', labelBn: 'শস্য', labelEn: 'Grain' },
    { id: 'orchards', labelBn: 'বাগান', labelEn: 'Orchards' },
    { id: 'vegetables', labelBn: 'সবজি', labelEn: 'Vegetables' },
  ];

  const filteredCrops = useMemo(() => {
    if (activeCategory === 'all') return SHOWCASE_CROPS;
    return SHOWCASE_CROPS.filter((c) => c.category === activeCategory);
  }, [activeCategory]);

  return (
    <section className="space-y-3.5">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {isBn ? 'আমার ফসলের মাঠ' : 'My Fields'}
        </h2>
        <button
          type="button"
          onClick={onSeeAll}
          className="text-xs sm:text-sm font-bold text-slate-600 dark:text-[#BFE84C] hover:text-[#0B5334] dark:hover:underline transition-colors cursor-pointer whitespace-nowrap"
        >
          {isBn ? 'সব দেখুন' : 'See All'}
        </button>
      </div>

      {/* Interactive Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 min-h-[38px] ${
                isActive
                  ? 'bg-slate-900 dark:bg-[#8AC926] text-white dark:text-slate-950 shadow-sm'
                  : 'glass-panel-subtle text-slate-700 dark:text-white/85 hover:bg-white/80 dark:hover:bg-white/12'
              }`}
            >
              {isBn ? cat.labelBn : cat.labelEn}
            </button>
          );
        })}
      </div>

      {/* Horizontal / Responsive Crop Showcase Cards (Matches Center Screen Cards) */}
      <div className="flex gap-3.5 overflow-x-auto pb-2 snap-x snap-mandatory sm:grid sm:grid-cols-2 sm:overflow-visible">
        {filteredCrops.map((crop) => {
          const isFav = favorites.includes(crop.id);
          return (
            <div
              key={crop.id}
              onClick={() => onSelectCrop(crop.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectCrop(crop.id);
                }
              }}
              className="snap-start shrink-0 w-[240px] sm:w-auto rounded-[28px] glass-panel p-3 hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="relative rounded-[20px] overflow-hidden aspect-[4/3] bg-emerald-950">
                  <img
                    src={crop.image}
                    alt={isBn ? crop.titleBn : crop.titleEn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(e, crop.id)}
                    aria-label={isBn ? 'পছন্দের তালিকায় রাখুন' : 'Toggle favorite'}
                    className={`absolute top-2.5 right-2.5 w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center transition-all cursor-pointer ${
                      isFav
                        ? 'bg-rose-500/85 border-rose-300/70 text-white shadow-md'
                        : 'bg-black/30 border-white/25 text-white hover:bg-black/45'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="pt-3 px-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
                    {isBn ? crop.titleBn : crop.titleEn}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-emerald-100/75 mt-1 line-clamp-2 leading-relaxed">
                    {isBn ? crop.descBn : crop.descEn}
                  </p>
                </div>
              </div>

              <div className="pt-3 px-1 flex items-center justify-end">
                <span className="w-10 h-10 rounded-full bg-slate-900 dark:bg-[#8AC926] text-white dark:text-slate-950 flex items-center justify-center group-hover:scale-105 transition-transform shadow-sm">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

