import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { 
  Satellite, 
  Scan, 
  TrendingUp, 
  BookOpen, 
  ChevronRight,
  User,
  MapPin,
  PlayCircle,
  Home,
  Grid,
  Calculator,
  Sun,
  Moon,
} from 'lucide-react';
import { Language, NotificationItem, FarmerUser } from './types';
import { MONTHLY_AWARENESS_VIDEOS } from './data/awarenessVideos';
import { INITIAL_NOTIFICATIONS, getDistrictNameBn } from './data/bangladeshAgriData';
import { getLiveDateDisplay } from './data/weatherData';
import { useLiveWeather, useLiveGpsLocation } from './utils/weatherClient';
import {
  resolveWeatherVisualTheme,
  isLocalNightTime,
  daySunnyCropImg,
  nightMoonCropImg,
} from './utils/weatherTheme';
import { 
  getRealtimeAgronomicUpdates, 
  generateDailyWeatherNotifications, 
  triggerNativePushNotification,
  toBnDigits,
} from './utils/agronomicEngine';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { LoginScreen } from './components/LoginScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { DynamicIconPic } from './components/DynamicIconPic';
import { OfflineIndicator, PWAInstallButton } from './components/OfflineAndInstallBar';
import { MyFieldAerialCard } from './components/MyFieldAerialCard';
import { RonguAvatar } from './components/RonguAvatar';
import {
  TodaysAiSuggestionCard,
  MyFieldsShowcaseCard,
  MyCultivationHubCard,
  TodayActivitiesCard,
  WeatherAnalysisInsightCard,
} from './components/CultiveqWidgets';
import { testConnection, ensureAuthenticatedUser, auth } from './lib/firebase';
import { signOut } from 'firebase/auth';
import { saveFarmerProfileToFirestore, fetchFarmerProfileFromFirestore } from './lib/firestoreService';

