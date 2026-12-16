import { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  MoreHorizontal,
  Pause,
  Play,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  clearWorkspaceAccessToken,
  googleSignInWithSheets,
  initAuth,
  logoutHost,
} from './lib/firebase';
import {
  deleteGuestRsvp,
  markRsvpsSynced,
  saveInvitationConfig,
  submitGuestRsvp,
  subscribeInvitationConfig,
  subscribeRsvps,
} from './lib/invitationService';
import {
  AttendanceStatus,
  DEFAULT_INVITATION_CONFIG,
  DEFAULT_MEDIA_ASSETS,
  GuestRsvp,
  InvitationConfig,
} from './types/invitation';
import { formatFullIndonesianDate, getCountdownParts } from './lib/dateUtils';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WeddingInvitationView } from './components/WeddingInvitationView';
import { HostStudioView } from './components/HostStudioView';
import { HostPinModal } from './components/HostPinModal';

const HOST_PIN_SESSION_KEY = 'nazi_cici_host_pin_unlocked';

function WeddingAppContent() {
  const [config, setConfig] = useState<InvitationConfig>(DEFAULT_INVITATION_CONFIG);
  const [rsvps, setRsvps] = useState<GuestRsvp[]>([]);
  const [mode, setMode] = useState<'invitation' | 'studio'>('invitation');
  const [isOpened, setIsOpened] = useState(false);
  const [isHostUnlocked, setIsHostUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.sessionStorage.getItem(HOST_PIN_SESSION_KEY) === '1';
  });
  const [showPinModal, setShowPinModal] = useState(false);

  // Audio / MP4 playback state (uses the attached MP4 directly!)
  const mediaRef = useRef<HTMLVideoElement | null>(null);
  const [musicSrc, setMusicSrc] = useState<string>(DEFAULT_MEDIA_ASSETS.musicMp4);
  const [musicLabel, setMusicLabel] = useState<string>(
    'akhirnya_kami_menikah.mp4 (Lagu Terlampir)'
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // Firebase & Google Workspace Auth state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Desktop sidebar countdown
  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(DEFAULT_INVITATION_CONFIG.weddingDateISO)
  );

  const guestToName = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('to') || params.get('kepada') || '').trim().slice(0, 80);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(({ user: authUser, accessToken: token }) => {
      setUser(authUser);
      setAccessToken(token);
      setIsCheckingAuth(false);
    });
    return unsubscribe;
  }, []);

  // Live Firestore subscriptions (public invitation config & guest wishes)
  useEffect(() => {
    const unsubConfig = subscribeInvitationConfig(
      (liveConfig) => setConfig(liveConfig),
      (err) => console.warn('Using default invitation config:', err.message)
    );
    const unsubRsvps = subscribeRsvps(
      (liveRsvps) => setRsvps(liveRsvps),
      (err) => console.warn('RSVP subscription notice:', err.message)
    );
    return () => {
      unsubConfig();
      unsubRsvps();
    };
  }, []);

  // Countdown tick for desktop side panel
  useEffect(() => {
    setCountdown(getCountdownParts(config.weddingDateISO));
    const timer = window.setInterval(() => {
      setCountdown(getCountdownParts(config.weddingDateISO));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [config.weddingDateISO]);

  // Sync audio mute state
  useEffect(() => {
    if (mediaRef.current) {
      mediaRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const startMusicPlayback = () => {
    const el = mediaRef.current;
    if (!el) return;
    el.muted = false;
    setIsMuted(false);
    const promise = el.play();
    if (promise) {
      promise
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
        });
    }
  };

  const handleOpenInvitation = () => {
    setIsOpened(true);
    startMusicPlayback();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleMusic = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      startMusicPlayback();
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const el = mediaRef.current;
    if (!el) return;
    if (el.paused) {
      startMusicPlayback();
      return;
    }
    setIsMuted((prev) => !prev);
  };

  const handleRestartMusic = () => {
    const el = mediaRef.current;
    if (!el) return;
    el.currentTime = 0;
    startMusicPlayback();
  };

  const handleSkipMusic = () => {
    const el = mediaRef.current;
    if (!el) return;
    el.currentTime = Math.min(el.duration || el.currentTime + 15, el.currentTime + 15);
    if (el.paused) {
      startMusicPlayback();
    }
  };

  const handleUploadMusic = (file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setMusicSrc(objectUrl);
    setMusicLabel(file.name);
    window.setTimeout(() => {
      if (mediaRef.current) {
        mediaRef.current.load();
        startMusicPlayback();
      }
    }, 120);
  };

  const handleResetMusic = () => {
    setMusicSrc(DEFAULT_MEDIA_ASSETS.musicMp4);
    setMusicLabel('akhirnya_kami_menikah.mp4 (Lagu Terlampir)');
    window.setTimeout(() => {
      if (mediaRef.current) {
        mediaRef.current.load();
        if (isPlaying) startMusicPlayback();
      }
    }, 120);
  };

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignInWithSheets();
      setUser(result.user);
      setAccessToken(result.accessToken);
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      setAuthNotice(
        'Login Google dibatalkan atau popup terblokir. Izinkan popup lalu coba lagi.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutHost();
    setUser(null);
    setAccessToken(null);
  };

  const handleTokenExpired = () => {
    clearWorkspaceAccessToken();
    setAccessToken(null);
    setAuthNotice('Sesi Google Sheets berakhir. Silakan masuk kembali dengan Google.');
  };

  const handleRequestHostStudio = () => {
    if (isHostUnlocked) {
      setMode('studio');
    } else {
      setShowPinModal(true);
    }
  };

  const handleHostPinSuccess = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(HOST_PIN_SESSION_KEY, '1');
    }
    setIsHostUnlocked(true);
    setShowPinModal(false);
    setMode('studio');
  };

  const handleLockHostStudio = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(HOST_PIN_SESSION_KEY);
    }
    setIsHostUnlocked(false);
    setMode('invitation');
  };

  const handleSubmitRsvp = async (data: {
    guestName: string;
    attendance: AttendanceStatus;
    guestCount: number;
    message: string;
  }) => {
    await submitGuestRsvp(data);
  };

  const fullDateLabel = formatFullIndonesianDate(config.weddingDateISO);

  return (
    <>
      {/* Hidden MP4/Audio engine mounted persistently across Invitation & Host Studio */}
      <video
        ref={mediaRef}
        src={musicSrc}
        loop
        playsInline
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        className="hidden"
        aria-hidden="true"
      />

      {mode === 'studio' ? (
        <HostStudioView
          config={config}
          rsvps={rsvps}
          user={user}
          accessToken={accessToken}
          isCheckingAuth={isCheckingAuth}
          isLoggingIn={isLoggingIn}
          authNotice={authNotice}
          musicLabel={musicLabel}
          isPlaying={isPlaying}
          onGoogleSignIn={handleGoogleSignIn}
          onLogout={handleLogout}
          onTokenExpired={handleTokenExpired}
          onSaveConfig={saveInvitationConfig}
          onLocalDraftChange={(next) => setConfig(next)}
          onMarkRsvpsSynced={markRsvpsSynced}
          onDeleteRsvp={deleteGuestRsvp}
          onUploadMusic={handleUploadMusic}
          onResetMusic={handleResetMusic}
          onToggleMusic={handleToggleMusic}
          onBackToInvitation={() => setMode('invitation')}
          onLockHostStudio={handleLockHostStudio}
        />
      ) : (
        <div className="min-h-screen paper-texture">
          {/* Mobile / Universal Minimal Floating Top Controls (matches top-left speaker & top-right ... in screenshots) */}
          <div className="fixed top-3 left-3 right-3 z-40 flex items-center justify-between pointer-events-none lg:hidden">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isPlaying && !isMuted ? 'Bisukan musik' : 'Putar musik'}
              className="pointer-events-auto w-11 h-11 rounded-full bg-[#FFFDF7]/90 backdrop-blur-sm border border-[#D9C3B0] text-[#4A1414] shadow-sm flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              {isPlaying && !isMuted ? (
                <Volume2 className="w-5 h-5" />
              ) : (
                <VolumeX className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleRequestHostStudio}
              aria-label="Buka Host Studio untuk edit template dan Google Sheets"
              className="pointer-events-auto w-11 h-11 rounded-full bg-[#FFFDF7]/90 backdrop-blur-sm border border-[#D9C3B0] text-[#4A1414] shadow-sm flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>

          {/* Responsive Editorial Stage: Full 1440px 2-Column on Desktop, Full-Bleed 9:16 on Mobile */}
          <div className="max-w-[1380px] mx-auto lg:grid lg:grid-cols-12 lg:gap-10 lg:px-10">
            {/* Desktop Left Editorial Contextual Panel (Hidden on mobile so mobile stays pure 9:16) */}
            <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between sticky top-0 h-screen py-10 pr-4">
              <div>
                <p className="font-studio text-xs font-semibold tracking-[0.2em] text-[#8D6E63] uppercase">
                  Undangan Pernikahan Digital
                </p>
                <h1 className="doodle-title text-5xl mt-3 leading-tight uppercase">
                  {config.coupleShortTitle}
                </h1>
                <p className="mt-3 text-base font-hand font-semibold text-[#4A1414]">
                  {fullDateLabel}
                </p>
                <p className="mt-1 text-sm font-studio text-[#6E4742] leading-relaxed max-w-md">
                  {config.venueTitle} · {config.venueAddress}
                </p>

                {/* Live Countdown */}
                {!countdown.isPast && (
                  <div className="mt-7 grid grid-cols-4 gap-3 max-w-md tabular-nums">
                    {[
                      { label: 'Hari', val: countdown.days },
                      { label: 'Jam', val: countdown.hours },
                      { label: 'Menit', val: countdown.minutes },
                      { label: 'Detik', val: countdown.seconds },
                    ].map((u) => (
                      <div
                        key={u.label}
                        className="rounded-2xl bg-[#FAF3E8] border border-[#E6D5C5] py-3 px-2 text-center"
                      >
                        <div className="font-doodle text-2xl text-[#9B1C1C]">
                          {String(u.val).padStart(2, '0')}
                        </div>
                        <div className="text-xs font-studio text-[#6E4742] mt-0.5">
                          {u.label}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Navigation Anchors (when invitation is opened) */}
                {isOpened && (
                  <nav
                    aria-label="Navigasi Seksi Undangan"
                    className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-sm font-studio font-medium text-[#6E4742]"
                  >
                    {[
                      { href: '#quote', label: 'Pembuka' },
                      { href: '#mempelai', label: 'Mempelai' },
                      { href: '#acara', label: 'Save The Date' },
                      { href: '#cerita', label: 'Love Story' },
                      { href: '#hadiah', label: 'Wedding Gift' },
                      { href: '#rsvp', label: 'RSVP & Ucapan' },
                    ].map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        className="hover:text-[#9B1C1C] underline-offset-4 hover:underline transition-colors whitespace-nowrap"
                      >
                        {link.label}
                      </a>
                    ))}
                  </nav>
                )}
              </div>

              {/* Bottom Desktop Music & Host Studio Bar */}
              <div className="space-y-4 max-w-md">
                <div className="rounded-2xl border border-[#E6D5C5] bg-[#FFFDF7] p-4 flex items-center justify-between gap-3 shadow-xs">
                  <div className="min-w-0">
                    <p className="text-xs font-studio font-semibold text-[#8D6E63]">
                      Musik Latar
                    </p>
                    <p className="text-sm font-studio font-bold text-[#3A1212] truncate">
                      {musicLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleMusic}
                    aria-label={isPlaying ? 'Jeda musik' : 'Putar musik'}
                    className="w-11 h-11 rounded-full bg-[#3A0F0F] hover:bg-[#5E1616] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleRequestHostStudio}
                    className="flex-1 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#7F1D1D] hover:bg-[#5E1414] text-white font-studio text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Host Studio (Edit &amp; Google Sheets)</span>
                  </button>
                </div>
              </div>
            </aside>

            {/* Right / Main Interactive Illustrated Wedding Invitation Column */}
            <main className="lg:col-span-7 xl:col-span-7 flex justify-center lg:py-8">
              <div className="w-full max-w-[460px] bg-[#FFFDF7] lg:rounded-[36px] lg:border-[2px] lg:border-[#E6D5C5] lg:shadow-[0_18px_50px_rgba(58,18,18,0.09)] overflow-hidden">
                <WeddingInvitationView
                  config={config}
                  rsvps={rsvps}
                  guestToName={guestToName}
                  isOpened={isOpened}
                  isPlaying={isPlaying}
                  onOpenInvitation={handleOpenInvitation}
                  onToggleMusic={handleToggleMusic}
                  onRestartMusic={handleRestartMusic}
                  onSkipMusic={handleSkipMusic}
                  onSubmitRsvp={handleSubmitRsvp}
                  onOpenHostStudio={handleRequestHostStudio}
                />
              </div>
            </main>
          </div>
        </div>
      )}

      <HostPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={handleHostPinSuccess}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WeddingAppContent />
    </ErrorBoundary>
  );
}
