import React from 'react';
import { Home, Map as MapIcon, Navigation, Calendar, MoreHorizontal } from 'lucide-react';

export default function BottomNav({ activeTab, onSelectTab }) {
  const tabs = [
    { id: 'home', label: 'الرئيسية', icon: Home },
    { id: 'map', label: 'الخريطة', icon: MapIcon },
    { id: 'navigation', label: 'الملاحة', icon: Navigation },
    { id: 'schedule', label: 'الجدول', icon: Calendar },
    { id: 'more', label: 'المزيد', icon: MoreHorizontal }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[var(--app-bg-header)]/95 backdrop-blur-md border-t border-[var(--app-border)] shadow-lg shadow-black/5 pb-[env(safe-area-inset-bottom)] transition-colors">
      <div className="max-w-md mx-auto grid grid-cols-5 h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1 transition-colors active-press cursor-pointer ${
                isActive 
                  ? 'text-[var(--app-primary)] font-bold' 
                  : 'text-[var(--app-text-muted)] hover:text-[var(--app-text)] font-medium'
              }`}
              aria-label={tab.label}
            >
              <div 
                className={`p-1.5 rounded-xl transition-all ${
                  isActive 
                    ? 'bg-[var(--app-primary-light)] text-[var(--app-primary)] shadow-2xs' 
                    : ''
                }`}
              >
                <Icon size={20} className={isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'} />
              </div>
              <span className="text-[11px] leading-tight mt-0.5 tracking-tight font-sans">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
