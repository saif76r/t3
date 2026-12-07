import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { 
  Satellite, 
  Scan, 
  ArrowRight, 
  TrendingUp, 
  BookOpen, 
  ChevronRight,
  User,
  MapPin,
  Loader2,
  PlayCircle,
  Home,
  Grid,
  Calculator,
  Bot,
  X
} from 'lucide-react';
import { Language, NotificationItem, FarmerUser } from './types';
import { MONTHLY_AWARENESS_VIDEOS } from './data/awarenessVideos';
import { INITIAL_NOTIFICATIONS, getDistrictNameBn } from './data/bangladeshAgriData';
import { getLiveDateDisplay } from './data/weatherData';
import { useLiveWeather, useLiveGpsLocation } from './utils/weatherClient';
import { resolveWeatherVisualTheme } from './utils/weatherTheme';
import { 
  getRealtimeAgronomicUpdates, 
  generateDailyWeatherNotifications, 
  triggerNativePushNotification 
} from './utils/agronomicEngine';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { BangladeshDistrictMap } from './components/BangladeshDistrictMap';
import { LeafDiseaseScanner } from './components/LeafDiseaseScanner';
import { GeminiChatbotDrawer } from './components/GeminiChatbotDrawer';
import { NasaEarthView } from './components/NasaEarthView';
import { PlantingWindowAdvisory } from './components/PlantingWindowAdvisory';
import { HubView } from './components/HubView';
import { CropInfoView } from './components/CropInfoView';
import { SoilTestView } from './components/SoilTestView';
import { MarketPriceView } from './components/MarketPriceView';
import { YieldMaxWizard } from './components/YieldMaxWizard';
import { FarmerProfileView } from './components/FarmerProfileView';
import { SuppliesCalculator } from './components/SuppliesCalculator';
import { NotificationsModal } from './components/NotificationsModal';
import { SettingsModal, AppTheme } from './components/SettingsModal';
import { LoginScreen } from './components/LoginScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { DynamicIconPic } from './components/DynamicIconPic';
import {
  TodaysAiSuggestionCard,
  MyCultivationHubCard,
  TodayActivitiesCard,
  CropHealthTimelineCard,
  WeatherAnalysisInsightCard,
} from './components/CultiveqWidgets';
import { testConnection, ensureAuthenticatedUser, auth } from './lib/firebase';
import { signOut } from 'firebase/auth';
import { saveFarmerProfileToFirestore, fetchFarmerProfileFromFirestore } from './lib/firestoreService';

