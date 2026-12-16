import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CalendarCheck2,
  Gift,
  Heart,
  MoreHorizontal,
  Pause,
  Play,
} from 'lucide-react';

interface FloatingNavigationProps {
  isOpened: boolean;
  isPlaying: boolean;
  onToggleMusic: () => void;
  onOpenRsvp: () => void;
  onOpenHostStudio: () => void;
}

const PILL_LINKS = [
  { id: 'mempelai', label: 'Mempelai' },
  { id: 'acara', label: 'Acara' },
  { id: 'cerita', label: 'Cerita' },
  { id: 'hadiah', label: 'Hadiah' },
  { id: 'rsvp', label: 'Ucapan' },
] as const;

const BOTTOM_TABS = [
  { id: 'mempelai', label: 'Mempelai', icon: Heart },
  { id: 'acara', label: 'Acara', icon: Calendar },
  { id: 'hadiah', label: 'Hadiah', icon: Gift },
] as const;

export const FloatingNavigation: React.FC<FloatingNavigationProps> = ({
  isOpened,
  isPlaying,
  onToggleMusic,
  onOpenRsvp,
  onOpenHostStudio,
}) => {
  const [activeSection, setActiveSection] = useState<string>('mempelai');

  useEffect(() => {
    if (!isOpened) return;
    const sectionIds = ['quote', 'mempelai', 'acara', 'cerita', 'hadiah', 'rsvp'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [isOpened]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSection(id);
    }
  };

  // Before opening the cover gate, keep only a discreet Host Studio button at top-right on mobile
  if (!isOpened) {
    return (
      <div className="fixed top-3 right-3 z-40 lg:hidden">
        <button
          type="button"
          onClick={onOpenHostStudio}
          aria-label="Buka Host Studio untuk edit template dan Google Sheets"
          className="w-11 h-11 rounded-full bg-[#FFFDF7]/90 backdrop-blur-md border border-[#D9C3B0] text-[#4A1414] shadow-sm flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
        >
          <MoreHorizontal className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <>
      {/* 1. FLOATING PILL NAVBAR (Top Floating Modern Capsule) */}
      <nav
        aria-label="Navigasi Undangan"
        className="fixed top-3 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.25rem)] font-studio"
      >
        <div className="flex items-center gap-0.5 sm:gap-1 px-1.5 py-1.5 rounded-full bg-[#FFFDF7]/92 backdrop-blur-md border border-[#D9C3B0] shadow-[0_8px_26px_rgba(58,18,18,0.11)] overflow-x-auto">
          {PILL_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className={`min-h-[34px] px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#7F1D1D] text-white shadow-xs'
                    : 'text-[#5A322E] hover:bg-[#FAF3E8] hover:text-[#3A1212]'
                }`}
              >
                {item.label}
              </button>
            );
          })}

          <span
            className="w-px h-4 bg-[#E6D5C5] mx-0.5 shrink-0"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onOpenHostStudio}
            aria-label="Buka Host Studio (Tuan Rumah)"
            title="Host Studio (PIN Tuan Rumah)"
            className="w-8 h-8 rounded-full text-[#5A322E] hover:bg-[#FAF3E8] hover:text-[#9B1C1C] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </nav>

      {/* 2. ERGONOMIC BOTTOM TAB BAR (Music Bottom-Left · Thumb Menu · Reservasi Bottom-Right) */}
      <div
        role="region"
        aria-label="Menu Cepat Bawah"
        className="fixed bottom-3 left-3 right-3 sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-[440px] lg:left-auto lg:right-10 lg:translate-x-0 lg:max-w-[430px] z-40 font-studio"
      >
        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl bg-[#FFFDF7]/95 backdrop-blur-md border border-[#D9C3B0] shadow-[0_10px_30px_rgba(58,18,18,0.14)]">
          {/* Bottom-Left: Music Control Button */}
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
            title={isPlaying ? 'Jeda Musik' : 'Putar Musik'}
            className={`min-w-[44px] min-h-[44px] px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer ${
              isPlaying
                ? 'bg-[#3A0F0F] text-[#FFFDF7] shadow-xs'
                : 'bg-[#FAF3E8] text-[#4A1414] border border-[#E6D5C5] hover:border-[#B59279]'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current shrink-0" />
                <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                  <span className="w-0.5 h-full bg-[#F8E9E4] rounded-full animate-eq-1 origin-bottom" />
                  <span className="w-0.5 h-full bg-[#F8E9E4] rounded-full animate-eq-2 origin-bottom" />
                  <span className="w-0.5 h-full bg-[#F8E9E4] rounded-full animate-eq-3 origin-bottom" />
                </span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current ml-0.5 shrink-0" />
                <span className="text-[11px] font-semibold">Musik</span>
              </>
            )}
          </button>

          {/* Center: Thumb-Friendly Quick Tabs */}
          <div className="flex items-center justify-center gap-1 flex-1 min-w-0">
            {BOTTOM_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => scrollToSection(tab.id)}
                  className={`min-h-[44px] flex-1 max-w-[68px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#9B1C1C] bg-[#FAF3E8]'
                      : 'text-[#6E4742] hover:text-[#3A1212] hover:bg-[#FAF3E8]/60'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
                  />
                  <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom-Right: Reservasi CTA Button */}
          <button
            type="button"
            onClick={onOpenRsvp}
            className="min-h-[44px] px-4 rounded-xl bg-[#7F1D1D] hover:bg-[#5E1414] active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_4px_12px_rgba(127,29,29,0.28)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CalendarCheck2 className="w-4 h-4 shrink-0" />
            <span>Reservasi</span>
          </button>
        </div>
      </div>
    </>
  );
};
