import React, { useState } from 'react';
import { 
  X, 
  CheckCheck,
  RefreshCw,
  Send
} from 'lucide-react';
import { Language, NotificationItem } from '../types';
import { useLiveWeather } from '../utils/weatherClient';
import { requestBrowserPushPermission, toBnDigits } from '../utils/agronomicEngine';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  notifications: NotificationItem[];
  currentDistrict?: string;
  onMarkAllAsRead: () => void;
  onRefreshDailyWeatherAlerts?: () => void;
  onOpenChatWithTopic?: (topic: string) => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  language,
  notifications,
  currentDistrict = 'Rajshahi',
  onMarkAllAsRead,
  onRefreshDailyWeatherAlerts,
  onOpenChatWithTopic,
}) => {
  const isBn = language === 'bn';
  const [pushStatus, setPushStatus] = useState<string>('idle'); // 'idle' | 'granted' | 'denied'
  const { weather } = useLiveWeather(currentDistrict);

  if (!isOpen) return null;

  const handleEnablePush = async () => {
    const granted = await requestBrowserPushPermission();
    setPushStatus(granted ? 'granted' : 'denied');
  };

  const getNotificationPic = (category: string) => {
    switch (category) {
      case 'weather':
        return {
          src: '/icons/weather/rain.svg',
          alt: 'Weather Alert',
        };
      case 'irrigation':
        return {
          src: '/images/aerial_field.jpg',
          alt: 'Irrigation & Water Guidance',
        };
      case 'fertilizer':
        return {
          src: '/images/soil_sample.jpg',
          alt: 'Fertilizer & Soil Nutrition',
        };
      case 'pest':
        return {
          src: '/images/sample_disease.jpg',
          alt: 'Pest & Disease Risk',
        };
      case 'market':
        return {
          src: '/icons/market.png',
          alt: 'Market Wholesale Price',
        };
      default:
        return {
          src: '/images/crop_rice.jpg',
          alt: 'Farming Alert',
        };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm pt-safe pb-safe">
      <div className="glass-modal rounded-3xl max-w-md w-full max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="glass-hero-emerald text-white p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-[#D8E9A8]/60 shadow-xs flex-shrink-0 bg-white/90">
              <img
                src="/logo.png"
                alt="Krishi Guide"
                className="w-full h-full object-cover rounded-full scale-[1.22]"
              />
            </div>
            <h3 className="font-black text-base">
              {isBn ? 'দৈনিক আবহাওয়া ও কৃষি বিজ্ঞপ্তি' : 'Daily Weather & Farming Alerts'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Weather Status Bar for Today */}
        <div className="bg-emerald-50/70 dark:bg-emerald-500/12 backdrop-blur-md border-b border-slate-200/70 dark:border-white/15 p-3 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl p-1 shadow-xs border border-emerald-300/60 dark:border-emerald-400/30 flex items-center justify-center flex-shrink-0 bg-slate-900/90">
              <img
                src={weather.iconSrc}
                alt="Live Weather Condition"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100">
                  {currentDistrict} {isBn ? 'আবহাওয়া' : 'Live'}
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">
                  • {isBn ? 'আজকের' : 'Today'}
                </span>
              </div>
              <p className="text-[10px] text-slate-600 dark:text-slate-300 font-mono-tabular">
                {isBn ? weather.conditionBn : weather.conditionEn} • {isBn ? toBnDigits(weather.temp) : weather.temp}°C • {isBn ? `বৃষ্টিপাত ${toBnDigits(weather.rainChance)}%` : `Rain ${weather.rainChance}%`}
              </p>
            </div>
          </div>

          {onRefreshDailyWeatherAlerts && (
            <button
              type="button"
              onClick={onRefreshDailyWeatherAlerts}
              title={isBn ? 'আজকের আবহাওয়া সতর্কতা রিফ্রেশ করুন' : 'Refresh today weather alerts'}
              className="flex items-center space-x-1 px-2.5 py-1.5 glass-panel-subtle hover:bg-white/90 dark:hover:bg-white/15 rounded-xl text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3 h-3 text-emerald-700 dark:text-emerald-300" />
              <span>{isBn ? 'রিফ্রেশ' : 'Sync'}</span>
            </button>
          )}
        </div>

        {/* Web Push Notification Trigger Banner */}
        {typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted' && pushStatus !== 'granted' && (
          <div className="px-3.5 py-2 bg-amber-50/75 dark:bg-amber-500/12 backdrop-blur-md border-b border-amber-200/70 dark:border-amber-400/25 flex items-center justify-between text-xs">
            <span className="text-[11px] text-amber-900 dark:text-amber-200 font-medium leading-tight">
              {isBn ? 'প্রতিদিন সকালে আবহাওয়ার সতর্কবার্তা পেতে চান?' : 'Get daily morning weather alerts?'}
            </span>
            <button
              type="button"
              onClick={handleEnablePush}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white rounded-lg text-[10px] font-bold cursor-pointer whitespace-nowrap shadow-xs ml-2"
            >
              {isBn ? 'নোটিফিকেশন চালু করুন' : 'Enable Alerts'}
            </button>
          </div>
        )}

        {/* Action bar */}
        <div className="px-4 py-2 bg-white/50 dark:bg-white/[0.04] border-b border-slate-200/70 dark:border-white/15 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono-tabular">{notifications.length} {isBn ? 'টি সক্রিয় বিজ্ঞপ্তি' : 'active alerts'}</span>
          <button
            type="button"
            onClick={onMarkAllAsRead}
            className="text-emerald-800 dark:text-emerald-300 font-bold hover:underline flex items-center space-x-1 cursor-pointer whitespace-nowrap"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>{isBn ? 'সব পড়া হয়েছে' : 'Mark all read'}</span>
          </button>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                onClose();
                onOpenChatWithTopic?.(isBn ? item.titleBn : item.titleEn);
              }}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start space-x-3 hover:bg-white/80 dark:hover:bg-white/10 ${
                item.read
                  ? 'glass-panel-subtle text-slate-700 dark:text-slate-200'
                  : 'bg-emerald-50/75 dark:bg-emerald-500/15 backdrop-blur-md border-emerald-300/80 dark:border-emerald-400/35 text-slate-900 dark:text-white shadow-sm'
              }`}
            >
              {(() => {
                const pic = getNotificationPic(item.category);
                return (
                  <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden flex-shrink-0 shadow-xs border border-white/80 dark:border-white/20 relative ${pic.src.endsWith('.svg') ? 'bg-slate-900/90 p-1.5' : 'bg-white dark:bg-slate-800'}`}>
                    <img
                      src={pic.src}
                      alt={pic.alt}
                      className={`w-full h-full ${pic.src.endsWith('.svg') ? 'object-contain' : 'object-cover'}`}
                    />
                  </div>
                );
              })()}

              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-1.5 mb-1">
                  {!item.read && (
                    <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 flex-shrink-0" />
                  )}
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    {item.category === 'weather' ? (isBn ? 'আবহাওয়া' : 'Weather') :
                     item.category === 'irrigation' ? (isBn ? 'সেচ' : 'Irrigation') :
                     item.category === 'fertilizer' ? (isBn ? 'সার ও পুষ্টি' : 'Fertilizer') :
                     item.category === 'pest' ? (isBn ? 'রোগবালাই' : 'Pest Alert') :
                     (isBn ? 'বিজ্ঞপ্তি' : 'Alert')}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-semibold leading-snug">
                  {isBn ? item.titleBn : item.titleEn}
                </p>
                <div className="flex items-center justify-between mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                  <span className="text-slate-400 dark:text-slate-400 font-mono-tabular">{item.date}</span>
                  <span className="text-emerald-800 dark:text-emerald-300 font-bold flex items-center space-x-0.5 hover:underline whitespace-nowrap">
                    <span>{isBn ? 'পরামর্শ নিন' : 'Ask AI'}</span>
                    <Send className="w-2.5 h-2.5 ml-0.5" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
