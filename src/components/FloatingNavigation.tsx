import React, { useEffect, useState } from 'react';
import { MoreHorizontal, Volume2, VolumeX } from 'lucide-react';

interface FloatingNavigationProps {
  isOpened: boolean;
  isPlaying: boolean;
  onToggleMusic: () => void;
  onOpenRsvp: () => void;
  onOpenHostStudio: () => void;
}

const BOTTOM_PILL_ITEMS = [
  { id: 'mempelai', label: 'Mempelai' },
  { id: 'acara', label: 'Acara' },
  { id: 'cerita', label: 'Cerita' },
  { id: 'hadiah', label: 'Hadiah' },
  { id: 'rsvp', label: 'Reservasi' },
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

  const handleNavClick = (id: (typeof BOTTOM_PILL_ITEMS)[number]['id']) => {
    setActiveSection(id);
    if (id === 'rsvp') {
      onOpenRsvp();
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Before opening the cover gate, keep only a discreet Host Studio trigger at top-right on mobile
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
      {/* TOP-RIGHT: Floating Music Toggle Button */}
      <div className="fixed top-3.5 right-3.5 z-40">
        <button
          type="button"
          onClick={onToggleMusic}
          aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
          title={isPlaying ? 'Jeda Musik' : 'Putar Musik'}
          className={`w-11 h-11 rounded-full backdrop-blur-md flex items-center justify-center active:scale-95 transition-all shadow-[0_6px_18px_rgba(58,18,18,0.14)] cursor-pointer ${
            isPlaying
              ? 'bg-[#7F1D1D] text-[#FFFDF7] border border-[#5E1414]'
              : 'bg-[#FFFDF7]/92 text-[#4A1414] border border-[#D9C3B0] hover:border-[#9B1C1C]'
          }`}
        >
          {isPlaying ? (
            <Volume2 className="w-5 h-5" />
          ) : (
            <VolumeX className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* BOTTOM: Single Floating Pill Bottom Tab Bar (Capsule Style) */}
      <nav
        aria-label="Navigasi Undangan"
        className="fixed bottom-3.5 left-1/2 -translate-x-1/2 lg:left-auto lg:right-10 lg:translate-x-0 z-40 max-w-[calc(100vw-1rem)] font-studio"
      >
        <div className="flex items-center gap-0.5 sm:gap-1 px-1.5 py-1.5 rounded-full bg-[#FFFDF7]/94 backdrop-blur-md border border-[#D9C3B0] shadow-[0_10px_28px_rgba(58,18,18,0.14)] overflow-x-auto">
          {BOTTOM_PILL_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`min-h-[38px] px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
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
            className="w-9 h-9 rounded-full text-[#5A322E] hover:bg-[#FAF3E8] hover:text-[#9B1C1C] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </nav>
    </>
  );
};
