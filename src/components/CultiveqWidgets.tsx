import React, { useState, useEffect, useMemo } from 'react';
import {
  Sprout,
  FlaskConical,
  Bug,
  ChevronRight,
  Check,
  Sparkles,
  CloudRain,
  Sun,
  ArrowUpRight,
  Trash2,
  Heart,
} from 'lucide-react';
import { Language, FarmerUser } from '../types';
import { AgronomicDailyCard, getCropImage, toBnDigits } from '../utils/agronomicEngine';
import { LiveWeatherPayload } from '../utils/weatherClient';
import { DistrictWeatherInfo } from '../data/weatherData';
import { getDistrictNameBn } from '../data/bangladeshAgriData';

/* -------------------------------------------------------------------------- */
/* 1. TODAY'S AI SUGGESTION CARD                                              */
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
      title: isBn ? 'পোকা ও রোগ পরীক্ষা' : 'Check Pest & Disease',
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
    <section className="kg-card p-6 h-full flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div>
          <h2 className="text-[20px] font-bold text-[var(--kg-text)] tracking-tight leading-tight">
            {isBn ? 'আজকের এআই পরামর্শ' : "Today's AI Suggestion"}
          </h2>
          <p className="text-[14px] text-[var(--kg-text-muted)] mt-1">
            {isBn
              ? 'লাইভ আবহাওয়া অনুযায়ী আজকের করণীয়'
              : 'Live climate-tuned field actions'}
          </p>
        </div>

        <div className="space-y-2">
          {suggestions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="w-full bg-[var(--kg-surface-subtle)] hover:bg-[#1F6F50]/8 dark:hover:bg-[#D9E8A0]/10 border border-[var(--kg-border)] active:scale-[0.99] rounded-[12px] p-4 flex items-center justify-between gap-4 text-left transition-all duration-200 cursor-pointer group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#1F6F50]/10 dark:bg-[#D9E8A0]/15 flex items-center justify-center text-[#1F6F50] dark:text-[#D9E8A0] shrink-0">
                    <Icon className="w-5 h-5 stroke-[1.75]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold text-[var(--kg-text)] truncate leading-tight">
                      {item.title}
                    </p>
                    <p className="text-[14px] font-normal text-[var(--kg-text-muted)] line-clamp-1 mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <ChevronRight className="w-5 h-5 stroke-[1.75] text-[var(--kg-text-muted)] group-hover:translate-x-0.5 group-hover:text-[#1F6F50] dark:group-hover:text-[#D9E8A0] transition-all duration-200 shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. MY CULTIVATION HUB CARD                                                 */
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
    <section className="kg-card p-6 h-full flex flex-col justify-between gap-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[20px] font-bold text-[var(--kg-text)] tracking-tight leading-tight">
              {isBn ? 'আমার চাষাবাদ হাব' : 'My Cultivation Hub'}
            </h2>
            <p className="text-[14px] text-[var(--kg-text-muted)] mt-1">
              {isBn ? 'চলমান ফসল ও মৌসুমি জমি ব্যবস্থাপনা' : 'Active crop zones & seasonal guidance'}
            </p>
          </div>
          <Sprout className="w-5 h-5 stroke-[1.75] text-[#1F6F50] dark:text-[#D9E8A0] shrink-0" />
        </div>

        <div className="space-y-2">
          {plots.map((plot) => (
            <button
              key={plot.id}
              type="button"
              onClick={() => onSelectCrop(plot.cropId)}
              className="w-full bg-[var(--kg-surface-subtle)] hover:bg-[#1F6F50]/8 dark:hover:bg-[#D9E8A0]/10 border border-[var(--kg-border)] rounded-[12px] p-4 flex items-center gap-4 text-left transition-all duration-200 cursor-pointer group"
            >
              <div className="w-16 h-16 rounded-[12px] overflow-hidden shrink-0 bg-[var(--kg-surface-subtle)]">
                <img
                  src={plot.image}
                  alt={plot.title}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <h3 className="text-[16px] font-semibold text-[var(--kg-text)] truncate leading-tight">
                  {plot.title}
                </h3>
                <p className="text-[14px] font-normal text-[var(--kg-text-muted)] line-clamp-1">
                  {plot.desc}
                </p>
                <div className="flex items-center gap-2 text-[14px] font-semibold font-mono-tabular text-[#1F6F50] dark:text-[#D9E8A0] truncate">
                  <span>{plot.areaText}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate font-normal text-[var(--kg-text-muted)]">{plot.stageText}</span>
                </div>
              </div>

              <ChevronRight className="w-5 h-5 stroke-[1.75] text-[var(--kg-text-muted)] group-hover:translate-x-0.5 shrink-0 transition-transform duration-200" />
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenHub}
        className="w-full h-12 px-6 rounded-full bg-[var(--kg-surface-subtle)] hover:bg-[#1F6F50] hover:text-white dark:hover:bg-[#D9E8A0] dark:hover:text-[#14231C] border border-[var(--kg-border)] text-[14px] font-semibold text-[var(--kg-text)] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer whitespace-nowrap"
      >
        <span>{isBn ? 'সকল ফসল ও কৃষি টুলস দেখুন' : 'Open All Crops & Services'}</span>
        <ArrowUpRight className="w-5 h-5 stroke-[1.75]" />
      </button>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. TODAY ACTIVITIES INTERACTIVE CHECKLIST                                  */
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
  const progressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <section className="kg-card p-6 h-full flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[20px] font-bold text-[var(--kg-text)] tracking-tight leading-tight">
              {isBn ? 'আজকের মাঠের কাজ' : 'Today Activities'}
            </h2>
            <span className="text-[14px] font-mono-tabular font-semibold text-[#1F6F50] dark:text-[#D9E8A0] whitespace-nowrap">
              {isBn
                ? `${toBnDigits(completedCount)}/${toBnDigits(tasks.length)} সম্পন্ন`
                : `${completedCount}/${tasks.length} Done`}
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--kg-surface-subtle)] overflow-hidden">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full rounded-full bg-[#1F6F50] dark:bg-[#D9E8A0] transition-all duration-300"
            />
          </div>
        </div>

        <div className="space-y-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-2 bg-[var(--kg-surface-subtle)] border border-[var(--kg-border)] rounded-[12px] px-4 py-3 transition-colors duration-200"
            >
              <button
                type="button"
                onClick={() => toggleTask(task.id)}
                className="flex items-center gap-4 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span
                  className={`w-5 h-5 rounded-[6px] flex items-center justify-center border transition-colors duration-200 shrink-0 ${
                    task.done
                      ? 'bg-[#1F6F50] dark:bg-[#D9E8A0] border-[#1F6F50] dark:border-[#D9E8A0] text-white dark:text-[#14231C]'
                      : 'border-[var(--kg-text-muted)]/40 bg-[var(--kg-surface)]'
                  }`}
                >
                  {task.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </span>
                <span
                  className={`text-[16px] leading-snug transition-colors duration-200 ${
                    task.done
                      ? 'line-through text-[var(--kg-text-muted)] font-normal'
                      : 'text-[var(--kg-text)] font-normal'
                  }`}
                >
                  {task.label}
                </span>
              </button>

              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                aria-label={isBn ? 'কাজ মুছুন' : 'Remove task'}
                className="text-[var(--kg-text-muted)] hover:text-[#DC2626] dark:hover:text-[#F87171] p-2 rounded-full transition-colors duration-200 cursor-pointer shrink-0"
              >
                <Trash2 className="w-5 h-5 stroke-[1.75]" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleAddTask} className="flex items-center gap-2">
        <input
          type="text"
          value={newTaskText}
          onChange={(e) => setNewTaskText(e.target.value)}
          placeholder={isBn ? 'নতুন কাজের তালিকা লিখুন...' : 'Add field activity...'}
          className="flex-1 min-w-0 glass-input h-12 px-4 text-[14px]"
        />
        <button
          type="submit"
          className="h-12 px-6 rounded-full bg-[#1F6F50] hover:bg-[#18583F] text-white text-[14px] font-semibold active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          {isBn ? 'যোগ করুন' : 'Add'}
        </button>
      </form>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. WEATHER ANALYSIS BAR CHART & AI INSIGHT                                 */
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
          ? `${activeDay.label} বৃষ্টির ঝুঁকি (${toBnDigits(activeDay.rainChance)}%) — স্প্রে ও ইউরিয়া প্রয়োগ আগেভাগে শেষ করুন`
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
    return items;
  }, [activeDay, isBn]);

  return (
    <section className="kg-card p-6 h-full flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-[var(--kg-text)] tracking-tight leading-tight">
            {isBn ? '৭ দিনের আবহাওয়া বিশ্লেষণ' : 'Weather Analysis'}
          </h2>
          <p className="text-[14px] text-[var(--kg-text-muted)] mt-1">
            {isBn ? 'তাপমাত্রা ও বৃষ্টির তুলনামূলক গ্রাফ' : '7-day temperature & rainfall outlook'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNasa}
          className="text-[14px] font-semibold text-[#1F6F50] dark:text-[#D9E8A0] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{isBn ? 'পূর্ণ রিপোর্ট' : 'Report'}</span>
          <ArrowUpRight className="w-5 h-5 stroke-[1.75]" />
        </button>
      </div>

      {/* Vertical Bar Chart */}
      <div className="bg-[var(--kg-surface-subtle)] border border-[var(--kg-border)] rounded-[12px] p-4 space-y-4">
        <div className="flex items-center gap-4 text-[14px] font-semibold text-[var(--kg-text)]">
          <span className="inline-flex items-center gap-2">
            <Sun className="w-5 h-5 stroke-[1.75] text-[#D97706] dark:text-[#D9E8A0]" />
            <span className="font-mono-tabular">
              {activeDay.label}:{' '}
              {isBn
                ? `${toBnDigits(activeDay.tempMax)}°/${toBnDigits(activeDay.tempMin)}°C`
                : `${activeDay.tempMax}°/${activeDay.tempMin}°C`}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[var(--kg-text-muted)]">
            <CloudRain className="w-5 h-5 stroke-[1.75]" />
            {isBn ? `${toBnDigits(activeDay.rainMm)} মিমি` : `${activeDay.rainMm} mm`}
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 items-end h-32">
          {forecastBars.map((bar, idx) => {
            const heightPct = Math.max(26, Math.round((bar.tempMax / maxTempInWeek) * 100));
            const isSelected = idx === selectedDayIdx;
            return (
              <button
                key={`${bar.label}-${idx}`}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className="flex flex-col items-center justify-end h-full gap-2 group cursor-pointer"
              >
                <span
                  className={`text-[12px] font-mono-tabular font-semibold ${
                    isSelected
                      ? 'text-[#1F6F50] dark:text-[#D9E8A0]'
                      : 'text-[var(--kg-text-muted)]'
                  }`}
                >
                  {isBn ? `${toBnDigits(bar.tempMax)}°` : `${bar.tempMax}°`}
                </span>
                <div className="w-full max-w-[24px] h-20 rounded-full bg-black/8 dark:bg-white/10 p-0.5 flex items-end overflow-hidden">
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full rounded-full transition-all duration-200 ${
                      isSelected
                        ? 'bg-[#1F6F50] dark:bg-[#D9E8A0]'
                        : 'bg-[#1F6F50]/35 dark:bg-[#D9E8A0]/35 group-hover:bg-[#1F6F50]/65'
                    }`}
                  />
                </div>
                <span
                  className={`text-[12px] font-semibold ${
                    isSelected ? 'text-[var(--kg-text)]' : 'text-[var(--kg-text-muted)]'
                  }`}
                >
                  {bar.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Weather Insight */}
      <div className="bg-[var(--kg-surface-subtle)] border border-[var(--kg-border)] rounded-[12px] p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 stroke-[1.75] text-[#1F6F50] dark:text-[#D9E8A0]" />
          <h3 className="text-[16px] font-semibold text-[var(--kg-text)]">
            {isBn ? 'এআই আবহাওয়া করণীয়' : 'Weather Insight'}
          </h3>
        </div>

        <ul className="space-y-1.5 text-[14px] text-[var(--kg-text-muted)]">
          {recommendations.map((rec, i) => (
            <li key={i} className="flex items-start gap-2 leading-relaxed">
              <span className="text-[#1F6F50] dark:text-[#D9E8A0] font-bold">•</span>
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. CROP GUIDES SHOWCASE CARD (Renamed to avoid duplicate "আমার ফসলের মাঠ")  */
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

  // Warm crop guide thumbnails into browser cache immediately so scrolling never flashes blank
  useEffect(() => {
    SHOWCASE_CROPS.forEach((crop) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = crop.image;
    });
  }, []);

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
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-[20px] font-bold text-[var(--kg-text)] tracking-tight leading-tight">
          {isBn ? 'ফসলের ধরন ও গাইড' : 'Crop Guides'}
        </h2>
        <button
          type="button"
          onClick={onSeeAll}
          className="text-[14px] font-semibold text-[#1F6F50] dark:text-[#D9E8A0] hover:underline transition-colors duration-200 cursor-pointer whitespace-nowrap"
        >
          {isBn ? 'সব দেখুন' : 'See All'}
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map((cat) => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 h-10 rounded-full text-[14px] font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#1F6F50] dark:bg-[#D9E8A0] text-white dark:text-[#14231C]'
                  : 'bg-[var(--kg-surface)] border border-[var(--kg-border)] text-[var(--kg-text-muted)] hover:text-[var(--kg-text)]'
              }`}
            >
              {isBn ? cat.labelBn : cat.labelEn}
            </button>
          );
        })}
      </div>

      {/* Aligned Bento Crop Guide Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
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
              className="kg-card kg-card-interactive p-4 cursor-pointer group flex flex-col justify-between gap-4"
            >
              <div>
                <div className="relative rounded-[12px] overflow-hidden aspect-[4/3] bg-[var(--kg-surface-subtle)]">
                  <img
                    src={crop.image}
                    alt={isBn ? crop.titleBn : crop.titleEn}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <button
                    type="button"
                    onClick={(e) => toggleFavorite(e, crop.id)}
                    aria-label={isBn ? 'পছন্দের তালিকায় রাখুন' : 'Toggle favorite'}
                    className={`absolute top-2 right-2 w-10 h-10 rounded-full flex items-center justify-center transition-colors duration-200 cursor-pointer ${
                      isFav
                        ? 'bg-[#DC2626] text-white'
                        : 'bg-[#14231C]/65 border border-white/25 text-white hover:bg-[#14231C]/85'
                    }`}
                  >
                    <Heart className={`w-5 h-5 stroke-[1.75] ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="pt-4 space-y-1">
                  <h3 className="text-[16px] font-semibold text-[var(--kg-text)] leading-tight truncate">
                    {isBn ? crop.titleBn : crop.titleEn}
                  </h3>
                  <p className="text-[14px] font-normal text-[var(--kg-text-muted)] line-clamp-2 leading-relaxed">
                    {isBn ? crop.descBn : crop.descEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end">
                <span className="w-10 h-10 rounded-full bg-[#1F6F50]/10 dark:bg-[#D9E8A0]/15 text-[#1F6F50] dark:text-[#D9E8A0] group-hover:bg-[#1F6F50] group-hover:text-white dark:group-hover:bg-[#D9E8A0] dark:group-hover:text-[#14231C] flex items-center justify-center transition-colors duration-200">
                  <ArrowUpRight className="w-5 h-5 stroke-[1.75]" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
