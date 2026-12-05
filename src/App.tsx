import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Satellite, 
  Scan, 
  Calendar, 
  ArrowRight, 
  TrendingUp, 
  FlaskRound as Flask, 
  BookOpen, 
  ChevronRight,
  Bot,
  CloudRain,
  Droplets,
  Wind,
  User,
  RefreshCw,
  Sparkles,
  MapPin,
  Loader2,
  PlayCircle
} from 'lucide-react';
import { Language, NotificationItem, FarmerUser } from './types';
import { MONTHLY_AWARENESS_VIDEOS } from './data/awarenessVideos';
import { INITIAL_NOTIFICATIONS, getDistrictNameBn } from './data/bangladeshAgriData';
import { getLiveDateDisplay } from './data/weatherData';
import { useLiveWeather, useLiveGpsLocation } from './utils/weatherClient';
import { 
  getRealtimeAgronomicUpdates, 
  generateDailyWeatherNotifications, 
  triggerNativePushNotification 
} from './utils/agronomicEngine';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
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
import { SettingsModal } from './components/SettingsModal';
import { LoginScreen } from './components/LoginScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { DynamicIconPic } from './components/DynamicIconPic';
import { testConnection, ensureAuthenticatedUser, auth } from './lib/firebase';
import { signOut } from 'firebase/auth';
import { saveFarmerProfileToFirestore, fetchFarmerProfileFromFirestore } from './lib/firestoreService';

