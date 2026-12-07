import React from 'react';
import { Home, Sprout, Scan, Satellite, LayoutGrid } from 'lucide-react';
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
    { id: 'nasa', label: isBn ? 'মানচিত্র' : 'Map', icon: Satellite },
    { id: 'profile', label: isBn ? 'প্রোফাইল' : 'Profile', icon: LayoutGrid },
  ];

  return (
    <div className="lg:hidden fixed bottom-3 left-0 right-0 z-40 px-4 flex justify-center pointer-events-none pb-safe">
      <nav
        aria-label="Mobile Bottom Dock"
        className="pointer-events-auto glass-dock rounded-full p-1.5 flex items-center gap-1.5 shadow-2xl"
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
                  ? 'bg-[#0B5334] dark:bg-white/24 text-white shadow-[0_6px_18px_rgba(0,0,0,0.3)] ring-1 ring-white/30'
                  : 'bg-slate-900/5 dark:bg-white/8 text-slate-700 dark:text-white/75 hover:bg-slate-900/12 dark:hover:bg-white/15 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {item.id === 'profile' && userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={item.label}
                  className={`w-7 h-7 rounded-full object-cover ${
                    isActive ? 'ring-2 ring-[#BFE84C]' : ''
                  }`}
                />
              ) : (
                <Icon className="w-[18px] h-[18px]" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
