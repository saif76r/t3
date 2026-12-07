import React from 'react';
import { Home, Sprout, Scan, MapPin, User } from 'lucide-react';
import { Language } from '../types';

interface BottomNavProps {
  currentTab: 'home' | 'hub' | 'scan' | 'nasa' | 'profile';
  onSelectTab: (tab: 'home' | 'hub' | 'scan' | 'nasa' | 'profile') => void;
  language: Language;
  userPhotoUrl?: string;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentTab,
  onSelectTab,
  language,
  userPhotoUrl,
}) => {
  const isBn = language === 'bn';

  const navItems: {
    id: 'home' | 'hub' | 'scan' | 'nasa' | 'profile';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: isBn ? 'হোম' : 'Home', icon: Home },
    { id: 'hub', label: isBn ? 'সেবা' : 'Hub', icon: Sprout },
    { id: 'scan', label: isBn ? 'স্ক্যান' : 'Scan', icon: Scan },
    { id: 'nasa', label: isBn ? 'মাঠ ও ম্যাপ' : 'Field', icon: MapPin },
    { id: 'profile', label: isBn ? 'প্রোফাইল' : 'Profile', icon: User },
  ];

  return (
    <div className="lg:hidden fixed bottom-3 left-0 right-0 z-40 px-4 flex justify-center pointer-events-none pb-safe">
      <nav
        aria-label="Mobile Bottom Dock"
        className="pointer-events-auto rounded-full glass-dock p-1.5 flex items-center gap-1.5"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-${item.id}-btn`}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-label={item.label}
              title={item.label}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 cursor-pointer relative ${
                isActive
                  ? 'bg-[#8AC926] text-slate-950 shadow-[0_6px_18px_rgba(138,201,38,0.45)]'
                  : 'text-slate-600 dark:text-white/70 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {item.id === 'profile' && userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className={`w-7 h-7 rounded-full object-cover ${
                    isActive ? 'ring-2 ring-slate-950' : ''
                  }`}
                />
              ) : (
                <Icon className="w-[19px] h-[19px] stroke-[2.2]" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
