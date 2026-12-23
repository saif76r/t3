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
    { id: 'nasa', label: isBn ? 'মাঠ' : 'Field', icon: MapPin },
    { id: 'profile', label: isBn ? 'প্রোফাইল' : 'Profile', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--kg-surface)] border-t border-[var(--kg-border)] pb-safe transition-colors duration-200"
    >
      <div className="max-w-lg mx-auto px-2 py-2 grid grid-cols-5 gap-2">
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
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] px-2 py-1.5 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all duration-200 active:scale-95 cursor-pointer ${
                isActive
                  ? 'bg-[#1F6F50]/10 dark:bg-[#D9E8A0]/15 text-[#1F6F50] dark:text-[#D9E8A0] font-semibold'
                  : 'text-[var(--kg-text-muted)] hover:bg-[var(--kg-surface-subtle)] hover:text-[var(--kg-text)] font-normal'
              }`}
            >
              {item.id === 'profile' && userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className={`w-5 h-5 rounded-full object-cover ${
                    isActive ? 'ring-2 ring-[#1F6F50] dark:ring-[#D9E8A0]' : ''
                  }`}
                />
              ) : (
                <Icon className="w-5 h-5 stroke-[1.75] shrink-0" />
              )}
              <span className="text-[12px] leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