const BangladeshDistrictMap = lazy(() =>
  import('./components/BangladeshDistrictMap').then((m) => ({ default: m.BangladeshDistrictMap }))
);
const LeafDiseaseScanner = lazy(() =>
  import('./components/LeafDiseaseScanner').then((m) => ({ default: m.LeafDiseaseScanner }))
);
const GeminiChatbotDrawer = lazy(() =>
  import('./components/GeminiChatbotDrawer').then((m) => ({ default: m.GeminiChatbotDrawer }))
);
const NasaEarthView = lazy(() =>
  import('./components/NasaEarthView').then((m) => ({ default: m.NasaEarthView }))
);
const PlantingWindowAdvisory = lazy(() =>
  import('./components/PlantingWindowAdvisory').then((m) => ({ default: m.PlantingWindowAdvisory }))
);
const HubView = lazy(() =>
  import('./components/HubView').then((m) => ({ default: m.HubView }))
);
const CropInfoView = lazy(() =>
  import('./components/CropInfoView').then((m) => ({ default: m.CropInfoView }))
);
const SoilTestView = lazy(() =>
  import('./components/SoilTestView').then((m) => ({ default: m.SoilTestView }))
);
const MarketPriceView = lazy(() =>
  import('./components/MarketPriceView').then((m) => ({ default: m.MarketPriceView }))
);
const YieldMaxWizard = lazy(() =>
  import('./components/YieldMaxWizard').then((m) => ({ default: m.YieldMaxWizard }))
);
const FarmerProfileView = lazy(() =>
  import('./components/FarmerProfileView').then((m) => ({ default: m.FarmerProfileView }))
);
const SuppliesCalculator = lazy(() =>
  import('./components/SuppliesCalculator').then((m) => ({ default: m.SuppliesCalculator }))
);
const NotificationsModal = lazy(() =>
  import('./components/NotificationsModal').then((m) => ({ default: m.NotificationsModal }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const RonguGuideOverlay = lazy(() =>
  import('./components/RonguGuide').then((m) => ({ default: m.RonguGuideOverlay }))
);

import type { AppTheme } from './components/SettingsModal';

const ViewSkeleton: React.FC = () => (
  <div className="space-y-6 animate-kg-fade-in" aria-busy="true">
    <div className="kg-skeleton h-32 w-full rounded-[20px]" />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="kg-skeleton h-48 w-full rounded-[20px]" />
      <div className="kg-skeleton h-48 w-full rounded-[20px]" />
    </div>
  </div>
);

export function App() {
  // App Global State
  const [isMapsQuotaExceeded, setIsMapsQuotaExceeded] = useState<boolean>(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setIsMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('krishi_language');
      return saved === 'en' || saved === 'bn' ? saved : 'bn';
    } catch {
      return 'bn';
    }
  });
  const isBn = language === 'bn';

  const handleLanguageChange = (newLang: Language) => {
    setLanguage(newLang);
    try {
      localStorage.setItem('krishi_language', newLang);
    } catch (e) {
      console.error(e);
    }
  };

  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem('krishi_theme_v4');
      if (saved === 'auto' || saved === 'light' || saved === 'dark') return saved;
      return 'auto';
    } catch {
      return 'auto';
    }
  });

  const [autoIsNight, setAutoIsNight] = useState<boolean>(() => isLocalNightTime());

  useEffect(() => {
    if (theme !== 'auto') return;
    setAutoIsNight(isLocalNightTime());
    const id = window.setInterval(() => {
      setAutoIsNight(isLocalNightTime());
    }, 60_000);
    return () => window.clearInterval(id);
  }, [theme]);

  const isNight = theme === 'dark' ? true : theme === 'light' ? false : autoIsNight;

  useEffect(() => {
    try {
      document.documentElement.classList.toggle('dark', isNight);
      localStorage.setItem('krishi_theme_v4', theme);
    } catch (e) {
      console.warn(e);
    }
  }, [theme, isNight]);

  const handleToggleDayNight = useCallback(() => {
    setTheme(isNight ? 'light' : 'dark');
  }, [isNight]);

  const {
    gpsMode,
    gpsLocation,
    setManualDistrictMode,
  } = useLiveGpsLocation();

  const handleDistrictChange = (newDistrict: string) => {
    setManualDistrictMode();
    if (currentUser) {
      const updated = { ...currentUser, district: newDistrict };
      setCurrentUser(updated);
      try {
        localStorage.setItem('krishi_farmer_user', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Authentication & Onboarding State
  const [hasCompletedWelcome, setHasCompletedWelcome] = useState<boolean>(() => {
    try {
      return localStorage.getItem('krishi_welcome_completed') === 'true';
    } catch {
      return false;
    }
  });

  const [currentUser, setCurrentUser] = useState<FarmerUser | null>(() => {
    try {
      const saved = localStorage.getItem('krishi_farmer_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        // Clear out the dummy preset from before registration was required
        if (parsed?.name === 'Md. Nasirul Islam' && parsed?.phone === '01711-234567') {
          localStorage.removeItem('krishi_farmer_user');
          return null;
        }
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });

  // Navigation Tab State: 'home' | 'hub' | 'scan' | 'nasa' | 'profile' | 'crops' | 'soil' | 'market' | 'yield' | 'supplies'
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [selectedCropId, setSelectedCropId] = useState<string | undefined>(undefined);

  // Chat Drawer & AI Presence First-Message State
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [chatTopic, setChatTopic] = useState<string | null>(null);
  const [showAiPresenceBubble, setShowAiPresenceBubble] = useState<boolean>(false);
  const [isRonguGuideOpen, setIsRonguGuideOpen] = useState<boolean>(false);
  const [shouldMountRongu, setShouldMountRongu] = useState<boolean>(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Defer 3D Rongu WebGL initialization until idle on desktop only.
  // Mobile defaults to the lightweight "ঝুপুকে ডাকুন" pill and loads 3D on demand when clicked.
  useEffect(() => {
    if (!currentUser || !isDesktop) return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (win.requestIdleCallback) {
      const id = win.requestIdleCallback(() => setShouldMountRongu(true), { timeout: 1500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setShouldMountRongu(true), 900);
    return () => window.clearTimeout(timer);
  }, [currentUser, isDesktop]);

  const handleSummonJhupuOnMobile = useCallback(() => {
    try {
      localStorage.removeItem('krishi_rongu_hidden');
    } catch {
      // ignore storage errors
    }
    setShouldMountRongu(true);
  }, []);

  const handleStartRonguGuide = useCallback(() => {
    setIsChatOpen(false);
    setShowAiPresenceBubble(false);
    setShouldMountRongu(true);
    setIsRonguGuideOpen(true);
  }, []);

  const handleCloseRonguGuide = useCallback(() => {
    setIsRonguGuideOpen(false);
    try {
      localStorage.setItem('krishi_rongu_tour_done', 'true');
    } catch {}
  }, []);

  // Notifications State with local storage persistence and daily weather updates
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem('krishi_notifications_list');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Failed reading notifications from storage', e);
    }
    return INITIAL_NOTIFICATIONS;
  });
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      try {
        localStorage.setItem('krishi_notifications_list', JSON.stringify(updated));
      } catch (e) {
        console.warn(e);
      }
      return updated;
    });
  };

  const effectiveDistrict =
    gpsMode === 'gps' && gpsLocation?.nearestDistrict
      ? gpsLocation.nearestDistrict
      : currentUser?.district || 'Dhaka';

  const {
    weather: currentWeather,
    liveWeather,
    isLive: isWeatherLive,
    isLoading: isWeatherLoading,
  } = useLiveWeather(effectiveDistrict);

  // Sync real-time daily notifications based on weather
  const syncWeatherNotifications = useCallback((forceRefresh: boolean = false) => {
    const district = effectiveDistrict || 'Rajshahi';
    const todayDate = new Date();
    const todayKey = todayDate.toISOString().split('T')[0];
    const lastSyncDate = localStorage.getItem('krishi_last_weather_notify_date');
    const lastSyncDistrict = localStorage.getItem('krishi_last_weather_district');

    if (forceRefresh || lastSyncDate !== todayKey || lastSyncDistrict !== district) {
      const dailyAlerts = generateDailyWeatherNotifications(district, todayDate);
      
      setNotifications((prev) => {
        const filtered = prev.filter(
          (item) => 
            !item.id.startsWith(`daily-weather-${todayKey}`) && 
            !item.id.startsWith(`daily-irrigation-${todayKey}`) && 
            !item.id.startsWith(`daily-disease-alert-${todayKey}`) && 
            !item.id.startsWith(`daily-agronomy-${todayKey}`)
        );
        const updated = [...dailyAlerts, ...filtered].slice(0, 30);
        try {
          localStorage.setItem('krishi_notifications_list', JSON.stringify(updated));
          localStorage.setItem('krishi_last_weather_notify_date', todayKey);
          localStorage.setItem('krishi_last_weather_district', district);
        } catch (e) {
          console.warn('Failed saving notifications', e);
        }
        return updated;
      });

      if (dailyAlerts.length > 0) {
        const top = dailyAlerts[0];
        triggerNativePushNotification(
          isBn ? 'কৃষি গাইড - আজকের আবহাওয়া সতর্কতা' : 'Krishi Guide - Today Weather Advisory',
          isBn ? top.titleBn : top.titleEn
        );
      }
    }
  }, [effectiveDistrict, isBn]);

  useEffect(() => {
    syncWeatherNotifications(false);
  }, [syncWeatherNotifications]);

  // Dynamic Real-time Agronomic Updates for TODAY based on live date, weather & crop
  const agronomicUpdates = useMemo(() => {
    return getRealtimeAgronomicUpdates(
      effectiveDistrict || 'Rajshahi',
      currentUser?.primaryCrop,
      new Date()
    );
  }, [effectiveDistrict, currentUser?.primaryCrop, liveWeather?.observedAt]);

  const openChatWithTopic = (topic: string) => {
    setChatTopic(topic);
    setIsChatOpen(true);
  };

  const handleNavigateToCrop = (cropId: string) => {
    setSelectedCropId(cropId);
    setCurrentTab('crops');
  };

  const handleLoginSuccess = (user: FarmerUser) => {
    try {
      localStorage.setItem('krishi_farmer_user', JSON.stringify(user));
    } catch (e) {
      console.warn('LocalStorage not available', e);
    }
    setCurrentUser(user);
    setCurrentTab('home');
  };

  const handleUpdateUserProfile = async (updated: FarmerUser) => {
    try {
      localStorage.setItem('krishi_farmer_user', JSON.stringify(updated));
    } catch (e) {
      console.warn('LocalStorage error', e);
    }
    setCurrentUser(updated);

    try {
      await saveFarmerProfileToFirestore({
        name: updated.name,
        phone: updated.phone,
        district: updated.district,
        farmSizeAcres: parseFloat(updated.landSize) || 0,
        photoUrl: updated.photoUrl,
        bio: updated.bio,
        experienceYears: updated.experienceYears ? parseInt(updated.experienceYears, 10) : undefined,
        primaryCrops: updated.primaryCrops,
      });
    } catch (e) {
      console.warn('Firestore profile save note:', e);
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('krishi_farmer_user');
    } catch (e) {
      console.warn('LocalStorage error', e);
    }
    signOut(auth).catch(() => {});
    setCurrentUser(null);
  };

  // Firebase initialization, server connection test and auth session setup (runs once per session)
  const firebaseInitRef = useRef<string | null>(null);
  const currentUserRef = useRef<FarmerUser | null>(currentUser);
  currentUserRef.current = currentUser;

  useEffect(() => {
    const userKey = currentUser?.phone || currentUser?.name || '__guest__';
    if (firebaseInitRef.current === userKey) return;
    firebaseInitRef.current = userKey;

    let isMounted = true;
    const timer = window.setTimeout(() => {
      testConnection().catch(() => {});

      ensureAuthenticatedUser()
        .then((user) => {
          const active = currentUserRef.current;
          if (user && active) {
            saveFarmerProfileToFirestore({
              name: active.name,
              phone: active.phone,
              district: active.district,
              farmSizeAcres: parseFloat(active.landSize) || 0,
              photoUrl: active.photoUrl,
              bio: active.bio,
              primaryCrops: active.primaryCrops,
              experienceYears: active.experienceYears ? parseInt(active.experienceYears, 10) : undefined,
            }).catch((e) => console.warn('Firestore profile sync note:', e));

            fetchFarmerProfileFromFirestore()
              .then((prof) => {
                const latest = currentUserRef.current;
                if (prof && prof.photoUrl && latest && !latest.photoUrl && isMounted) {
                  const updated = { ...latest, photoUrl: prof.photoUrl };
                  try {
                    localStorage.setItem('krishi_farmer_user', JSON.stringify(updated));
                  } catch {}
                  setCurrentUser(updated);
                }
              })
              .catch((e) => console.warn('Profile fetch note:', e));
          }
        })
        .catch((e) => console.warn('Auth note:', e));
    }, 350);

    return () => {
      isMounted = false;
      window.clearTimeout(timer);
    };
  }, [currentUser?.phone, currentUser?.name]);

  // Auto-launch Rongu portal tour once on first login to Home
  useEffect(() => {
    if (!currentUser || currentTab !== 'home') return;
    try {
      if (localStorage.getItem('krishi_rongu_tour_done') === 'true') return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      setIsRonguGuideOpen(true);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [currentUser, currentTab]);

  // IF NOT LOGGED IN -> CHECK IF WELCOME / LANGUAGE STEP IS COMPLETED FIRST
  if (!currentUser) {
    if (!hasCompletedWelcome) {
      return (
        <WelcomeScreen
          language={language}
          onSelectLanguage={handleLanguageChange}
          isNight={isNight}
          onToggleDayNight={handleToggleDayNight}
          onNext={() => {
            try {
              localStorage.setItem('krishi_welcome_completed', 'true');
            } catch (e) {
              console.error(e);
            }
            setHasCompletedWelcome(true);
          }}
        />
      );
    }

    return (
      <LoginScreen
        language={language}
        onToggleLanguage={() => handleLanguageChange(language === 'bn' ? 'en' : 'bn')}
        onBackToLanguageSelect={() => setHasCompletedWelcome(false)}
        onLoginSuccess={handleLoginSuccess}
        isNight={isNight}
        onToggleDayNight={handleToggleDayNight}
      />
    );
  }

  // Live Date for the logged-in Farmer's district
  const liveDate = getLiveDateDisplay(language === 'bn');
  const weatherTheme = resolveWeatherVisualTheme({
    conditionEn: currentWeather.conditionEn,
    iconSrc: currentWeather.iconSrc,
    rainChance: currentWeather.rainChance,
    cloudCover: liveWeather?.current?.cloudCover,
    temp: currentWeather.temp,
    isNightOverride: isNight,
  });

  const desktopSidebarItems = [
    { id: 'home', labelBn: 'হোম ড্যাশবোর্ড', labelEn: 'Home Dashboard', icon: Home },
    { id: 'scan', labelBn: 'রোগ শনাক্তকরণ', labelEn: 'Disease Detection', icon: Scan },
    { id: 'nasa', labelBn: 'স্যাটেলাইট ও মানচিত্র', labelEn: 'Satellite & Map', icon: Satellite },
    { id: 'hub', labelBn: 'সকল কৃষি সার্ভিস', labelEn: 'Services Hub', icon: Grid },
    { id: 'crops', labelBn: 'ফসল তথ্য ভাণ্ডার', labelEn: 'Crop Library', icon: BookOpen },
    { id: 'supplies', labelBn: 'খরচ ও লাভ হিসাব', labelEn: 'Profit Calculator', icon: Calculator },
    { id: 'profile', labelBn: 'কৃষক প্রোফাইল', labelEn: 'Farmer Profile', icon: User },
  ];

  const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const appShell = (
    <div className="min-h-screen w-full relative overflow-x-clip bg-[var(--kg-bg)] text-[var(--kg-text)] flex flex-col selection:bg-[#1F6F50] selection:text-white transition-colors duration-200">
      {isMapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Top Frosted Navbar */}
      <Navbar
        language={language}
        onToggleLanguage={() => handleLanguageChange(language === 'bn' ? 'en' : 'bn')}
        unreadNotifications={unreadNotificationsCount}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenChat={() => {
          setChatTopic(null);
          setIsChatOpen(true);
        }}
        onOpenGuide={handleStartRonguGuide}
        isNight={isNight}
        onToggleDayNight={handleToggleDayNight}
      />

      {/* Responsive Desktop Shell: Slim Sidebar + Balanced Bento Workspace */}
      <div className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:flex lg:items-start lg:gap-6">
        {/* Slim Desktop Left Sidebar (light active state, zero duplicate profile/AI boxes) */}
        <aside className="hidden lg:flex w-56 shrink-0 sticky top-[88px] self-start flex-col kg-card p-4 my-6">
          <nav className="space-y-2" aria-label="Desktop Navigation">
            {desktopSidebarItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedCropId(undefined);
                    setCurrentTab(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-4 h-11 rounded-full text-[14px] transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#1F6F50]/10 dark:bg-[#D9E8A0]/15 text-[#1F6F50] dark:text-[#D9E8A0] font-semibold'
                      : 'text-[var(--kg-text-muted)] hover:bg-[var(--kg-surface-subtle)] hover:text-[var(--kg-text)] font-normal'
                  }`}
                >
                  <Icon className="w-5 h-5 stroke-[1.75] shrink-0" />
                  <span className="truncate">{isBn ? item.labelBn : item.labelEn}</span>
                </button>
              );
            })}
          </nav>
          <div className="pt-4 mt-4 border-t border-[var(--kg-border)]">
            <PWAInstallButton language={language} />
          </div>
        </aside>

        {/* Main Screen Container */}
        <main className="flex-1 min-w-0 w-full mx-auto pt-6 pb-24 lg:pb-8 overflow-x-clip">
          {/* VIEW: HOME */}
          {currentTab === 'home' && (
            <div className="space-y-6 animate-kg-fade-in">
              {/* 1. Primary Hero Card (Single high-quality image + large Scan Leaf CTA) */}
              <div
                id="hero-todays-weather-widget"
                className="group w-full text-left rounded-[20px] text-white p-4 sm:p-8 relative overflow-hidden border border-[var(--kg-border)] shadow-[var(--kg-shadow-card)]"
              >
                <img
                  src={
                    weatherTheme.mode === 'rainy' || weatherTheme.mode === 'storm'
                      ? weatherTheme.sceneImage
                      : isNight
                      ? nightMoonCropImg
                      : daySunnyCropImg
                  }
                  alt={
                    isNight
                      ? isBn
                        ? 'রাতের চাঁদ ও সবুজ ফসলের ক্ষেত'
                        : 'Moonlit night sky over green crop field'
                      : isBn
                      ? 'দিনের সূর্য ও সবুজ ফসলের ক্ষেত'
                      : 'Bright sun over green crop field'
                  }
                  referrerPolicy="no-referrer"
                  fetchPriority="high"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-r from-[#14231C]/86 via-[#14231C]/62 to-[#14231C]/72 pointer-events-none"
                  aria-hidden="true"
                />

                {(weatherTheme.mode === 'rainy' || weatherTheme.mode === 'storm') && (
                  <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-50" aria-hidden="true">
                    {[14, 30, 48, 66, 84].map((leftPct, idx) => (
                      <span
                        key={leftPct}
                        style={{ left: `${leftPct}%`, animationDelay: `${idx * 0.22}s` }}
                        className="animate-rain-drop absolute top-0 w-[1.5px] h-7 bg-gradient-to-b from-transparent via-sky-200 to-white/85 rounded-full"
                      />
                    ))}
                  </div>
                )}

                <div className="relative z-10 space-y-6">
                  {/* Single Farmer Identity & Single Location/Temp Pill */}
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setCurrentTab('profile')}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-full bg-[#1F6F50] border-2 border-white/70 overflow-hidden flex items-center justify-center shrink-0">
                        {currentUser.photoUrl ? (
                          <img
                            src={currentUser.photoUrl}
                            alt={currentUser.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-5 h-5 stroke-[1.75] text-white" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14px] text-white/80 font-normal leading-tight">
                          {isBn ? 'হ্যালো,' : 'Hello,'}
                        </p>
                        <p className="text-[16px] font-semibold text-white truncate leading-tight">
                          {currentUser.name}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCurrentTab('nasa')}
                      className="inline-flex items-center gap-2 px-4 h-10 rounded-full media-scrim-glass hover:bg-black/65 text-[14px] font-semibold text-white transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0"
                      title={isBn ? 'আবহাওয়া ও স্যাটেলাইট দেখুন' : 'View Climate & Satellite'}
                    >
                      {isNight ? (
                        <Moon className="w-5 h-5 stroke-[1.75] text-[#D9E8A0] shrink-0" />
                      ) : (
                        <Sun className="w-5 h-5 stroke-[1.75] text-[#D9E8A0] shrink-0" />
                      )}
                      {isWeatherLoading && !isWeatherLive ? (
                        <span className="kg-skeleton-dark inline-block w-12 h-4" />
                      ) : (
                        <span className="font-mono-tabular">
                          {isBn ? `${toBnDigits(currentWeather.temp)}°C` : `${currentWeather.temp}°C`}
                        </span>
                      )}
                      <span className="text-white/60">·</span>
                      <MapPin className="w-4 h-4 stroke-[1.75] text-white/85 shrink-0" />
                      <span>{isBn ? getDistrictNameBn(effectiveDistrict) : effectiveDistrict}</span>
                    </button>
                  </div>

                  {/* Hero Headline */}
                  <div className="space-y-2 max-w-xl">
                    <h1 className="text-[28px] font-bold tracking-tight text-white leading-tight text-balance">
                      {isBn ? 'স্বাগতম স্মার্ট কৃষি গাইডে' : 'Welcome to Krishi Guide'}
                    </h1>
                    <p className="text-[16px] text-white/85 font-normal leading-relaxed">
                      {liveDate.fullDateFormatted} · {isBn ? currentWeather.conditionBn : currentWeather.conditionEn}
                    </p>
                  </div>

                  {/* Single KPI Strip over Image (Area | Humidity | Rain Chance) */}
                  <div
                    onClick={() => setCurrentTab('nasa')}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setCurrentTab('nasa');
                      }
                    }}
                    className="rounded-[12px] media-scrim-glass hover:bg-black/62 p-3 sm:p-4 grid grid-cols-3 gap-2 sm:gap-4 transition-colors duration-200 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <span className="block text-[11px] sm:text-[14px] font-normal text-white/80 leading-tight whitespace-nowrap">
                        {isBn ? 'আবাদি জমি' : 'Area'}
                      </span>
                      <span className="block text-[15px] sm:text-[20px] font-bold font-mono-tabular text-white mt-0.5 leading-tight whitespace-nowrap">
                        {(() => {
                          const landVal = currentUser.landSize || '2.5';
                          return isBn ? (
                            <>
                              {toBnDigits(landVal)}{' '}
                              <span className="text-[11px] sm:text-[20px] font-semibold sm:font-bold">একর</span>
                            </>
                          ) : (
                            <>
                              {landVal}{' '}
                              <span className="text-[11px] sm:text-[20px] font-semibold sm:font-bold">ac</span>
                            </>
                          );
                        })()}
                      </span>
                    </div>

                    <div className="min-w-0 border-l border-white/20 pl-2 sm:pl-4">
                      <span className="block text-[11px] sm:text-[14px] font-normal text-white/80 leading-tight whitespace-nowrap">
                        {isBn ? 'আর্দ্রতা' : 'Humidity'}
                      </span>
                      {isWeatherLoading && !isWeatherLive ? (
                        <span className="kg-skeleton-dark block w-12 sm:w-16 h-5 sm:h-6 mt-1" />
                      ) : (
                        <span className="block text-[15px] sm:text-[20px] font-bold font-mono-tabular text-[#D9E8A0] mt-0.5 leading-tight whitespace-nowrap">
                          {isBn ? `${toBnDigits(currentWeather.humidity)}%` : `${currentWeather.humidity}%`}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 border-l border-white/20 pl-2 sm:pl-4">
                      <span className="block text-[11px] sm:text-[14px] font-normal text-white/80 leading-tight whitespace-nowrap">
                        <span className="sm:hidden">{isBn ? 'বৃষ্টি' : 'Rain'}</span>
                        <span className="hidden sm:inline">{isBn ? 'বৃষ্টির সম্ভাবনা' : 'Rain Chance'}</span>
                      </span>
                      {isWeatherLoading && !isWeatherLive ? (
                        <span className="kg-skeleton-dark block w-12 sm:w-16 h-5 sm:h-6 mt-1" />
                      ) : (
                        <span className="block text-[15px] sm:text-[20px] font-bold font-mono-tabular text-white mt-0.5 leading-tight whitespace-nowrap">
                          {isBn ? `${toBnDigits(currentWeather.rainChance)}%` : `${currentWeather.rainChance}%`}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Right Below Hero: Today's Field Activities + Live Field Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7">
                  <TodayActivitiesCard language={language} weather={currentWeather} />
                </div>
                <div className="lg:col-span-5">
                  <MyFieldAerialCard
                    language={language}
                    district={effectiveDistrict}
                    weather={currentWeather}
                    onSelectCrop={handleNavigateToCrop}
                    onOpenSatelliteMap={() => setCurrentTab('nasa')}
                  />
                </div>
              </div>

              {/* 3. AI Suggestions */}
              <div id="tour-ai-suggestion">
                <TodaysAiSuggestionCard
                  language={language}
                  weather={currentWeather}
                  district={effectiveDistrict}
                  onNavigateTab={(tab) => setCurrentTab(tab)}
                  onOpenChat={(topic) => {
                    setChatTopic(topic || null);
                    setIsChatOpen(true);
                  }}
                />
              </div>

              {/* 4. Quick Agri Services Flat Grid */}
              <section id="tour-quick-services" className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-[20px] font-bold text-[var(--kg-text)] tracking-tight leading-tight">
                    {isBn ? 'দ্রুত কৃষি সেবা' : 'Quick Agri Services'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setCurrentTab('hub')}
                    className="text-[14px] font-semibold text-[#1F6F50] dark:text-[#D9E8A0] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    {isBn ? 'সব দেখুন' : 'View all'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    { id: 'scan', pic: 'disease', bn: 'রোগ স্ক্যান', en: 'Scan' },
                    { id: 'crops', pic: 'crops', bn: 'ফসল তথ্য', en: 'Crops' },
                    { id: 'soil', pic: 'soil', bn: 'মাটি পরীক্ষা', en: 'Soil' },
                    { id: 'nasa', pic: 'weather', bn: 'আবহাওয়া', en: 'Climate' },
                    { id: 'market', pic: 'market', bn: 'বাজারদর', en: 'Market' },
                    { id: 'yield', pic: 'yield', bn: 'ফলন বৃদ্ধি', en: 'Yield' },
                  ].map((svc) => (
                    <button
                      key={svc.id}
                      type="button"
                      onClick={() => setCurrentTab(svc.id)}
                      className="kg-card kg-card-interactive p-4 text-center flex flex-col items-center justify-center gap-2 cursor-pointer group active:scale-[0.98]"
                    >
                      <div className="w-12 h-12 rounded-full bg-[var(--kg-surface-subtle)] border border-[var(--kg-border)] flex items-center justify-center overflow-hidden">
                        <DynamicIconPic
                          name={svc.pic}
                          alt={svc.en}
                          className={svc.pic === 'weather' ? 'w-8 h-8 object-contain' : 'w-full h-full object-cover rounded-full'}
                        />
                      </div>
                      <span className="text-[14px] font-semibold text-[var(--kg-text)] leading-tight truncate w-full">
                        {isBn ? svc.bn : svc.en}
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* 5. Crop Guides Showcase (Desktop Home only - unmounted on mobile) */}
              {isDesktop && (
                <div>
                  <MyFieldsShowcaseCard
                    language={language}
                    onSelectCrop={handleNavigateToCrop}
                    onSeeAll={() => setCurrentTab('crops')}
                  />
                </div>
              )}

              {/* 6. Cultivation Hub + 7-Day Weather Analysis (Desktop Home only) */}
              {isDesktop && (
                <div className="grid grid-cols-12 gap-6 items-stretch">
                  <div className="col-span-6">
                    <MyCultivationHubCard
                      language={language}
                      currentUser={currentUser}
                      agronomicUpdates={agronomicUpdates}
                      onSelectCrop={handleNavigateToCrop}
                      onOpenHub={() => setCurrentTab('hub')}
                    />
                  </div>
                  <div className="col-span-6">
                    <WeatherAnalysisInsightCard
                      language={language}
                      liveWeather={liveWeather}
                      fallbackWeather={currentWeather}
                      onOpenNasa={() => setCurrentTab('nasa')}
                      onOpenChat={(topic) => openChatWithTopic(topic || '')}
                    />
                  </div>
                </div>
              )}

              {/* 7. Map + Orbital Banner + Calculator + Awareness Video */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {isDesktop && (
                  <div className="lg:col-span-6">
                    <Suspense fallback={<div className="kg-skeleton h-80 w-full rounded-[20px]" />}>
                      <BangladeshDistrictMap
                        language={language}
                        selectedDistrict={effectiveDistrict}
                        onSelectDistrict={handleDistrictChange}
                        variant={theme === 'dark' ? 'dark' : 'light'}
                        compact
                        liveTemp={currentWeather.temp}
                        liveCondition={isBn ? currentWeather.conditionBn : currentWeather.conditionEn}
                      />
                    </Suspense>
                  </div>
                )}

                <div className="lg:col-span-6 space-y-6">
                  {/* Satellite Telemetry Banner */}
                  <div
                    id="nasa-earth-data-banner"
                    onClick={() => setCurrentTab('nasa')}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setCurrentTab('nasa');
                      }
                    }}
                    className="relative rounded-[20px] p-6 bg-[#14231C] border border-[var(--kg-border)] shadow-[var(--kg-shadow-card)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center justify-between gap-4 group overflow-hidden text-white"
                  >
                    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                      <img
                        src="/images/satellite_earth.jpg"
                        alt="NASA Satellite Earth Imagery"
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center opacity-35"
                      />
                      <div className="absolute inset-0 bg-[#14231C]/72" />
                    </div>

                    <div className="relative z-10 flex items-center justify-between w-full gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-11 h-11 rounded-full media-scrim-glass flex items-center justify-center shrink-0">
                          <Satellite className="w-5 h-5 stroke-[1.75] text-[#D9E8A0]" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-[16px] text-white tracking-tight truncate">
                            {isBn ? 'স্যাটেলাইট আর্থ কনসোল' : 'Satellite Observation Console'}
                          </h3>
                          <p className="text-[14px] text-white/80 truncate mt-0.5">
                            {isBn
                              ? 'লাইভ স্যাটেলাইট ঝুঁকি ও ফসল মান'
                              : `Live telemetry & crop suitability for ${effectiveDistrict}`}
                          </p>
                        </div>
                      </div>

                      <div className="w-10 h-10 rounded-full media-scrim-glass text-white flex items-center justify-center shrink-0 group-hover:bg-[#D9E8A0] group-hover:text-[#14231C] transition-colors duration-200">
                        <ChevronRight className="w-5 h-5 stroke-[1.75]" />
                      </div>
                    </div>
                  </div>

                  {/* Supplies & Profit/Loss Calculator Shortcut */}
                  <div
                    id="supplies-profit-calculator-banner"
                    onClick={() => setCurrentTab('supplies')}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setCurrentTab('supplies');
                      }
                    }}
                    className="kg-card kg-card-interactive p-6 cursor-pointer flex items-center justify-between group gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#1F6F50]/10 dark:bg-[#D9E8A0]/15 text-[#1F6F50] dark:text-[#D9E8A0] flex items-center justify-center shrink-0">
                        <TrendingUp className="w-5 h-5 stroke-[1.75]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-[16px] text-[var(--kg-text)] truncate">
                          {isBn ? 'উপকরণ খরচ ও লাভ-ক্ষতি হিসাব' : 'Supplies & Profit Calculator'}
                        </h3>
                        <p className="text-[14px] text-[var(--kg-text-muted)] mt-0.5 truncate">
                          {isBn
                            ? 'সার, বীজ ক্রয় ও ফসলের লাভ/ক্ষতি হিসাব'
                            : 'Fertilizer, seed costs & net profit tracking'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 stroke-[1.75] text-[var(--kg-text-muted)] group-hover:translate-x-0.5 transition-transform duration-200 shrink-0" />
                  </div>

                  {/* Monthly Awareness Video Card */}
                  {MONTHLY_AWARENESS_VIDEOS[0] && (() => {
                    const video = MONTHLY_AWARENESS_VIDEOS[0];
                    return (
                      <div className="kg-card overflow-hidden">
                        <div className="px-6 py-4 border-b border-[var(--kg-border)] flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-[#1F6F50]/10 dark:bg-[#D9E8A0]/15 text-[#1F6F50] dark:text-[#D9E8A0] flex items-center justify-center shrink-0">
                            <PlayCircle className="w-5 h-5 stroke-[1.75]" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-[16px] text-[var(--kg-text)] truncate">
                              {isBn ? 'এই মাসের সচেতনতামূলক ভিডিও' : 'Monthly Awareness Video'}
                            </h3>
                            <p className="text-[14px] text-[var(--kg-text-muted)] truncate">
                              {isBn ? video.monthBn : video.monthEn} · {isBn ? 'রোগ প্রতিরোধ' : 'Disease Prevention'}
                            </p>
                          </div>
                        </div>

                        <div className="bg-black w-full aspect-video">
                          <video
                            src={video.videoUrl}
                            poster="/images/crop_rice.jpg"
                            controls
                            playsInline
                            preload="none"
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="p-6 space-y-2">
                          <h4 className="font-semibold text-[16px] text-[var(--kg-text)] leading-snug">
                            {isBn ? video.titleBn : video.titleEn}
                          </h4>
                          <p className="text-[14px] text-[var(--kg-text-muted)] leading-relaxed line-clamp-2">
                            {isBn ? video.summaryBn : video.summaryEn}
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          )}

        <Suspense fallback={<ViewSkeleton />}>
          {/* VIEW: HUB / SERVICES */}
          {currentTab === 'hub' && (
            <HubView
              language={language}
              onChangeLanguage={handleLanguageChange}
              currentDistrict={currentUser.district}
              onChangeDistrict={handleDistrictChange}
              theme={theme}
              onChangeTheme={setTheme}
              onSelectService={(serviceId) => {
                if (serviceId === 'disease') setCurrentTab('scan');
                else if (serviceId === 'weather') setCurrentTab('nasa');
                else if (serviceId === 'planting') setCurrentTab('planting');
                else if (serviceId === 'crops') setCurrentTab('crops');
                else if (serviceId === 'soil') setCurrentTab('soil');
                else if (serviceId === 'market') setCurrentTab('market');
                else if (serviceId === 'yield') setCurrentTab('yield');
                else if (serviceId === 'supplies') setCurrentTab('supplies');
              }}
              onOpenChat={() => {
                setChatTopic(null);
                setIsChatOpen(true);
              }}
            />
          )}

          {/* VIEW: DEDICATED PLANTING-WINDOW ADVISORY */}
          {currentTab === 'planting' && (
            <PlantingWindowAdvisory
              language={language}
              onBack={() => setCurrentTab('home')}
              defaultDistrict={currentUser?.district || 'Rajshahi'}
              onOpenChatWithTopic={openChatWithTopic}
            />
          )}

          {/* VIEW: DEDICATED LEAF SCAN SCREEN */}
          {currentTab === 'scan' && (
            <LeafDiseaseScanner
              language={language}
              onOpenChatWithTopic={openChatWithTopic}
              onBack={() => setCurrentTab('home')}
            />
          )}

          {/* VIEW: DEDICATED NASA SATELLITE EARTH DATA */}
          {currentTab === 'nasa' && (
            <NasaEarthView
              language={language}
              onBack={() => setCurrentTab('home')}
              selectedDistrict={effectiveDistrict}
              onDistrictChange={handleDistrictChange}
              onOpenChatWithTopic={openChatWithTopic}
              onNavigateToCropGuide={handleNavigateToCrop}
            />
          )}

          {/* VIEW: DEDICATED CROP ENCYCLOPEDIA */}
          {currentTab === 'crops' && (
            <CropInfoView
              language={language}
              onBack={() => setCurrentTab('home')}
              selectedCropId={selectedCropId}
              onOpenChatWithTopic={openChatWithTopic}
            />
          )}

          {/* VIEW: DEDICATED SOIL TEST */}
          {currentTab === 'soil' && (
            <SoilTestView
              language={language}
              onBack={() => setCurrentTab('home')}
              onOpenChatWithTopic={openChatWithTopic}
            />
          )}

          {/* VIEW: DEDICATED MARKET PRICE */}
          {currentTab === 'market' && (
            <MarketPriceView
              language={language}
              onBack={() => setCurrentTab('home')}
              onOpenChatWithTopic={openChatWithTopic}
            />
          )}

          {/* VIEW: DEDICATED YIELD MAX WIZARD */}
          {currentTab === 'yield' && (
            <YieldMaxWizard
              language={language}
              onBack={() => setCurrentTab('home')}
              onOpenChatWithTopic={openChatWithTopic}
              district={currentUser.district}
            />
          )}

          {/* VIEW: DEDICATED INPUT SUPPLIES CALCULATOR */}
          {currentTab === 'supplies' && (
            <SuppliesCalculator
              language={language}
              onBack={() => setCurrentTab('home')}
              onOpenChatWithTopic={openChatWithTopic}
              currentUser={currentUser}
            />
          )}

          {/* VIEW: DEDICATED FARMER PROFILE */}
          {currentTab === 'profile' && (
            <FarmerProfileView
              language={language}
              user={currentUser}
              onUpdateUser={handleUpdateUserProfile}
              onOpenChatWithTopic={openChatWithTopic}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onLogout={handleLogout}
              onNavigateToTab={(tab: string) => setCurrentTab(tab)}
            />
          )}
        </Suspense>
        </main>
      </div>

      {/* PERSISTENT FREE-ROAMING 3D RONGU COMPANION (Auto on desktop, on-demand on mobile) */}
      {(shouldMountRongu || isRonguGuideOpen) ? (
        <Suspense fallback={null}>
          <RonguGuideOverlay
            isOpen={isRonguGuideOpen}
            currentTab={currentTab}
            language={language}
            farmerName={currentUser?.name}
            districtName={isBn ? getDistrictNameBn(effectiveDistrict) : effectiveDistrict}
            tempC={currentWeather.temp}
            showGreetingBubble={showAiPresenceBubble && currentTab === 'home'}
            isSuppressed={isChatOpen || isNotificationsOpen || isSettingsOpen}
            onDismissGreetingBubble={() => setShowAiPresenceBubble(false)}
            onStartTour={handleStartRonguGuide}
            onOpenChat={() => {
              setChatTopic(null);
              setIsChatOpen(true);
              setShowAiPresenceBubble(false);
            }}
            onClose={handleCloseRonguGuide}
            onComplete={handleCloseRonguGuide}
            onNavigateTab={(tab) => setCurrentTab(tab)}
          />
        </Suspense>
      ) : (
        !isDesktop && !isChatOpen && !isNotificationsOpen && !isSettingsOpen && (
          <button
            type="button"
            id="mobile-call-jhupu-btn"
            onClick={handleSummonJhupuOnMobile}
            className="fixed right-4 sm:right-6 bottom-[88px] lg:bottom-6 z-[38] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--kg-surface)] text-[#1F6F50] dark:text-[#D9E8A0] border border-[var(--kg-border)] shadow-[var(--kg-shadow-card)] hover:brightness-105 active:scale-95 transition-all duration-200 cursor-pointer"
            aria-label={isBn ? 'ঝুপুকে ডাকুন' : 'Call Jhupu'}
          >
            <RonguAvatar alt="Jhupu" className="w-6 h-6 object-contain shrink-0" />
            <span className="text-[14px] font-semibold whitespace-nowrap">
              {isBn ? 'ঝুপুকে ডাকুন' : 'Call Jhupu'}
            </span>
          </button>
        )
      )}

      {/* MODULE 3: GEMINI AI AGRONOMIST CHATBOT DRAWER */}
      {isChatOpen && (
        <Suspense fallback={null}>
          <GeminiChatbotDrawer
            isOpen={isChatOpen}
            onClose={() => setIsChatOpen(false)}
            language={language}
            initialPrompt={chatTopic}
            currentUser={currentUser}
            activeDistrict={effectiveDistrict}
            weatherCondition={isBn ? currentWeather.conditionBn : currentWeather.conditionEn}
            weatherTemp={currentWeather.temp}
          />
        </Suspense>
      )}

      {/* NOTIFICATIONS MODAL */}
      {isNotificationsOpen && (
        <Suspense fallback={null}>
          <NotificationsModal
            isOpen={isNotificationsOpen}
            onClose={() => setIsNotificationsOpen(false)}
            language={language}
            notifications={notifications}
            currentDistrict={effectiveDistrict}
            onMarkAllAsRead={handleMarkAllNotificationsRead}
            onRefreshDailyWeatherAlerts={() => syncWeatherNotifications(true)}
            onOpenChatWithTopic={openChatWithTopic}
          />
        </Suspense>
      )}

      {/* GLOBAL SETTINGS MODAL */}
      {isSettingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            language={language}
            onChangeLanguage={handleLanguageChange}
            currentDistrict={currentUser.district}
            onChangeDistrict={handleDistrictChange}
            theme={theme}
            onChangeTheme={setTheme}
          />
        </Suspense>
      )}

      {/* OFFLINE CONNECTIVITY INDICATOR */}
      <OfflineIndicator language={language} />

      {/* BOTTOM PERSISTENT NAVIGATION BAR */}
      <BottomNav
        currentTab={
          currentTab === 'home' || currentTab === 'hub' || currentTab === 'scan' || currentTab === 'nasa' || currentTab === 'profile'
            ? (currentTab as any)
            : 'home'
        }
        onSelectTab={(tab) => {
          setSelectedCropId(undefined);
          setCurrentTab(tab);
        }}
        language={language}
        userPhotoUrl={currentUser.photoUrl}
      />
    </div>
  );

  // IF LOGGED IN -> RENDER KRISHIGUIDE DESKTOP + MOBILE GLASSMORPHISM WORKSPACE
  return googleMapsApiKey ? (
    <APIProvider
      apiKey={googleMapsApiKey}
      language={language === 'bn' ? 'bn' : 'en'}
      region="BD"
      libraries={['marker']}
    >
      {appShell}
    </APIProvider>
  ) : (
    appShell
  );
}

export default App;