export function App() {
  // App Global State
  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(false);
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

  // Chat Drawer State
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [chatTopic, setChatTopic] = useState<string | null>(null);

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
  const [agronomicRefreshCount, setAgronomicRefreshCount] = useState<number>(0);
  const agronomicUpdates = useMemo(() => {
    return getRealtimeAgronomicUpdates(
      effectiveDistrict || 'Rajshahi',
      currentUser?.primaryCrop,
      new Date()
    );
  }, [effectiveDistrict, currentUser?.primaryCrop, agronomicRefreshCount, liveWeather?.observedAt]);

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

  // IF LOGGED IN -> RENDER KRISHIGUIDE MOBILE APP
  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F5F7F8] text-[#111827] flex flex-col font-sans selection:bg-[#4E9F3D] selection:text-white">
      {/* Top Navbar */}
      <Navbar
        language={language}
        onToggleLanguage={() => setLanguage((prev) => (prev === 'bn' ? 'en' : 'bn'))}
        unreadNotifications={unreadNotificationsCount}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenChat={() => {
          setChatTopic(null);
          setIsChatOpen(true);
        }}
        isFirebaseConnected={isFirebaseConnected}
      />

      {/* Main Screen Container */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-3 sm:px-4 pt-3 sm:pt-4 pb-32 sm:pb-36 overflow-x-hidden">
        
        {/* VIEW: HOME */}
        {currentTab === 'home' && (
          <div className="space-y-4 sm:space-y-5">
            {/* Clean Greeting Header + Profile Avatar */}
            <header className="flex items-center justify-between gap-3 pt-1">
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-[26px] font-black text-gray-900 tracking-tight truncate leading-tight">
                  {isBn ? `স্বাগতম ${currentUser.name},` : `Welcome ${currentUser.name},`}
                </h1>
                <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5 truncate">
                  {isBn ? 'আপনার জন্য আজকের পরামর্শ' : "Today's advice for you"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCurrentTab('profile')}
                title={isBn ? 'প্রোফাইল দেখতে বা ছবি পরিবর্তন করতে ক্লিক করুন' : 'Click to view profile or change photo'}
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#0B5334] hover:bg-[#084229] text-white flex items-center justify-center flex-shrink-0 shadow-sm overflow-hidden transition-all active:scale-95 cursor-pointer ring-2 ring-emerald-900/10"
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
            </header>

            {/* Dark Forest-Green Live Weather Card */}
            <button
              type="button"
              id="hero-todays-weather-widget"
              onClick={() => setCurrentTab('nasa')}
              title={isBn ? 'সম্পূর্ণ ৭ দিনের আবহাওয়া ও স্যাটেলাইট তথ্য দেখতে ক্লিক করুন' : 'View Satellite Climate & 7-day weather forecast'}
              className="w-full text-left rounded-[22px] bg-gradient-to-br from-[#0C5A38] via-[#0B5334] to-[#084128] hover:brightness-105 active:scale-[0.995] text-white p-3.5 sm:p-5 shadow-[0_12px_28px_-10px_rgba(11,83,52,0.45)] transition-all cursor-pointer flex items-center justify-between gap-2.5 sm:gap-3"
            >
              <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
                <div className="w-11 h-11 sm:w-14 sm:h-14 flex-shrink-0 flex items-center justify-center">
                  <img
                    src={currentWeather.iconSrc}
                    alt={currentWeather.conditionEn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.22)]"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/icons/weather/partly-cloudy.svg';
                    }}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <span className="text-[28px] sm:text-[34px] font-black tracking-tight leading-none tabular-nums">
                      {isWeatherLoading && !isWeatherLive
                        ? '--°C'
                        : isBn
                        ? `${toBnDigits(currentWeather.temp)}°C`
                        : `${currentWeather.temp}°C`}
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 rounded-full border border-white/40 bg-white/10 text-white inline-flex items-center gap-1 flex-shrink-0">
                      {isWeatherLoading && !isWeatherLive && (
                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      )}
                      {isBn ? 'লাইভ' : 'Live'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-white/95 mt-1 truncate">
                    {isBn ? currentWeather.conditionBn : currentWeather.conditionEn}
                  </p>
                  <p className="text-[11px] sm:text-xs text-emerald-100/80 flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">
                      {isGpsWeather && gpsLocation
                        ? isBn
                          ? gpsLocation.placeNameBn
                          : gpsLocation.placeNameEn
                        : isBn
                        ? `${getDistrictNameBn(effectiveDistrict)}, বাংলাদেশ`
                        : `${effectiveDistrict}, Bangladesh`}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 sm:gap-6 flex-shrink-0 pl-1 sm:pl-2">
                <div className="text-center">
                  <span className="block text-[10px] sm:text-[11px] text-emerald-100/75 font-medium">
                    {isBn ? 'আর্দ্রতা' : 'Humidity'}
                  </span>
                  <span className="block text-sm sm:text-lg font-black text-white tabular-nums mt-0.5">
                    {isWeatherLoading && !isWeatherLive
                      ? '--%'
                      : isBn
                      ? `${toBnDigits(currentWeather.humidity)}%`
                      : `${currentWeather.humidity}%`}
                  </span>
                </div>
                <div className="text-center">
                  <span className="block text-[10px] sm:text-[11px] text-emerald-100/75 font-medium">
                    {isBn ? 'বৃষ্টিপাত' : 'Rainfall'}
                  </span>
                  <span className="block text-sm sm:text-lg font-black text-amber-300 tabular-nums mt-0.5 whitespace-nowrap">
                    {isBn
                      ? `${toBnDigits(Math.round(liveWeather?.forecast7d?.[0]?.rainMm ?? 0))} মিমি`
                      : `${Math.round(liveWeather?.forecast7d?.[0]?.rainMm ?? 0)} mm`}
                  </span>
                </div>
              </div>
            </button>

            {/* Satellite Climate Data Banner Card (Preserved Exact Design) */}
            <div
              id="nasa-earth-data-banner"
              onClick={() => setCurrentTab('nasa')}
              className="relative rounded-2xl p-3.5 sm:p-4 border border-blue-900/30 shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer flex items-center justify-between group overflow-hidden text-white"
            >
              {/* Background Satellite Earth Image with Precision Overlay */}
              <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                <img
                  src="/images/satellite_earth.jpg"
                  alt="NASA Satellite Earth Imagery"
                  className="w-full h-full object-cover object-center scale-100 group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                {/* Multi-layer Dark Gradient: Keeps text 100% crystal clear & readable */}
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/88 to-blue-950/75" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-cyan-500/10" />
              </div>

              {/* Foreground Card Content */}
              <div className="relative z-10 flex items-center justify-between w-full gap-2.5">
                <div className="flex items-center space-x-3 sm:space-x-3.5 min-w-0">
                  {/* Satellite Climate Badge Icon */}
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-cyan-500/25 to-blue-600/35 backdrop-blur-sm flex items-center justify-center flex-shrink-0 shadow-lg border border-cyan-400/40 group-hover:border-cyan-300 group-hover:scale-105 transition-all ring-2 ring-blue-500/20">
                    <Satellite className="w-6 h-6 text-cyan-300" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center space-x-1.5 flex-wrap gap-1">
                      <h3 className="font-black text-sm sm:text-base text-white group-hover:text-cyan-200 transition-colors tracking-tight truncate">
                        {isBn ? 'স্যাটেলাইট ক্লাইমেট তথ্য' : 'Satellite Climate Data'}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[10px] bg-blue-500/30 border border-blue-400/40 text-cyan-200 font-bold px-2 py-0.5 rounded-full flex-shrink-0 backdrop-blur-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        Live MODIS
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 group-hover:text-slate-100 transition-colors mt-0.5 truncate font-normal">
                      {isBn
                        ? `${getDistrictNameBn(effectiveDistrict)} জেলার স্যাটেলাইট ক্লাইমেট, ঝুঁকি ও ফসল উপযুক্ততা যাচাই`
                        : `Satellite climatology, risk analysis & crop suitability for ${effectiveDistrict}`}
                    </p>
                  </div>
                </div>

                {/* Right Arrow Button */}
                <div className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-all flex-shrink-0 group-hover:bg-cyan-500 group-hover:text-slate-950 group-hover:border-cyan-400 shadow-md">
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>

            {/* Quick Actions 3x2 Grid matching Reference Screenshot */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-black text-gray-900 tracking-tight">
                  {isBn ? 'দ্রুত ব্যবহার করুন' : 'Quick Actions'}
                </h2>
                <button
                  type="button"
                  onClick={() => setCurrentTab('hub')}
                  className="text-xs font-bold text-[#0B5334] hover:underline cursor-pointer"
                >
                  {isBn ? 'সব দেখুন →' : 'View all →'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {/* 1. Disease Detection */}
                <button
                  type="button"
                  onClick={() => setCurrentTab('scan')}
                  className="p-3 bg-white hover:bg-emerald-50/70 active:scale-[0.98] rounded-2xl border border-gray-200/80 text-center flex flex-col items-center justify-center transition-all group shadow-2xs cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-2 overflow-hidden group-hover:scale-105 transition-transform">
                    <DynamicIconPic
                      name="disease"
                      alt="Disease Diagnostics"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                  <span className="text-xs font-bold text-gray-800 leading-tight">
                    {isBn ? 'রোগ শনাক্ত করণ' : 'Disease Scan'}
                  </span>
                </button>

                {/* 2. Crop Info */}
                <button
                  type="button"
                  onClick={() => setCurrentTab('crops')}
                  className="p-3 bg-white hover:bg-emerald-50/70 active:scale-[0.98] rounded-2xl border border-gray-200/80 text-center flex flex-col items-center justify-center transition-all group shadow-2xs cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-2 overflow-hidden group-hover:scale-105 transition-transform">
                    <DynamicIconPic
                      name="crops"
                      alt="Crop Info"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                  <span className="text-xs font-bold text-gray-800 leading-tight">
                    {isBn ? 'ফসল তথ্য' : 'Crop Info'}
                  </span>
                </button>

                {/* 3. Soil Test */}
                <button
                  type="button"
                  onClick={() => setCurrentTab('soil')}
                  className="p-3 bg-white hover:bg-emerald-50/70 active:scale-[0.98] rounded-2xl border border-gray-200/80 text-center flex flex-col items-center justify-center transition-all group shadow-2xs cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-2 overflow-hidden group-hover:scale-105 transition-transform">
                    <DynamicIconPic
                      name="soil"
                      alt="Soil Test"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                  <span className="text-xs font-bold text-gray-800 leading-tight">
                    {isBn ? 'মাটি পরীক্ষা' : 'Soil Test'}
                  </span>
                </button>

                {/* 4. Weather */}
                <button
                  type="button"
                  onClick={() => setCurrentTab('nasa')}
                  className="p-3 bg-white hover:bg-emerald-50/70 active:scale-[0.98] rounded-2xl border border-gray-200/80 text-center flex flex-col items-center justify-center transition-all group shadow-2xs cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center mb-2 p-1.5 overflow-hidden group-hover:scale-105 transition-transform">
                    <DynamicIconPic
                      name="weather"
                      alt="Weather"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-xs font-bold text-gray-800 leading-tight">
                    {isBn ? 'আবহাওয়া' : 'Weather'}
                  </span>
                </button>

                {/* 5. Market Price */}
                <button
                  type="button"
                  onClick={() => setCurrentTab('market')}
                  className="p-3 bg-white hover:bg-emerald-50/70 active:scale-[0.98] rounded-2xl border border-gray-200/80 text-center flex flex-col items-center justify-center transition-all group shadow-2xs cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center mb-2 overflow-hidden group-hover:scale-105 transition-transform">
                    <DynamicIconPic
                      name="market"
                      alt="Market Price"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                  <span className="text-xs font-bold text-gray-800 leading-tight">
                    {isBn ? 'বাজারদর' : 'Market Price'}
                  </span>
                </button>

                {/* 6. Yield Max */}
                <button
                  type="button"
                  onClick={() => setCurrentTab('yield')}
                  className="p-3 bg-white hover:bg-emerald-50/70 active:scale-[0.98] rounded-2xl border border-gray-200/80 text-center flex flex-col items-center justify-center transition-all group shadow-2xs cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center mb-2 overflow-hidden group-hover:scale-105 transition-transform">
                    <DynamicIconPic
                      name="yield"
                      alt="Yield Max"
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                  <span className="text-xs font-bold text-gray-800 leading-tight">
                    {isBn ? 'উৎপাদন বৃদ্ধি' : 'Yield Max'}
                  </span>
                </button>
              </div>
            </div>

            {/* AI Advisory Card ("AI পরামর্শ পান") matching Reference Screenshot */}
            <div className="bg-[#F1F6F3] border border-emerald-200/80 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3.5">
              <div className="min-w-0 flex-1">
                <h3 className="text-base sm:text-lg font-black text-gray-900 leading-tight">
                  {isBn ? 'AI পরামর্শ পান' : 'Get AI Advice'}
                </h3>
                <p className="text-xs sm:text-[13px] text-gray-600 mt-1 leading-relaxed max-w-[34ch]">
                  {isBn
                    ? 'ফসলের রোগ, সঠিক সার ও ফলন বৃদ্ধিতে এআই বিশেষজ্ঞের সাথে সরাসরি কথা বলুন'
                    : 'Talk directly with our AI agronomist about diseases, fertilizer & higher yields.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setChatTopic(null);
                    setIsChatOpen(true);
                  }}
                  className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0B5334] hover:bg-[#084229] active:scale-95 text-white rounded-full text-xs sm:text-sm font-bold transition-all shadow-sm cursor-pointer"
                >
                  <span>{isBn ? 'কথা বলুন' : 'Start Chat'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="w-22 h-22 sm:w-24 sm:h-24 rounded-2xl bg-white border border-gray-200/70 shadow-2xs overflow-hidden flex-shrink-0 flex items-center justify-center p-1">
                <DynamicIconPic
                  name="bot"
                  alt="AI Agronomist"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
            </div>

            {/* Compact Input Supplies & Profit/Loss Calculator Banner */}
            <div
              id="supplies-profit-calculator-banner"
              onClick={() => setCurrentTab('supplies')}
              className="bg-white rounded-2xl p-3.5 border border-emerald-200/90 shadow-2xs hover:shadow-sm transition-all cursor-pointer flex items-center justify-between group gap-2.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#0B5334] text-white flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                  <TrendingUp className="w-5 h-5 text-[#D8E9A8]" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-xs sm:text-sm text-gray-900 group-hover:text-[#0B5334] transition-colors truncate">
                    {isBn ? 'উপকরণ খরচ ও লাভ-ক্ষতি ক্যালকুলেটর' : 'Supplies & Profit/Loss Calculator'}
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                    {isBn
                      ? 'সার, কীটনাশক, বীজ ক্রয় ও লাভ/ক্ষতির সঠিক হিসাব'
                      : 'Fertilizer, seed costs & net profit/loss calculation'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#0B5334] group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </div>

            {/* Monthly Awareness Video Card ("এই মাসের সচেতনতামূলক ভিডিও") */}
            {MONTHLY_AWARENESS_VIDEOS[0] && (() => {
              const video = MONTHLY_AWARENESS_VIDEOS[0];
              return (
                <div className="bg-white rounded-2xl border border-emerald-200/90 shadow-xs overflow-hidden">
                  <div className="px-4 py-3 bg-[#F1F6F3] border-b border-emerald-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#0B5334] text-[#D8E9A8] flex items-center justify-center flex-shrink-0">
                        <PlayCircle className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-black text-xs sm:text-sm text-gray-900 truncate">
                          {isBn ? 'এই মাসের সচেতনতামূলক ভিডিও' : 'Monthly Awareness Video'}
                        </h3>
                        <p className="text-[11px] text-emerald-800 font-semibold truncate">
                          {isBn ? 'কৃষি সতর্কতা ও রোগ প্রতিরোধ' : 'Agricultural Disease Awareness'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-emerald-100 text-[#0B5334] border border-emerald-200 whitespace-nowrap flex-shrink-0">
                      {isBn ? video.monthBn : video.monthEn}
                    </span>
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

                  <div className="p-4 space-y-2.5">
                    <h4 className="font-black text-sm sm:text-base text-gray-900 leading-snug">
                      {isBn ? video.titleBn : video.titleEn}
                    </h4>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {isBn ? video.summaryBn : video.summaryEn}
                    </p>
                    <p className="text-[11px] font-bold text-[#0B5334] bg-emerald-50 border border-emerald-200/70 rounded-xl px-3 py-2">
                      {isBn ? video.sloganBn : video.sloganEn}
                    </p>
                  </div>
                </div>
              );
            })()}

            {/* Recent Updates ("সাম্প্রতিক আপডেট") matching Reference Screenshot */}
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-black text-base sm:text-lg text-gray-900 tracking-tight">
                    {isBn ? 'সাম্প্রতিক আপডেট' : 'Recent Updates'}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {liveDate.fullDateFormatted} · {isBn ? 'অগ্রহায়ণ-পৌষ (শীতকাল)' : `${getDistrictNameBn(currentUser.district)} Season`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setAgronomicRefreshCount((c) => c + 1)}
                  title={isBn ? 'আজকের তথ্য রিফ্রেশ করুন' : 'Refresh today recommendations'}
                  className="flex items-center gap-1 text-xs font-bold text-gray-600 hover:text-[#0B5334] transition-colors py-1 px-2 rounded-lg hover:bg-emerald-50 cursor-pointer active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isBn ? 'হালনাগাদ' : 'Refresh'}</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {agronomicUpdates.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (item.cropId) {
                        handleNavigateToCrop(item.cropId);
                      } else {
                        openChatWithTopic(isBn ? item.titleBn : item.titleEn);
                      }
                    }}
                    className="bg-white p-3 rounded-2xl border border-gray-200/80 shadow-2xs hover:shadow-md hover:border-emerald-500/50 transition-all cursor-pointer flex gap-3 items-center group"
                  >
                    <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                      <img
                        src={item.image || '/images/crop_rice.jpg'}
                        alt={item.cropTagEn}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] truncate">
                        <span className="font-bold text-[#0B5334]">
                          {isBn ? item.cropTagBn : item.cropTagEn}
                        </span>
                        <span className="text-gray-400">·</span>
                        <span className="text-gray-400 font-medium truncate">
                          {isBn ? item.dateRangeBn : item.dateRangeEn}
                        </span>
                      </div>

                      <h4 className="font-black text-xs sm:text-sm text-gray-900 leading-snug truncate mt-0.5 group-hover:text-[#0B5334] transition-colors">
                        {isBn ? item.titleBn : item.titleEn}
                      </h4>

                      <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                        {isBn ? item.weatherBriefBn : item.weatherBriefEn}
                      </p>
                    </div>

                    <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#0B5334] group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                  </div>
                ))}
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

        {/* VIEW: DEDICATED NASA SATELLITE EARTH DATA (Screenshots 5, 6) */}
        {currentTab === 'nasa' && (
          <NasaEarthView
            language={language}
            onBack={() => setCurrentTab('home')}
            selectedDistrict={effectiveDistrict}
            onOpenChatWithTopic={openChatWithTopic}
            onNavigateToCropGuide={handleNavigateToCrop}
          />
        )}

        {/* VIEW: DEDICATED CROP ENCYCLOPEDIA (Screenshots 11, 12) */}
        {currentTab === 'crops' && (
          <CropInfoView
            language={language}
            onBack={() => setCurrentTab('home')}
            selectedCropId={selectedCropId}
            onOpenChatWithTopic={openChatWithTopic}
          />
        )}

        {/* VIEW: DEDICATED SOIL TEST (Screenshot 13) */}
        {currentTab === 'soil' && (
          <SoilTestView
            language={language}
            onBack={() => setCurrentTab('home')}
            onOpenChatWithTopic={openChatWithTopic}
          />
        )}

        {/* VIEW: DEDICATED MARKET PRICE (Screenshot 14) */}
        {currentTab === 'market' && (
          <MarketPriceView
            language={language}
            onBack={() => setCurrentTab('home')}
            onOpenChatWithTopic={openChatWithTopic}
          />
        )}

        {/* VIEW: DEDICATED YIELD MAX WIZARD (Screenshots 15, 16, 17, 18) */}
        {currentTab === 'yield' && (
          <YieldMaxWizard
            language={language}
            onBack={() => setCurrentTab('home')}
            onOpenChatWithTopic={openChatWithTopic}
            district={currentUser.district}
          />
        )}

        {/* VIEW: DEDICATED INPUT SUPPLIES CALCULATOR (Screenshot 20) */}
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

      {/* FLOATING GEMINI AI AGRONOMIST BUTTON (Bottom-Right) */}
      <div className="fixed bottom-[74px] sm:bottom-20 right-3 sm:right-5 z-30">
        <button
          id="floating-ai-agronomist-btn"
          type="button"
          onClick={() => {
            setChatTopic(null);
            setIsChatOpen(true);
          }}
          className="relative group bg-[#1E5128] hover:bg-[#163e1e] active:scale-95 text-white p-2 sm:p-2.5 rounded-full shadow-xl flex items-center justify-center border-2 border-[#D8E9A8] transition-all cursor-pointer"
          aria-label="Open AI Agronomist Chat"
          title={isBn ? 'এআই কৃষিবিদকে প্রশ্ন করুন' : 'Ask AI Agronomist'}
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden flex items-center justify-center border border-white/20 flex-shrink-0">
            <DynamicIconPic name="bot" alt="AI Agronomist" className="w-full h-full object-cover rounded-full" />
          </div>
          <span className="hidden xl:inline text-xs font-bold pl-1.5 pr-2 whitespace-nowrap">
            {isBn ? 'এআই কৃষিবিদ' : 'AI Agronomist'}
          </span>
          <span className="absolute -top-1 -right-1 flex h-3 w-3 sm:h-3.5 sm:w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 sm:h-3.5 sm:w-3.5 bg-yellow-500 border-2 border-white" />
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
  );
}

export default App;