export function App() {
  // App Global State
  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(false);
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
      const saved = localStorage.getItem('krishi_theme_v3');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    try {
      document.documentElement.classList.toggle('dark', theme === 'dark');
      localStorage.setItem('krishi_theme_v3', theme);
    } catch (e) {
      console.warn(e);
    }
  }, [theme]);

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
  const [showAiPresenceBubble, setShowAiPresenceBubble] = useState<boolean>(true);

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
    isGpsWeather,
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

  // Firebase initialization, server connection test and auth session setup
  useEffect(() => {
    let isMounted = true;
    testConnection().then((connected) => {
      if (isMounted) {
        setIsFirebaseConnected(connected);
      }
    }).catch(() => {
      if (isMounted) setIsFirebaseConnected(false);
    });

    ensureAuthenticatedUser().then((user) => {
      if (user && currentUser) {
        saveFarmerProfileToFirestore({
          name: currentUser.name,
          phone: currentUser.phone,
          district: currentUser.district,
          farmSizeAcres: parseFloat(currentUser.landSize) || 0,
          photoUrl: currentUser.photoUrl,
          bio: currentUser.bio,
          primaryCrops: currentUser.primaryCrops,
          experienceYears: currentUser.experienceYears ? parseInt(currentUser.experienceYears, 10) : undefined,
        }).catch((e) => console.warn('Firestore profile sync note:', e));

        fetchFarmerProfileFromFirestore().then((prof) => {
          if (prof && prof.photoUrl && !currentUser.photoUrl && isMounted) {
            const updated = { ...currentUser, photoUrl: prof.photoUrl };
            try {
              localStorage.setItem('krishi_farmer_user', JSON.stringify(updated));
            } catch {}
            setCurrentUser(updated);
          }
        }).catch((e) => console.warn('Profile fetch note:', e));
      }
    }).catch((e) => console.warn('Auth note:', e));

    return () => {
      isMounted = false;
    };
  }, [currentUser]);

  // IF NOT LOGGED IN -> CHECK IF WELCOME / LANGUAGE STEP IS COMPLETED FIRST
  if (!currentUser) {
    if (!hasCompletedWelcome) {
      return (
        <WelcomeScreen
          language={language}
          onSelectLanguage={handleLanguageChange}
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
      />
    );
  }

  // Live Date for the logged-in Farmer's district
  const liveDate = getLiveDateDisplay(language === 'bn');
  const toBnDigits = (val: number | string) =>
    String(val).replace(/\d/g, (ch) => '০১২৩৪৫৬৭৮৯'[parseInt(ch, 10)]);

  const weatherTheme = resolveWeatherVisualTheme({
    conditionEn: currentWeather.conditionEn,
    iconSrc: currentWeather.iconSrc,
    rainChance: currentWeather.rainChance,
    cloudCover: liveWeather?.current?.cloudCover,
    temp: currentWeather.temp,
  });

  const desktopSidebarItems = [
    { id: 'home', labelBn: 'হোম ড্যাশবোর্ড', labelEn: 'Home Dashboard', icon: Home },
    { id: 'scan', labelBn: 'পাতার রোগ স্ক্যান', labelEn: 'Disease Scan', icon: Scan },
    { id: 'nasa', labelBn: 'স্যাটেলাইট ও মানচিত্র', labelEn: 'Satellite & Map', icon: Satellite },
    { id: 'hub', labelBn: 'সকল কৃষি সার্ভিস', labelEn: 'Services Hub', icon: Grid },
    { id: 'crops', labelBn: 'ফসল তথ্য ভাণ্ডার', labelEn: 'Crop Library', icon: BookOpen },
    { id: 'supplies', labelBn: 'খরচ ও লাভ হিসাব', labelEn: 'Profit Calculator', icon: Calculator },
    { id: 'profile', labelBn: 'কৃষক প্রোফাইল', labelEn: 'Farmer Profile', icon: User },
  ];

  const googleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  // IF LOGGED IN -> RENDER KRISHIGUIDE DESKTOP + MOBILE GLASSMORPHISM WORKSPACE
  return (
    <APIProvider
      apiKey={googleMapsApiKey}
      language={language === 'bn' ? 'bn' : 'en'}
      region="BD"
      libraries={['marker']}
    >
    <div className="min-h-screen w-full relative overflow-x-hidden text-[#0F172A] dark:text-slate-100 flex flex-col selection:bg-[#4E9F3D] selection:text-white">
      {/* Live Weather-Reactive Scenic Crop-Field & Misty Hills Backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <img
          src={weatherTheme.sceneImage}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.03] blur-[2px] opacity-80 dark:opacity-90 transition-all duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/35 via-emerald-50/45 to-emerald-100/65 dark:from-[#061A11]/55 dark:via-[#082217]/48 dark:to-[#04120C]/82" />
      </div>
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
        activeDistrict={effectiveDistrict}
        onClickDistrict={() => setCurrentTab('nasa')}
        isFirebaseConnected={isFirebaseConnected}
      />

      {/* Responsive Desktop Shell: Sticky Left Glass Sidebar + Main Glass Bento Workspace */}
      <div className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:flex lg:items-start lg:gap-6">
        {/* Desktop Persistent Left Glass Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 sticky top-[76px] h-[calc(100vh-96px)] flex-col justify-between glass-panel rounded-3xl p-4 my-5">
          <div className="space-y-4 overflow-y-auto pr-0.5">
            {/* Compact Farmer Identity Card */}
            <button
              type="button"
              onClick={() => setCurrentTab('profile')}
              className="w-full text-left p-3 rounded-2xl glass-panel-subtle hover:bg-white/65 dark:hover:bg-white/10 flex items-center gap-3 transition-all cursor-pointer"
            >
              <div className="w-10 h-10 rounded-full bg-[#0B5334] text-white flex items-center justify-center flex-shrink-0 overflow-hidden ring-2 ring-emerald-600/20 dark:ring-emerald-400/30">
                {currentUser.photoUrl ? (
                  <img
                    src={currentUser.photoUrl}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">{currentUser.name}</p>
                <p className="text-[11px] text-[#0B5334] dark:text-emerald-300 font-semibold flex items-center gap-1 truncate mt-0.5">
                  <MapPin className="w-3 h-3 flex-shrink-0" />
                  <span className="truncate">{isBn ? getDistrictNameBn(effectiveDistrict) : effectiveDistrict}</span>
                </p>
              </div>
            </button>

            {/* Primary Navigation */}
            <nav className="space-y-1" aria-label="Desktop Navigation">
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
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'glass-hero-emerald text-white shadow-md'
                        : 'text-slate-800 dark:text-slate-200 hover:bg-white/45 dark:hover:bg-white/10 hover:text-[#0B5334] dark:hover:text-emerald-300'
                    }`}
                  >
                    <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-[#D8E9A8]' : 'text-slate-600 dark:text-slate-400'}`} />
                    <span className="truncate">{isBn ? item.labelBn : item.labelEn}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar AI Agronomist Presence Panel */}
          <div className="pt-3 border-t border-white/50 dark:border-white/15">
            <div className="rounded-2xl glass-hero-emerald text-white p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-[#D8E9A8]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black truncate">{isBn ? 'এআই কৃষিবিদ সক্রিয়' : 'AI Agronomist Ready'}</p>
                  <p className="text-[10px] text-emerald-100/80 truncate">
                    {isBn ? 'সার, রোগ ও আবহাওয়া সহায়তা' : '24/7 crop & weather advice'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setChatTopic(null);
                  setIsChatOpen(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-[#D8E9A8] hover:bg-white text-[#0B3B24] text-xs font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{isBn ? 'সরাসরি প্রশ্ন করুন' : 'Ask AI Now'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Screen Container */}
        <main className="flex-1 min-w-0 max-w-6xl w-full mx-auto pt-4 sm:pt-5 pb-28 sm:pb-32 lg:pb-12 overflow-x-hidden">
          {/* VIEW: HOME */}
          {currentTab === 'home' && (
            <div className="space-y-5">
              {/* Atmospheric Greeting & Location Bar */}
              <header className="px-1 pt-0.5 flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate leading-tight drop-shadow-xs">
                    {isBn ? `স্বাগতম, ${currentUser.name}` : `Welcome, ${currentUser.name}`}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-emerald-100/80 font-medium mt-0.5 truncate">
                    {liveDate.fullDateFormatted} ·{' '}
                    <span className="font-bold text-[#0B5334] dark:text-[#BFE84C]">
                      {isBn ? getDistrictNameBn(effectiveDistrict) : effectiveDistrict}
                    </span>{' '}
                    · {isBn ? weatherTheme.atmosphereLabelBn : weatherTheme.atmosphereLabelEn}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCurrentTab('scan')}
                    className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full glass-hero-emerald hover:brightness-110 active:scale-95 text-white text-xs font-bold transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Scan className="w-4 h-4 text-[#BFE84C]" />
                    <span>{isBn ? 'পাতার রোগ স্ক্যান' : 'Scan Crop'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentTab('profile')}
                    title={isBn ? 'প্রোফাইল দেখতে ক্লিক করুন' : 'View farmer profile'}
                    className="lg:hidden w-10 h-10 rounded-full bg-[#0B5334] text-white flex items-center justify-center shrink-0 shadow-md overflow-hidden cursor-pointer ring-2 ring-white/40"
                  >
                    {currentUser.photoUrl ? (
                      <img
                        src={currentUser.photoUrl}
                        alt={currentUser.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-white" />
                    )}
                  </button>
                </div>
              </header>

              {/* Desktop Two-Column Bento Workspace */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Primary Left Column (7 cols on Desktop) */}
                <div className="lg:col-span-7 space-y-5">
                  {/* Cultiveq Atmospheric Weather Hero Card */}
                  <div
                    id="hero-todays-weather-widget"
                    onClick={() => setCurrentTab('nasa')}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setCurrentTab('nasa');
                      }
                    }}
                    title={isBn ? 'সম্পূর্ণ ৭ দিনের আবহাওয়া ও স্যাটেলাইট তথ্য দেখুন' : 'View Satellite Climate & 7-day forecast'}
                    className="group w-full text-left rounded-3xl text-white p-5 sm:p-6 transition-all duration-300 cursor-pointer relative overflow-hidden hover:-translate-y-0.5 active:scale-[0.995] border border-white/25 shadow-[0_22px_50px_-18px_rgba(4,20,13,0.65)]"
                  >
                    {/* Live Time-of-Day & Weather Scenic Field */}
                    <img
                      src={weatherTheme.sceneImage}
                      alt={isBn ? weatherTheme.sceneAltBn : weatherTheme.sceneAltEn}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01] group-hover:scale-105 transition-transform duration-700 ease-out pointer-events-none"
                    />
                    <div
                      className={`absolute inset-0 pointer-events-none ${weatherTheme.scrimClass}`}
                      aria-hidden="true"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#05180F]/78 via-[#072116]/22 to-[#05180F]/38 pointer-events-none"
                      aria-hidden="true"
                    />

                    {(weatherTheme.mode === 'rainy' || weatherTheme.mode === 'storm') && (
                      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-55" aria-hidden="true">
                        {[14, 30, 48, 66, 84].map((leftPct, idx) => (
                          <span
                            key={leftPct}
                            style={{ left: `${leftPct}%`, animationDelay: `${idx * 0.22}s` }}
                            className="animate-rain-drop absolute top-0 w-[1.5px] h-7 bg-gradient-to-b from-transparent via-sky-200 to-white/85 rounded-full"
                          />
                        ))}
                      </div>
                    )}

                    <div className="relative z-10 space-y-5">
                      {/* Top Location & Forecast Link */}
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-1.5 min-w-0 text-white/90 font-semibold">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#BFE84C]" />
                          <span className="truncate">
                            {isGpsWeather && gpsLocation
                              ? isBn
                                ? gpsLocation.placeNameBn
                                : gpsLocation.placeNameEn
                              : isBn
                              ? `${getDistrictNameBn(effectiveDistrict)}, বাংলাদেশ`
                              : `${effectiveDistrict}, Bangladesh`}
                          </span>
                        </div>

                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D8E9A8] whitespace-nowrap shrink-0">
                          <span>{isBn ? '৭ দিনের পূর্বাভাস' : '7-Day Forecast'}</span>
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>

                      {/* Center Screen Split: Huge Temperature Left + Compact Weather Glass Tile Right */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-2">
                            <span className="text-5xl sm:text-6xl font-light font-mono-tabular tracking-tight text-white leading-none drop-shadow-sm">
                              {isWeatherLoading && !isWeatherLive
                                ? '--°C'
                                : isBn
                                ? `${toBnDigits(currentWeather.temp)}°C`
                                : `${currentWeather.temp}°C`}
                            </span>
                            {isWeatherLoading && !isWeatherLive && (
                              <Loader2 className="w-4 h-4 animate-spin text-[#BFE84C]" />
                            )}
                          </div>
                          <p className="text-sm font-bold text-white/95 mt-1.5 truncate">
                            {isBn ? currentWeather.conditionBn : currentWeather.conditionEn}
                          </p>
                        </div>

                        {/* Compact Frosted Weather Capsule (Matches Center Screenshot Top-Right) */}
                        <div className="rounded-2xl bg-black/28 backdrop-blur-xl border border-white/20 px-4 py-3 flex items-center gap-3.5 self-start sm:self-auto">
                          <img
                            src={currentWeather.iconSrc}
                            alt={currentWeather.conditionEn}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.4)] shrink-0"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/icons/weather/partly-cloudy.svg';
                            }}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white whitespace-nowrap">
                              {isBn
                                ? `বৃষ্টির ঝুঁকি ${toBnDigits(currentWeather.rainChance)}%`
                                : `Rain Chance ${currentWeather.rainChance}%`}
                            </p>
                            <p className="text-[11px] font-mono-tabular text-white/80 mt-0.5 whitespace-nowrap">
                              {(() => {
                                const maxT = liveWeather?.forecast7d?.[0]?.tempMax ?? currentWeather.temp + 2;
                                const minT = liveWeather?.forecast7d?.[0]?.tempMin ?? Math.max(12, currentWeather.temp - 4);
                                return isBn
                                  ? `↑ ${toBnDigits(Math.round(maxT))}°   ↓ ${toBnDigits(Math.round(minT))}°`
                                  : `↑ ${Math.round(maxT)}°   ↓ ${Math.round(minT)}°`;
                              })()}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Hairline-Divided 4-Metric Telemetry Strip */}
                      <div className="pt-3.5 border-t border-white/18 grid grid-cols-4 gap-2 sm:gap-4">
                        <div className="min-w-0">
                          <span className="block text-[11px] font-medium text-white/75 truncate">
                            {isBn ? 'আর্দ্রতা' : 'Humidity'}
                          </span>
                          <span className="block text-sm sm:text-base font-bold font-mono-tabular text-white mt-0.5">
                            {isWeatherLoading && !isWeatherLive
                              ? '--%'
                              : isBn
                              ? `${toBnDigits(currentWeather.humidity)}%`
                              : `${currentWeather.humidity}%`}
                          </span>
                        </div>

                        <div className="min-w-0 border-l border-white/15 pl-2.5 sm:pl-4">
                          <span className="block text-[11px] font-medium text-white/75 truncate">
                            {isBn ? 'বৃষ্টিপাত' : 'Rain'}
                          </span>
                          <span className="block text-sm sm:text-base font-bold font-mono-tabular text-sky-200 mt-0.5 whitespace-nowrap">
                            {isBn
                              ? `${toBnDigits(Math.round(liveWeather?.forecast7d?.[0]?.rainMm ?? 0))} মিমি`
                              : `${Math.round(liveWeather?.forecast7d?.[0]?.rainMm ?? 0)} mm`}
                          </span>
                        </div>

                        <div className="min-w-0 border-l border-white/15 pl-2.5 sm:pl-4">
                          <span className="block text-[11px] font-medium text-white/75 truncate">
                            {isBn ? 'বাতাস' : 'Wind'}
                          </span>
                          <span className="block text-sm sm:text-base font-bold font-mono-tabular text-white mt-0.5 whitespace-nowrap">
                            {isBn ? `${toBnDigits(currentWeather.windSpeed)} কিমি` : `${currentWeather.windSpeed} km/h`}
                          </span>
                        </div>

                        <div className="min-w-0 border-l border-white/15 pl-2.5 sm:pl-4">
                          <span className="block text-[11px] font-medium text-white/75 truncate">
                            {isBn ? 'মাঠের অবস্থা' : 'Field'}
                          </span>
                          <span className="block text-sm sm:text-base font-bold text-[#BFE84C] mt-0.5 truncate">
                            {currentWeather.rainChance >= 50
                              ? isBn
                                ? 'সতর্ক'
                                : 'Hold'
                              : isBn
                              ? 'অনুকূল'
                              : 'Optimal'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Today's AI Suggestion (3 Frosted Rows matching Center Screenshot) */}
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

                  {/* My Cultivation Hub (Real Crop Thumbnails & Seasonal Care) */}
                  <MyCultivationHubCard
                    language={language}
                    currentUser={currentUser}
                    agronomicUpdates={agronomicUpdates}
                    onSelectCrop={handleNavigateToCrop}
                    onOpenHub={() => setCurrentTab('hub')}
                  />

                  {/* 7-Day Weather Analysis Bar Chart & AI Weather Insight */}
                  <WeatherAnalysisInsightCard
                    language={language}
                    liveWeather={liveWeather}
                    fallbackWeather={currentWeather}
                    onOpenNasa={() => setCurrentTab('nasa')}
                    onOpenChat={(topic) => openChatWithTopic(topic || '')}
                  />

                  {/* Quick Services Compact Glass Row */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                        {isBn ? 'দ্রুত কৃষি সেবা' : 'Quick Agri Services'}
                      </h2>
                      <button
                        type="button"
                        onClick={() => setCurrentTab('hub')}
                        className="text-xs font-bold text-[#0B5334] dark:text-[#BFE84C] hover:underline cursor-pointer"
                      >
                        {isBn ? 'সব দেখুন →' : 'View all →'}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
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
                          className="p-3 glass-panel hover:bg-white/80 dark:hover:bg-white/14 hover:-translate-y-0.5 active:scale-[0.98] rounded-2xl text-center flex flex-col items-center justify-center transition-all group cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-full bg-white/60 dark:bg-white/12 border border-white/75 dark:border-white/20 flex items-center justify-center mb-1.5 overflow-hidden group-hover:scale-105 transition-transform">
                            <DynamicIconPic
                              name={svc.pic}
                              alt={svc.en}
                              className={svc.pic === 'weather' ? 'w-7 h-7 object-contain' : 'w-full h-full object-cover rounded-full'}
                            />
                          </div>
                          <span className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight truncate w-full">
                            {isBn ? svc.bn : svc.en}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column (5 cols on Desktop) */}
                <div className="lg:col-span-5 space-y-5">
                  {/* Today Activities Interactive Checklist */}
                  <TodayActivitiesCard language={language} weather={currentWeather} />

                  {/* Crop Health Timeline Circular Ring & Farm Land */}
                  <CropHealthTimelineCard
                    language={language}
                    currentUser={currentUser}
                    onNavigateTab={(tab) => setCurrentTab(tab)}
                  />

                  {/* Interactive 64-District Bangladesh Google Satellite Map */}
                  <BangladeshDistrictMap
                    language={language}
                    selectedDistrict={effectiveDistrict}
                    onSelectDistrict={handleDistrictChange}
                    variant={theme === 'dark' ? 'dark' : 'light'}
                    compact
                    liveTemp={currentWeather.temp}
                    liveCondition={isBn ? currentWeather.conditionBn : currentWeather.conditionEn}
                  />

                  {/* Orbital Glass Satellite Telemetry Card */}
                  <div
                    id="nasa-earth-data-banner"
                    onClick={() => setCurrentTab('nasa')}
                    className="relative rounded-3xl p-4 sm:p-5 glass-dark-orbital hover:brightness-110 transition-all duration-300 cursor-pointer flex items-center justify-between group overflow-hidden text-white"
                  >
                    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                      <img
                        src="/images/satellite_earth.jpg"
                        alt="NASA Satellite Earth Imagery"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center opacity-40 group-hover:scale-105 transition-transform duration-700 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#061813]/92 via-[#07211A]/82 to-[#092926]/65" />
                    </div>

                    <div className="relative z-10 flex items-center justify-between w-full gap-3">
                      <div className="flex items-center space-x-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-white/12 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/25 group-hover:scale-105 transition-transform">
                          <Satellite className="w-5 h-5 text-[#BFE84C]" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-mono-tabular uppercase tracking-widest text-[#BFE84C] font-semibold truncate">
                            MODIS MOD13Q1 · NASA POWER · IMERG
                          </p>
                          <h3 className="font-extrabold text-sm text-white tracking-tight truncate mt-0.5">
                            {isBn ? 'স্যাটেলাইট আর্থ কনসোল' : 'Satellite Observation Console'}
                          </h3>
                          <p className="text-xs text-emerald-100/75 truncate">
                            {isBn
                              ? `${getDistrictNameBn(effectiveDistrict)} জেলার স্যাটেলাইট ঝুঁকি ও ফসল মান`
                              : `Live telemetry & crop suitability for ${effectiveDistrict}`}
                          </p>
                        </div>
                      </div>

                      <div className="w-8 h-8 rounded-full bg-white/12 border border-white/20 text-white flex items-center justify-center shrink-0 group-hover:bg-[#BFE84C] group-hover:text-slate-950 transition-all">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  {/* Supplies & Profit/Loss Calculator Shortcut */}
                  <div
                    id="supplies-profit-calculator-banner"
                    onClick={() => setCurrentTab('supplies')}
                    className="glass-panel rounded-2xl p-4 hover:bg-white/80 dark:hover:bg-white/14 transition-all cursor-pointer flex items-center justify-between group gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full glass-hero-emerald text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <TrendingUp className="w-4 h-4 text-[#BFE84C]" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-[#0B5334] dark:group-hover:text-[#BFE84C] transition-colors truncate">
                          {isBn ? 'উপকরণ খরচ ও লাভ-ক্ষতি হিসাব' : 'Supplies & Profit Calculator'}
                        </h3>
                        <p className="text-[11px] text-slate-600 dark:text-emerald-100/70 mt-0.5 truncate">
                          {isBn
                            ? 'সার, বীজ ক্রয় ও ফসলের লাভ/ক্ষতি হিসাব'
                            : 'Fertilizer, seed costs & net profit tracking'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>

                  {/* Monthly Awareness Video Card */}
                  {MONTHLY_AWARENESS_VIDEOS[0] && (() => {
                    const video = MONTHLY_AWARENESS_VIDEOS[0];
                    return (
                      <div className="glass-panel rounded-3xl overflow-hidden">
                        <div className="px-4 py-3 border-b border-slate-900/10 dark:border-white/12 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full glass-hero-emerald text-[#BFE84C] flex items-center justify-center shrink-0">
                              <PlayCircle className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                                {isBn ? 'এই মাসের সচেতনতামূলক ভিডিও' : 'Monthly Awareness Video'}
                              </h3>
                              <p className="text-[11px] text-slate-600 dark:text-emerald-100/70 truncate">
                                {isBn ? video.monthBn : video.monthEn} · {isBn ? 'রোগ প্রতিরোধ' : 'Disease Prevention'}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-black w-full aspect-video">
                          <video
                            src={video.videoUrl}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="p-4 space-y-1.5">
                          <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white leading-snug">
                            {isBn ? video.titleBn : video.titleEn}
                          </h4>
                          <p className="text-[11px] text-slate-600 dark:text-emerald-100/75 leading-relaxed line-clamp-2">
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

        {/* VIEW: HUB / SERVICES (Screenshots 10) */}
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

        {/* VIEW: DEDICATED PLANTING-WINDOW ADVISORY (Killer Demo) */}
        {currentTab === 'planting' && (
          <PlantingWindowAdvisory
            language={language}
            onBack={() => setCurrentTab('home')}
            defaultDistrict={currentUser?.district || 'Rajshahi'}
            onOpenChatWithTopic={openChatWithTopic}
          />
        )}

        {/* VIEW: DEDICATED LEAF SCAN SCREEN (Screenshots 7, 8, 9) */}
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
        </main>
      </div>

      {/* FLOATING AI FIRST-MESSAGE PRESENCE BUBBLE + LAUNCHER (Bottom-Right) */}
      <div className="fixed bottom-[78px] sm:bottom-20 lg:bottom-6 right-3 sm:right-6 z-30 flex flex-col items-end gap-2.5 max-w-[300px] sm:max-w-[330px]">
        {showAiPresenceBubble && !isChatOpen && (
          <div className="glass-panel rounded-2xl p-3.5 shadow-[0_14px_34px_-10px_rgba(11,83,52,0.32)] border border-emerald-400/40 relative animate-in fade-in slide-in-from-bottom-2 duration-300">
            <button
              type="button"
              onClick={() => setShowAiPresenceBubble(false)}
              aria-label="Dismiss AI greeting"
              className="absolute top-2 right-2 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div
              onClick={() => {
                setChatTopic(null);
                setIsChatOpen(true);
                setShowAiPresenceBubble(false);
              }}
              className="cursor-pointer pr-5 space-y-1.5"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-black text-[#0B5334] dark:text-emerald-300">
                <Bot className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{isBn ? 'এআই কৃষিবিদ উপস্থিত' : 'AI Agronomist Ready'}</span>
              </div>
              <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                {isBn
                  ? `আসসালামু আলাইকুম${currentUser?.name ? ` ${currentUser.name} ভাই` : ''}! ${getDistrictNameBn(effectiveDistrict)} জেলার (${toBnDigits(currentWeather.temp)}°C) আবহাওয়া ও ফসল নিয়ে যেকোনো প্রশ্ন করুন।`
                  : `Hello${currentUser?.name ? ` ${currentUser.name}` : ''}! Ready with ${effectiveDistrict} (${currentWeather.temp}°C) weather & crop advice — tap to chat.`}
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0B5334] dark:text-emerald-300">
                <span>{isBn ? 'কথা শুরু করুন' : 'Start conversation'}</span>
                <ArrowRight className="w-3 h-3" />
              </span>
            </div>
          </div>
        )}

        <button
          id="floating-ai-agronomist-btn"
          type="button"
          onClick={() => {
            setChatTopic(null);
            setIsChatOpen(true);
            setShowAiPresenceBubble(false);
          }}
          className="relative group glass-hero-emerald hover:brightness-110 active:scale-95 text-white p-2.5 sm:px-3.5 sm:py-2.5 rounded-full shadow-xl flex items-center justify-center border-2 border-[#D8E9A8]/85 transition-all cursor-pointer"
          aria-label="Open AI Agronomist Chat"
          title={isBn ? 'এআই কৃষিবিদকে প্রশ্ন করুন' : 'Ask AI Agronomist'}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden flex items-center justify-center border border-white/25 flex-shrink-0">
            <DynamicIconPic name="bot" alt="AI Agronomist" className="w-full h-full object-cover rounded-full" />
          </div>
          <span className="hidden sm:inline text-xs font-extrabold pl-2 pr-1 whitespace-nowrap">
            {isBn ? 'এআই কৃষিবিদ' : 'AI Agronomist'}
          </span>
        </button>
      </div>

      {/* MODULE 3: GEMINI AI AGRONOMIST CHATBOT DRAWER */}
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

      {/* NOTIFICATIONS MODAL (Screenshot 21) */}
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

      {/* GLOBAL SETTINGS MODAL */}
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
    </APIProvider>
  );
}

export default App;
