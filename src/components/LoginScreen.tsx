import React, { useState } from 'react';
import { 
  Phone, 
  Lock, 
  Eye, 
  EyeOff, 
  LogIn, 
  UserPlus, 
  CheckCircle2, 
  MapPin, 
  Sprout, 
  ArrowRight,
  ShieldCheck,
  Languages,
  AlertCircle,
  Loader2,
  UserCheck,
  Sun,
  Moon,
} from 'lucide-react';
import { Language, FarmerUser } from '../types';
import { BANGLADESH_DISTRICTS, getDistrictNameBn } from '../data/bangladeshAgriData';
import { 
  verifyFarmerLogin, 
  registerFarmerAccount, 
  normalizePhone 
} from '../lib/firestoreService';
import { daySunnyCropImg, nightMoonCropImg } from '../utils/weatherTheme';

interface LoginScreenProps {
  language: Language;
  onToggleLanguage?: () => void;
  onBackToLanguageSelect?: () => void;
  onLoginSuccess: (user: FarmerUser) => void;
  isNight?: boolean;
  onToggleDayNight?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  language,
  onToggleLanguage,
  onBackToLanguageSelect,
  onLoginSuccess,
  isNight = false,
  onToggleDayNight,
}) => {
  const isBn = language === 'bn';

  // Mode: 'login' | 'register'
  const [mode, setMode] = useState<'login' | 'register'>('login');
  
  // Loading & error states
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [notRegisteredAttempt, setNotRegisteredAttempt] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Login fields - clean and empty (no dummy presets)
  const [loginPhone, setLoginPhone] = useState<string>('');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [rememberMe, setRememberMe] = useState<boolean>(true);

  // Register fields - clean and empty
  const [regName, setRegName] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regPin, setRegPin] = useState<string>('');
  const [showRegPin, setShowRegPin] = useState<boolean>(false);
  const [regDistrict, setRegDistrict] = useState<string>('ঢাকা');
  const [regCrop, setRegCrop] = useState<string>('Rice (Aman)');
  const [regLandSize, setRegLandSize] = useState<string>('১.০');

  // Handle Login submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setNotRegisteredAttempt(null);

    const cleanInputPhone = normalizePhone(loginPhone);
    if (!cleanInputPhone) {
      setLoginError(isBn ? 'অনুগ্রহ করে আপনার মোবাইল নম্বর লিখুন' : 'Please enter your mobile number');
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError(isBn ? 'অনুগ্রহ করে আপনার গোপন পিন বা পাসওয়ার্ড লিখুন' : 'Please enter your password / PIN');
      return;
    }

    setIsLoading(true);

    try {
      const result = await verifyFarmerLogin(loginPhone, loginPassword);

      if (!result.success) {
        if (result.errorType === 'NOT_REGISTERED') {
          setNotRegisteredAttempt(loginPhone);
          setLoginError(
            isBn 
              ? '❌ এই মোবাইল নম্বরটি নিবন্ধিত নয়! অ্যাপটি ব্যবহারের আগে অনুগ্রহ করে নিচে "নতুন নিবন্ধন" করুন।'
              : '❌ This mobile number is not registered! Please create an account before logging in.'
          );
        } else if (result.errorType === 'INVALID_PIN') {
          setLoginError(
            isBn
              ? 'ভুল পিন বা পাসওয়ার্ড! অনুগ্রহ করে সঠিক পিন প্রদান করুন।'
              : 'Incorrect PIN or password. Please try again.'
          );
        } else {
          setLoginError(result.error || (isBn ? 'লগইন করা সম্ভব হয়নি' : 'Login failed'));
        }
        setIsLoading(false);
        return;
      }

      if (result.user) {
        setSuccessNotice(isBn ? `স্বাগতম, ${result.user.name}!` : `Welcome back, ${result.user.name}!`);
        setTimeout(() => {
          onLoginSuccess(result.user!);
        }, 500);
      }
    } catch (err) {
      console.error(err);
      setLoginError(isBn ? 'সংযোগ সমস্যা, আবার চেষ্টা করুন' : 'Network error, please try again');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Register submission
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setNotRegisteredAttempt(null);

    if (!regName.trim()) {
      setLoginError(isBn ? 'কৃষকের পুরো নাম লিখুন' : 'Please enter your full name');
      return;
    }
    const cleanPhone = normalizePhone(regPhone);
    if (!cleanPhone || cleanPhone.length < 10) {
      setLoginError(isBn ? 'সঠিক মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)' : 'Please enter a valid mobile number');
      return;
    }
    if (!regPin.trim() || regPin.trim().length < 4) {
      setLoginError(isBn ? 'কমপক্ষে ৪ ডিজিটের একটি পিন বা পাসওয়ার্ড লিখুন' : 'Please enter a PIN (at least 4 digits)');
      return;
    }

    setIsLoading(true);

    try {
      const result = await registerFarmerAccount({
        name: regName.trim(),
        phone: regPhone.trim(),
        pin: regPin.trim(),
        district: regDistrict,
        landSize: regLandSize,
        crop: regCrop,
      });

      if (!result.success) {
        setLoginError(result.error || (isBn ? 'নিবন্ধন করা সম্ভব হয়নি' : 'Registration failed'));
        setIsLoading(false);
        return;
      }

      if (result.user) {
        setSuccessNotice(isBn ? `নিবন্ধন সফল হয়েছে! স্বাগতম, ${result.user.name}।` : `Registration successful! Welcome, ${result.user.name}.`);
        setTimeout(() => {
          onLoginSuccess(result.user!);
        }, 600);
      }
    } catch (err) {
      console.error(err);
      setLoginError(isBn ? 'সংযোগ সমস্যা, আবার চেষ্টা করুন' : 'Network error, please try again');
    } finally {
      setIsLoading(false);
    }
  };

  // Quick switch from unregistered warning to registration tab
  const handleSwitchToRegister = () => {
    setMode('register');
    if (notRegisteredAttempt) {
      setRegPhone(notRegisteredAttempt);
    }
    setLoginError(null);
    setNotRegisteredAttempt(null);
  };

  // One-tap Quick Login for NASA Space Apps judges / demo reviewers
  const handleQuickLogin = async () => {
    const demoPhone = '01967927088';
    const demoPin = '111111';

    setLoginError(null);
    setNotRegisteredAttempt(null);
    setLoginPhone(demoPhone);
    setLoginPassword(demoPin);
    setIsLoading(true);

    try {
      const loginRes = await verifyFarmerLogin(demoPhone, demoPin);
      if (loginRes.success && loginRes.user) {
        setSuccessNotice(
          isBn ? `স্বাগতম, ${loginRes.user.name}!` : `Welcome, ${loginRes.user.name}!`
        );
        setTimeout(() => {
          onLoginSuccess(loginRes.user!);
        }, 400);
        return;
      }

      if (loginRes.errorType === 'NOT_REGISTERED') {
        const regRes = await registerFarmerAccount({
          name: 'Demo Farmer (Judge)',
          phone: demoPhone,
          pin: demoPin,
          district: 'Rajshahi',
          landSize: '2.5',
          crop: 'Rice (Aman)',
        });
        if (regRes.success && regRes.user) {
          setSuccessNotice(
            isBn ? `স্বাগতম, ${regRes.user.name}!` : `Welcome, ${regRes.user.name}!`
          );
          setTimeout(() => {
            onLoginSuccess(regRes.user!);
          }, 400);
          return;
        }
      }

      // Fallback if Firestore/network is unreachable or PIN differs remotely
      const fallbackUser: FarmerUser = {
        name: 'Demo Farmer (Judge)',
        phone: demoPhone,
        district: 'Rajshahi',
        landSize: '2.5',
      };
      setSuccessNotice(
        isBn ? 'ডেমো অ্যাকাউন্টে প্রবেশ করা হচ্ছে...' : 'Signing into Judge Demo account...'
      );
      setTimeout(() => {
        onLoginSuccess(fallbackUser);
      }, 400);
    } catch (err) {
      console.warn('Quick login fallback:', err);
      onLoginSuccess({
        name: 'Demo Farmer (Judge)',
        phone: demoPhone,
        district: 'Rajshahi',
        landSize: '2.5',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#061A10] flex flex-col justify-center items-center px-3 sm:px-4 py-3 sm:py-6 pt-safe pb-safe overflow-y-auto">
      {/* Live Scenic Day (Sun + Crop Field) / Night (Moon + Crop Field) Backdrop */}
      <img
        src={isNight ? nightMoonCropImg : daySunnyCropImg}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover scale-105 opacity-80 pointer-events-none transition-opacity duration-500"
      />
      <div
        className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${
          isNight
            ? 'bg-gradient-to-br from-[#04101D]/55 via-[#061D13]/40 to-[#03100A]/65'
            : 'bg-gradient-to-br from-emerald-950/35 via-teal-900/20 to-emerald-900/40'
        }`}
      />
      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-emerald-400/25 blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-lime-300/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 left-1/4 w-80 h-80 rounded-full bg-sky-300/20 blur-3xl pointer-events-none" />

      {/* Main Mobile Card Container */}
      <div className="relative z-10 w-full max-w-sm glass-modal rounded-2xl sm:rounded-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Brand Header Banner */}
        <div className="glass-hero-emerald text-white pt-7 pb-6 px-6 text-center relative overflow-hidden rounded-t-2xl sm:rounded-t-3xl border-x-0 border-t-0">
          <div className="absolute -right-8 -top-8 w-28 h-28 bg-[#4E9F3D]/25 rounded-full blur-xl pointer-events-none" />
          <div className="absolute -left-8 -bottom-8 w-28 h-28 bg-[#D8E9A8]/25 rounded-full blur-xl pointer-events-none" />

          {/* Back to Language Selection Button */}
          {onBackToLanguageSelect && (
            <button
              type="button"
              onClick={onBackToLanguageSelect}
              className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-black/25 hover:bg-black/38 backdrop-blur-md text-white text-[11px] font-semibold flex items-center space-x-1.5 transition-all cursor-pointer z-10 border border-white/25 whitespace-nowrap"
              title={isBn ? 'ভাষা পরিবর্তন' : 'Language'}
            >
              <Languages className="w-3.5 h-3.5 text-[#D8E9A8]" />
              <span>{isBn ? 'ভাষা' : 'Language'}</span>
            </button>
          )}

          {/* Day/Night Sun & Moon Quick Toggle + Optional Language Toggle */}
          <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 z-10">
            {onToggleDayNight && (
              <button
                type="button"
                onClick={onToggleDayNight}
                className="w-7 h-7 rounded-full bg-black/25 hover:bg-black/38 backdrop-blur-md text-white flex items-center justify-center transition-all cursor-pointer border border-white/25"
                title={isNight ? (isBn ? 'দিন (সূর্য)' : 'Day (Sun)') : isBn ? 'রাত (চাঁদ)' : 'Night (Moon)'}
                aria-label="Toggle Day/Night Theme"
              >
                {isNight ? <Moon className="w-3.5 h-3.5 text-amber-200" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
              </button>
            )}
            {onToggleLanguage && !onBackToLanguageSelect && (
              <button
                type="button"
                onClick={onToggleLanguage}
                className="px-2.5 py-1 rounded-full bg-black/25 hover:bg-black/38 backdrop-blur-md text-white text-[11px] font-bold flex items-center space-x-1 transition-all cursor-pointer border border-white/25 whitespace-nowrap"
              >
                <Languages className="w-3.5 h-3.5 text-[#D8E9A8]" />
                <span>{isBn ? 'EN' : 'বাং'}</span>
              </button>
            )}
          </div>

          {/* Large, Prominent Circular Krishi Guide Logo */}
          <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto rounded-full bg-white shadow-2xl flex items-center justify-center mb-3 border-3 border-emerald-200 overflow-hidden transition-transform hover:scale-105">
            <img 
              src="/logo.png" 
              alt="Krishi Guide" 
              className="w-full h-full object-cover rounded-full scale-[1.24]"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>

          <h1 className="text-2xl font-black tracking-tight text-white leading-tight">
            Krishi <span className="text-[#D8E9A8]">Guide</span>
          </h1>
          <p className="text-xs text-emerald-100/90 font-medium mt-1">
            {isBn ? 'স্মার্ট কৃষি ও ক্লাইমেট প্ল্যাটফর্ম' : 'Smart Agriculture & Climate Platform'}
          </p>
        </div>

        {/* Clean Segmented Tab Switcher: Login vs Register */}
        <div className="p-3 bg-white/40 dark:bg-white/[0.04] border-b border-slate-900/10 dark:border-white/12">
          <div className="bg-slate-900/8 dark:bg-white/[0.07] p-1 rounded-2xl flex border border-slate-900/10 dark:border-white/12">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setLoginError(null);
                setNotRegisteredAttempt(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer text-center whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white/90 dark:bg-white/15 text-[#1E5128] dark:text-emerald-200 shadow-sm border border-white dark:border-white/20'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isBn ? 'লগইন করুন' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setLoginError(null);
                setNotRegisteredAttempt(null);
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer text-center whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white/90 dark:bg-white/15 text-[#1E5128] dark:text-emerald-200 shadow-sm border border-white dark:border-white/20'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isBn ? 'নতুন নিবন্ধন' : 'Register Account'}
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-5 sm:p-6">
          {/* Success Notice */}
          {successNotice && (
            <div className="mb-4 p-3.5 bg-emerald-50/85 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 text-emerald-900 dark:text-emerald-200 text-xs rounded-xl font-bold flex items-center space-x-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 flex-shrink-0" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* Unregistered Alert Banner with Quick Switch Button */}
          {loginError && (
            <div className="mb-4 p-3.5 bg-rose-50/85 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-400/30 text-rose-900 dark:text-rose-200 text-xs rounded-xl font-medium space-y-2">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-300 flex-shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{loginError}</div>
              </div>

              {notRegisteredAttempt && (
                <button
                  type="button"
                  onClick={handleSwitchToRegister}
                  className="w-full mt-1.5 py-2 px-3 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold rounded-xl text-xs transition-all flex items-center justify-center space-x-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{isBn ? '👉 এখনই নিবন্ধন করুন (বিনামূল্যে)' : '👉 Register Now (Free)'}</span>
                </button>
              )}
            </div>
          )}

          {/* MODE: LOGIN */}
          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center">
                  <Phone className="w-3.5 h-3.5 mr-1.5 text-[#1E5128] dark:text-emerald-400" />
                  <span>{isBn ? 'নিবন্ধিত মোবাইল নম্বর' : 'Registered Mobile Number'}</span>
                </label>
                <input
                  type="tel"
                  value={loginPhone}
                  onChange={(e) => {
                    setLoginPhone(e.target.value);
                    if (loginError) setLoginError(null);
                  }}
                  placeholder={isBn ? 'যেমন: 017XXXXXXXX' : 'e.g. 017XXXXXXXX'}
                  required
                  className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm font-semibold font-mono-tabular transition-all placeholder:text-slate-400 placeholder:font-normal placeholder:font-sans"
                />
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                  {isBn ? '* পূর্বে নিবন্ধন করা মোবাইল নম্বরটি লিখুন' : '* Enter your previously registered phone number'}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center">
                  <Lock className="w-3.5 h-3.5 mr-1.5 text-[#1E5128] dark:text-emerald-400" />
                  <span>{isBn ? 'পিন বা পাসওয়ার্ড' : 'PIN / Password'}</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    placeholder={isBn ? 'আপনার গোপন পিন (কমপক্ষে ৪ সংখ্যা)' : '••••••'}
                    required
                    className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all pr-10 placeholder:text-slate-400 placeholder:font-normal"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me & Switch to Register Prompt */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center space-x-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-[#1E5128] focus:ring-[#1E5128] w-4 h-4 cursor-pointer"
                  />
                  <span className="font-medium">{isBn ? 'মনে রাখুন' : 'Remember me'}</span>
                </label>

                <button
                  type="button"
                  onClick={handleSwitchToRegister}
                  className="text-xs text-[#1E5128] dark:text-emerald-300 font-bold hover:underline cursor-pointer"
                >
                  {isBn ? 'অ্যাকাউন্ট নেই? নিবন্ধন' : 'No account? Register'}
                </button>
              </div>

              {/* Primary Submit Button */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white font-bold rounded-2xl transition-all flex items-center justify-center space-x-2 text-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#D8E9A8]" />
                      <span>{isBn ? 'যাচাই করা হচ্ছে...' : 'Verifying account...'}</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4 text-[#D8E9A8]" />
                      <span>{isBn ? 'লগইন করুন' : 'Sign In'}</span>
                    </>
                  )}
                </button>
              </div>

              {/* Quick Login Option for Judges & Demo Reviewers */}
              <div className="pt-2.5 border-t border-slate-200 dark:border-white/10">
                <button
                  id="quick-judge-login-btn"
                  type="button"
                  onClick={handleQuickLogin}
                  disabled={isLoading}
                  className="w-full py-2.5 px-3.5 bg-emerald-50/85 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 active:scale-[0.99] text-[#1E5128] dark:text-emerald-200 border border-emerald-300 dark:border-emerald-400/30 font-bold rounded-2xl transition-all flex items-center justify-center text-xs sm:text-sm cursor-pointer disabled:opacity-60 shadow-xs whitespace-nowrap"
                >
                  <span>
                    {isBn
                      ? 'কুইক লগইন (জাজ / ডেমো অ্যাকাউন্ট)'
                      : 'Quick Login (Judge / Demo)'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            /* MODE: REGISTER */
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center">
                  <UserCheck className="w-3.5 h-3.5 mr-1.5 text-[#1E5128] dark:text-emerald-400" />
                  <span>{isBn ? 'কৃষকের পুরো নাম *' : 'Farmer Full Name *'}</span>
                </label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder={isBn ? 'যেমন: মো: রফিকুল ইসলাম' : 'e.g. Md. Rafiqul Islam'}
                  required
                  className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm font-semibold placeholder:text-slate-400 placeholder:font-normal"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center">
                  <Phone className="w-3.5 h-3.5 mr-1.5 text-[#1E5128] dark:text-emerald-400" />
                  <span>{isBn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}</span>
                </label>
                <input
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder={isBn ? 'যেমন: 017XXXXXXXX' : '01XXXXXXXXX'}
                  required
                  className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm font-semibold font-mono-tabular placeholder:text-slate-400 placeholder:font-normal placeholder:font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center">
                  <Lock className="w-3.5 h-3.5 mr-1.5 text-[#1E5128] dark:text-emerald-400" />
                  <span>{isBn ? 'গোপন পিন বা পাসওয়ার্ড (৪-৬ সংখ্যা) *' : 'PIN / Password (4-6 digits) *'}</span>
                </label>
                <div className="relative">
                  <input
                    type={showRegPin ? 'text' : 'password'}
                    value={regPin}
                    onChange={(e) => setRegPin(e.target.value)}
                    placeholder="যেমন: 1234"
                    maxLength={10}
                    required
                    className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm font-semibold pr-10 placeholder:text-slate-400 placeholder:font-normal"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPin(!showRegPin)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showRegPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center">
                    <MapPin className="w-3.5 h-3.5 mr-1 text-[#1E5128] dark:text-emerald-400" />
                    <span>{isBn ? 'জেলা' : 'District'}</span>
                  </label>
                  <select
                    value={regDistrict}
                    onChange={(e) => setRegDistrict(e.target.value)}
                    className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl p-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    {BANGLADESH_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {isBn ? `${getDistrictNameBn(d)} (${d})` : d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {isBn ? 'আবাদি জমি (একর)' : 'Land (Acres)'}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={regLandSize}
                    onChange={(e) => setRegLandSize(e.target.value)}
                    placeholder="১.০"
                    className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl px-3.5 py-2.5 text-sm font-semibold font-mono-tabular placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5 flex items-center">
                  <Sprout className="w-3.5 h-3.5 mr-1.5 text-[#1E5128] dark:text-emerald-400" />
                  <span>{isBn ? 'প্রধান ফসল' : 'Primary Crop'}</span>
                </label>
                <select
                  value={regCrop}
                  onChange={(e) => setRegCrop(e.target.value)}
                  className="w-full glass-input text-slate-900 dark:text-slate-100 rounded-xl p-2.5 text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <option value="Rice (Aman)">{isBn ? 'আমন ধান' : 'Rice (Aman)'}</option>
                  <option value="Rice (Boro)">{isBn ? 'বোরো ধান' : 'Rice (Boro)'}</option>
                  <option value="Potato">{isBn ? 'আলু' : 'Potato'}</option>
                  <option value="Wheat">{isBn ? 'গম' : 'Wheat'}</option>
                  <option value="Maize">{isBn ? 'ভুট্টা' : 'Maize / Corn'}</option>
                  <option value="Jute">{isBn ? 'পাট' : 'Jute'}</option>
                  <option value="Vegetables">{isBn ? 'শাকসবজি' : 'Vegetables'}</option>
                </select>
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 glass-hero-emerald hover:brightness-110 active:scale-[0.99] text-white font-bold rounded-2xl transition-all flex items-center justify-center space-x-2 text-sm cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#D8E9A8]" />
                      <span>{isBn ? 'নিবন্ধন করা হচ্ছে...' : 'Registering...'}</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4 text-[#D8E9A8]" />
                      <span>{isBn ? 'নিবন্ধন সম্পন্ন করুন' : 'Complete Registration'}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setLoginError(null);
                  }}
                  className="text-xs text-slate-600 dark:text-slate-300 hover:text-[#1E5128] dark:hover:text-emerald-300 font-semibold cursor-pointer"
                >
                  {isBn ? 'ইতিমধ্যে নিবন্ধিত? লগইন করুন' : 'Already registered? Sign In'}
                </button>
              </div>
            </form>
          )}

          {/* Footer Security Badge */}
          <div className="mt-5 pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-center space-x-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 flex-shrink-0" />
            <span className="text-center">{isBn ? 'ডিএই ও নাসা স্যাটেলাইট সংহত' : 'DAE & NASA Satellite Feeds'}</span>
          </div>
        </div>
      </div>

      <p className="relative z-10 text-[10px] sm:text-xs text-emerald-100/80 mt-2.5 sm:mt-3 text-center font-medium">
        © 2026 Krishi Guide • All Rights Reserved
      </p>
    </div>
  );
};
