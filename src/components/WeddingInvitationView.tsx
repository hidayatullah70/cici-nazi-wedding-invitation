import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CalendarPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  MapPin,
  Pause,
  Play,
  QrCode,
  Send,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import {
  AttendanceStatus,
  DEFAULT_MEDIA_ASSETS,
  GuestRsvp,
  InvitationConfig,
} from '../types/invitation';
import {
  buildCalendarMatrix,
  buildGoogleCalendarLink,
  downloadIcsFile,
  formatDotDate,
  formatFullIndonesianDate,
  getCountdownParts,
} from '../lib/dateUtils';
import {
  BoardingPassTicket,
  CurvedText,
  FingerHeartHands,
  GlobeAirplaneEmblem,
  PinHeartDivider,
  PinkyPromiseHands,
  RibbonQuoteFrame,
  SketchHeart,
  TravelStampBadge,
  WeddingRingsDoodle,
} from './DoodleOrnaments';

interface WeddingInvitationViewProps {
  config: InvitationConfig;
  rsvps: GuestRsvp[];
  guestToName: string;
  isOpened: boolean;
  isPlaying: boolean;
  onOpenInvitation: () => void;
  onToggleMusic: () => void;
  onRestartMusic: () => void;
  onSkipMusic: () => void;
  onSubmitRsvp: (data: {
    guestName: string;
    attendance: AttendanceStatus;
    guestCount: number;
    message: string;
  }) => Promise<void>;
  onOpenHostStudio: () => void;
  rsvpTrigger?: number;
  isPreviewMode?: boolean;
}

const WEEKDAY_HEADERS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const ATTENDANCE_TEXT: Record<AttendanceStatus, string> = {
  hadir: 'Hadir',
  tidak_hadir: 'Tidak Hadir',
  ragu: 'Masih Ragu',
};

export const WeddingInvitationView: React.FC<WeddingInvitationViewProps> = ({
  config,
  rsvps,
  guestToName,
  isOpened,
  isPlaying,
  onOpenInvitation,
  onToggleMusic,
  onRestartMusic,
  onSkipMusic,
  onSubmitRsvp,
  onOpenHostStudio,
  rsvpTrigger = 0,
  isPreviewMode = false,
}) => {
  const [likedMusic, setLikedMusic] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showQrisModal, setShowQrisModal] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showRsvpForm, setShowRsvpForm] = useState(false);

  useEffect(() => {
    if (rsvpTrigger > 0) {
      setShowRsvpForm(true);
    }
  }, [rsvpTrigger]);

  // RSVP form state
  const [guestName, setGuestName] = useState(guestToName || '');
  const [attendance, setAttendance] = useState<AttendanceStatus>('hadir');
  const [guestCount, setGuestCount] = useState(1);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [rsvpSuccess, setRsvpSuccess] = useState(false);

  // Live countdown ticker
  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(config.weddingDateISO)
  );

  useEffect(() => {
    setCountdown(getCountdownParts(config.weddingDateISO));
    const timer = window.setInterval(() => {
      setCountdown(getCountdownParts(config.weddingDateISO));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [config.weddingDateISO]);

  useEffect(() => {
    if (guestToName && !guestName) {
      setGuestName(guestToName);
    }
  }, [guestToName, guestName]);

  const calendar = useMemo(
    () => buildCalendarMatrix(config.weddingDateISO),
    [config.weddingDateISO]
  );

  const fullDateLabel = useMemo(
    () => formatFullIndonesianDate(config.weddingDateISO),
    [config.weddingDateISO]
  );

  const dotDateLabel = useMemo(
    () => formatDotDate(config.weddingDateISO),
    [config.weddingDateISO]
  );

  const rsvpStats = useMemo(() => {
    const hadir = rsvps.filter((r) => r.attendance === 'hadir').length;
    const tidakHadir = rsvps.filter((r) => r.attendance === 'tidak_hadir').length;
    const ragu = rsvps.filter((r) => r.attendance === 'ragu').length;
    return { total: rsvps.length, hadir, tidakHadir, ragu };
  }, [rsvps]);

  const handleCopyAccount = async (id: string, accountNumber: string) => {
    try {
      await navigator.clipboard.writeText(accountNumber);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = accountNumber;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpError(null);
    setRsvpSuccess(false);

    if (!guestName.trim()) {
      setRsvpError('Mohon tuliskan nama lengkap Anda.');
      return;
    }
    if (!message.trim()) {
      setRsvpError('Mohon tuliskan ucapan & doa restu untuk kedua mempelai.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitRsvp({
        guestName: guestName.trim(),
        attendance,
        guestCount: attendance === 'tidak_hadir' ? 0 : guestCount,
        message: message.trim(),
      });
      setRsvpSuccess(true);
      setMessage('');
      window.setTimeout(() => setRsvpSuccess(false), 5000);
    } catch (err) {
      setRsvpError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim RSVP. Silakan coba beberapa saat lagi.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const groomImage = config.groomPhotoUrl || DEFAULT_MEDIA_ASSETS.groomPortrait;
  const brideImage = config.bridePhotoUrl || DEFAULT_MEDIA_ASSETS.bridePortrait;

  const googleCalHref = buildGoogleCalendarLink({
    title: `Pernikahan ${config.coupleShortTitle}`,
    isoDate: config.weddingDateISO,
    details: `Akad Nikah (${config.akadTime}) & Resepsi (${config.resepsiTime}) — ${config.brideFullName} & ${config.groomFullName}`,
    location: `${config.venueTitle}, ${config.venueAddress}`,
  });

  // ============================================================================
  // SECTION 1: COVER SCREEN (OPENING GATE)
  // ============================================================================
  if (!isOpened && !isPreviewMode) {
    return (
      <section
        id="cover"
        className="min-h-[100dvh] w-full flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden bg-[#FFFDF7]"
      >
        {/* Floating hand-drawn hearts matching screenshot 1 */}
        <SketchHeart className="w-7 h-7 absolute top-24 left-7 -rotate-12 opacity-80 animate-float-slow" />
        <SketchHeart className="w-8 h-8 absolute top-20 right-7 rotate-12 opacity-80 animate-float-slow" />
        <SketchHeart className="w-6 h-6 absolute top-44 left-5 -rotate-24 opacity-70" />
        <SketchHeart className="w-6 h-6 absolute bottom-32 right-6 rotate-12 opacity-75" />
        <SketchHeart className="w-7 h-7 absolute bottom-20 left-8 -rotate-12 opacity-75" />

        <div className="w-full max-w-[400px] flex flex-col items-center text-center relative z-10">
          <CurvedText
            text={config.coverKicker}
            width={240}
            height={36}
            curveDepth={13}
            fontSize={16}
            outlined={false}
          />

          <h1 className="doodle-title text-[34px] sm:text-[38px] leading-[1.12] mt-1 mb-3 px-2 uppercase">
            {config.coverHeadline}
          </h1>

          {/* Centerpiece Window Couple Illustration */}
          <div className="w-full max-w-[360px] my-2">
            <img
              src={DEFAULT_MEDIA_ASSETS.coverWindowCouple}
              alt={`Ilustrasi pernikahan ${config.coupleShortTitle}`}
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain mix-blend-multiply select-none"
            />
          </div>

          <CurvedText
            text={config.coupleShortTitle}
            width={320}
            height={58}
            curveDepth={18}
            fontSize={29}
            outlined
            className="mt-1"
          />

          <CurvedText
            text={dotDateLabel}
            width={220}
            height={34}
            curveDepth={10}
            fontSize={16}
            outlined={false}
            className="-mt-2 mb-5 tabular-nums"
          />

          {guestToName && (
            <div className="mb-5 px-4 py-2 rounded-xl border border-dashed border-[#B59279] bg-[#FAF3E8]/70">
              <p className="text-[11px] font-studio text-[#6E4742] tracking-wide">
                Kepada Yth. Bapak/Ibu/Saudara/i
              </p>
              <p className="text-base font-bold text-[#3A1212] mt-0.5">{guestToName}</p>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenInvitation}
            className="min-h-[48px] px-14 py-3 rounded-full bg-[#B59279] hover:bg-[#9F7C63] active:scale-[0.98] text-white font-doodle text-lg tracking-wider underline underline-offset-4 decoration-2 border border-[#7A5B47] shadow-[0_6px_18px_rgba(122,91,71,0.22)] transition-all cursor-pointer"
          >
            OPEN
          </button>
          <p className="mt-3 text-xs text-[#6E4742]">
            Ketuk OPEN untuk membuka undangan &amp; memutar musik
          </p>
        </div>
      </section>
    );
  }

  // ============================================================================
  // FULL 8-SECTION SCROLLING INVITATION CONTENT
  // ============================================================================
  return (
    <div className="w-full bg-[#FFFDF7] text-[#3A1212] relative overflow-hidden">
      {/* ==================================================================== */}
      {/* SECTION 2: THE WEDDING OF + QUOTE + INTERACTIVE MP4 MUSIC PLAYER     */}
      {/* ==================================================================== */}
      <section
        id="quote"
        className="pt-14 pb-8 px-5 flex flex-col items-center text-center relative"
      >
        <p className="font-hand font-semibold text-sm tracking-[0.16em] text-[#4A1414]">
          THE WEDDING OF
        </p>

        <CurvedText
          text={config.coupleShortTitle}
          width={330}
          height={60}
          curveDepth={20}
          fontSize={30}
          outlined
          className="mt-0.5"
        />

        {guestToName && (
          <p className="text-xs text-[#6E4742] mt-1 mb-2">
            Spesial untuk <span className="font-bold text-[#3A1212]">{guestToName}</span>
          </p>
        )}

        {/* Floating red hearts beside ribbon frame */}
        <div className="relative w-full max-w-[380px]">
          <SketchHeart
            filled
            className="w-7 h-7 absolute top-14 left-1 -rotate-12 opacity-90"
          />
          <SketchHeart
            filled
            className="w-7 h-7 absolute top-24 right-1 rotate-12 opacity-90"
          />

          <RibbonQuoteFrame>
            <p className="text-[14.5px] leading-[1.7] text-[#3A1212] font-medium">
              &ldquo;{config.quoteText}&rdquo;
            </p>
            <p className="mt-4 text-sm font-bold text-[#4A1414]">{config.quoteSource}</p>
          </RibbonQuoteFrame>
        </div>

        {/* Interactive Music Player Controls matching screenshot 2 */}
        <div className="mt-8 flex flex-col items-center">
          <div className="flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => setLikedMusic((v) => !v)}
              aria-label="Sukai lagu pernikahan"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#FAF3E8] transition-colors cursor-pointer"
            >
              <Heart
                className={`w-6 h-6 transition-transform ${
                  likedMusic
                    ? 'fill-[#9B1C1C] text-[#9B1C1C] scale-110'
                    : 'text-[#3A1212]'
                }`}
              />
            </button>

            <button
              type="button"
              onClick={onRestartMusic}
              aria-label="Ulangi lagu dari awal"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#FAF3E8] transition-colors cursor-pointer"
            >
              <SkipBack className="w-5 h-5 fill-[#3A1212] text-[#3A1212]" />
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
              className="w-14 h-14 rounded-full bg-[#3A0F0F] hover:bg-[#5E1616] active:scale-95 text-[#FFFDF7] flex items-center justify-center shadow-[0_6px_16px_rgba(58,15,15,0.28)] transition-all cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onSkipMusic}
              aria-label="Lompat 15 detik"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#FAF3E8] transition-colors cursor-pointer"
            >
              <SkipForward className="w-5 h-5 fill-[#3A1212] text-[#3A1212]" />
            </button>

            <a
              href="#rsvp"
              aria-label="Kirim ucapan"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full hover:bg-[#FAF3E8] transition-colors"
            >
              <Send className="w-5 h-5 text-[#3A1212]" />
            </a>
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-[#4A1414]">
            {isPlaying ? (
              <>
                <span className="inline-flex items-end gap-0.5 h-3.5" aria-hidden="true">
                  <span className="w-0.5 h-full bg-[#9B1C1C] rounded-full animate-eq-1 origin-bottom" />
                  <span className="w-0.5 h-full bg-[#9B1C1C] rounded-full animate-eq-2 origin-bottom" />
                  <span className="w-0.5 h-full bg-[#9B1C1C] rounded-full animate-eq-3 origin-bottom" />
                </span>
                <span>NOW PLAYING · AKHIRNYA KAMI MENIKAH</span>
              </>
            ) : (
              <span>CLICK TO PLAY</span>
            )}
          </div>
        </div>

        <PinkyPromiseHands />
      </section>

      {/* ==================================================================== */}
      {/* SECTION 3: BRIDE & GROOM                                             */}
      {/* ==================================================================== */}
      <section
        id="mempelai"
        className="py-12 px-5 flex flex-col items-center text-center relative"
      >
        <CurvedText
          text="BRIDE & GROOM"
          width={300}
          height={54}
          curveDepth={18}
          fontSize={28}
          outlined
        />

        {/* Two tilted postage-stamp portraits connected by dashed heart trail */}
        <div className="relative w-full max-w-[360px] flex items-center justify-between gap-4 my-5 px-2">
          <SketchHeart filled className="w-5 h-5 absolute -top-4 left-0 -rotate-12" />
          <SketchHeart filled className="w-5 h-5 absolute bottom-4 -right-1 rotate-12" />

          {/* Dashed paper-plane connector */}
          <svg
            viewBox="0 0 110 44"
            fill="none"
            className="w-24 h-10 absolute top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none"
            aria-hidden="true"
          >
            <path
              d="M6 26 C22 36, 48 34, 54 19 C59 7, 45 4, 42 14 C39 24, 58 34, 86 14"
              stroke="#3A1212"
              strokeWidth="1.6"
              strokeDasharray="4 4"
            />
            <path
              d="M84 12 L102 8 L92 20 L89 15 Z"
              fill="#FFFDF7"
              stroke="#3A1212"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>

          {/* Bride stamp (first) */}
          <div className="w-[45%] -rotate-6 transition-transform duration-200 hover:rotate-0">
            <div className="stamp-frame rounded-sm">
              <div className="aspect-[4/4.5] overflow-hidden bg-[#FDF2EE] border border-[#4A1818]/30">
                <img
                  src={brideImage}
                  alt={config.brideFullName}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${
                    config.bridePhotoUrl ? '' : 'mix-blend-multiply'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Groom stamp (second) */}
          <div className="w-[45%] rotate-6 transition-transform duration-200 hover:rotate-0">
            <div className="stamp-frame rounded-sm">
              <div className="aspect-[4/4.5] overflow-hidden bg-[#FDF2EE] border border-[#4A1818]/30">
                <img
                  src={groomImage}
                  alt={config.groomFullName}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full object-cover ${
                    config.groomPhotoUrl ? '' : 'mix-blend-multiply'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Maroon wavy frame with Globe-Airplane emblem matching screenshot 3 */}
        <div className="relative w-full max-w-[350px] mt-8 pt-7">
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 bg-[#FFFDF7] px-2">
            <GlobeAirplaneEmblem />
          </div>

          <div className="rounded-[34px] border-[3.5px] border-[#8E1C1C] bg-[#FFFDF7] px-6 pt-14 pb-10 shadow-[0_8px_24px_rgba(142,28,28,0.08)]">
            <h2 className="doodle-title-sm text-[26px] uppercase">
              {config.brideFullName}
            </h2>
            <p className="mt-2 text-[15px] font-semibold text-[#4A1414]">
              {config.brideOrderLabel}
            </p>
            <p className="text-[15px] font-semibold text-[#4A1414] leading-relaxed">
              {config.brideParents}
            </p>

            <PinHeartDivider className="my-7" />

            <h2 className="doodle-title-sm text-[26px] uppercase">
              {config.groomFullName}
            </h2>
            <p className="mt-2 text-[15px] font-semibold text-[#4A1414]">
              {config.groomOrderLabel}
            </p>
            <p className="text-[15px] font-semibold text-[#4A1414] leading-relaxed">
              {config.groomParents}
            </p>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 4: SAVE THE DATE, CALENDAR MEI 2027, AKAD NIKAH & RESEPSI    */}
      {/* ==================================================================== */}
      <section
        id="acara"
        className="py-12 px-5 flex flex-col items-center text-center relative"
      >
        {/* Header + Wedding Rings matching screenshot 4 */}
        <div className="w-full max-w-[360px] flex items-start justify-between px-2">
          <div className="text-left -rotate-3 pt-2">
            <h2 className="doodle-title text-[32px] leading-[1.08] uppercase">
              SAVE THE
              <br />
              <span className="ml-6">DATE</span>
            </h2>
          </div>
          <WeddingRingsDoodle className="w-28 h-24 -mt-2 shrink-0" />
        </div>

        {/* Dashed airplane swoosh */}
        <svg
          viewBox="0 0 220 44"
          fill="none"
          className="w-48 h-10 -mt-3 mb-2 self-start ml-8"
          aria-hidden="true"
        >
          <path
            d="M8 6 C30 22, 22 40, 44 38 C64 36, 52 14, 72 16 C92 18, 128 32, 168 18"
            stroke="#3A1212"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M164 16 L186 10 L174 26 L170 20 L161 22 Z"
            fill="#8E1C1C"
            stroke="#3A1212"
            strokeWidth="1.2"
          />
        </svg>

        {/* Dynamic Monthly Calendar (MEI 2027) */}
        <div className="w-full max-w-[330px] relative my-3">
          <SketchHeart filled className="w-5 h-5 absolute top-14 -left-4 -rotate-12" />
          <SketchHeart filled className="w-5 h-5 absolute -top-2 -right-2 rotate-12" />

          <h3 className="doodle-title-sm text-xl uppercase tracking-wider mb-4">
            {calendar.monthYearLabel}
          </h3>

          <div className="grid grid-cols-7 gap-y-2.5 text-center tabular-nums">
            {WEEKDAY_HEADERS.map((day) => (
              <div
                key={day}
                className="text-xs font-bold text-[#4A1414] pb-1"
              >
                {day}
              </div>
            ))}
            {calendar.cells.map((dayNum, idx) => {
              const isWeddingDay = dayNum === calendar.highlightDay;
              return (
                <div
                  key={`${dayNum ?? 'empty'}-${idx}`}
                  className="h-9 flex items-center justify-center relative"
                >
                  {dayNum !== null && (
                    <>
                      {isWeddingDay && (
                        <svg
                          viewBox="0 0 44 40"
                          fill="none"
                          className="w-11 h-10 absolute inset-0 m-auto pointer-events-none"
                          aria-hidden="true"
                        >
                          <path
                            d="M22 36 C12 28, 4 21, 5 13 C6 6.5, 13.5 4.5, 19 8.5 C20.4 9.5, 21.3 11, 22 12.2 C22.7 11, 23.6 9.5, 25 8.5 C30.5 4.5, 38 6.5, 39 13 C40 21, 32 28, 22 36 Z"
                            stroke="#4A1010"
                            strokeWidth="2.2"
                            fill="#F8E9E4"
                          />
                        </svg>
                      )}
                      <span
                        className={`relative z-10 text-[15px] ${
                          isWeddingDay
                            ? 'font-bold text-[#8E1C1C]'
                            : 'font-medium text-[#3A1212]'
                        }`}
                      >
                        {dayNum}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Live Countdown Strip */}
          {!countdown.isPast && (
            <div className="mt-6 pt-4 border-t border-dashed border-[#D9C3B0] grid grid-cols-4 gap-2 tabular-nums">
              {[
                { label: 'Hari', val: countdown.days },
                { label: 'Jam', val: countdown.hours },
                { label: 'Menit', val: countdown.minutes },
                { label: 'Detik', val: countdown.seconds },
              ].map((unit) => (
                <div key={unit.label} className="bg-[#FAF3E8] rounded-xl py-2 px-1">
                  <div className="font-doodle text-xl text-[#9B1C1C] leading-none">
                    {String(unit.val).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] text-[#6E4742] mt-1">{unit.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Wavy Tan Frame for Akad Nikah, Resepsi & Venue matching screenshot 5 */}
        <div className="relative w-full max-w-[350px] mt-8">
          <div className="rounded-[34px] border-[3.5px] border-[#C69878] bg-[#FFFDF7] px-6 py-9 shadow-[0_8px_24px_rgba(198,152,120,0.14)]">
            <h3 className="doodle-title-sm text-[26px] uppercase">AKAD NIKAH</h3>
            <p className="mt-2.5 text-[15.5px] font-semibold text-[#4A1414]">
              {fullDateLabel}
            </p>
            <p className="mt-1 text-[15px] font-semibold text-[#4A1414] tabular-nums">
              {config.akadTime}
            </p>

            <PinHeartDivider className="my-6" />

            <h3 className="doodle-title-sm text-[26px] uppercase">RESEPSI</h3>
            <p className="mt-2.5 text-[15.5px] font-semibold text-[#4A1414]">
              {fullDateLabel}
            </p>
            <p className="mt-1 text-[15px] font-semibold text-[#4A1414] tabular-nums">
              {config.resepsiTime}
            </p>

            <div className="mt-8 pt-6 border-t border-dashed border-[#D9C3B0]">
              <p className="text-[15.5px] font-bold text-[#4A1414]">
                {config.venueTitle}
              </p>
              <p className="mt-1 text-[14.5px] font-medium text-[#4A1414] leading-relaxed">
                {config.venueAddress}
              </p>
            </div>
          </div>

          {/* Vintage TRAVEL stamp overlapping bottom-left corner */}
          <TravelStampBadge className="w-20 h-20 absolute -bottom-7 -left-3 -rotate-6 pointer-events-none" />
        </div>

        {/* Action buttons: Lihat Lokasi Disini + Simpan Kalender */}
        <div className="mt-10 flex flex-col items-center gap-3 w-full max-w-[280px]">
          <button
            type="button"
            onClick={() => setShowLocationModal(true)}
            className="w-full min-h-[46px] px-7 py-2.5 rounded-full bg-[#8B1515] hover:bg-[#6D1010] active:scale-[0.98] text-white font-doodle text-[17px] tracking-wide underline underline-offset-4 decoration-2 shadow-[0_6px_16px_rgba(139,21,21,0.24)] transition-all cursor-pointer"
          >
            Lihat Lokasi Disini
          </button>

          <div className="flex items-center justify-center gap-4 text-xs font-studio font-medium text-[#6E4742]">
            <a
              href={googleCalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 py-2 hover:text-[#9B1C1C] transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Google Calendar
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() =>
                downloadIcsFile({
                  title: `Pernikahan ${config.coupleShortTitle}`,
                  isoDate: config.weddingDateISO,
                  details: `Akad Nikah (${config.akadTime}) & Resepsi (${config.resepsiTime})`,
                  location: `${config.venueTitle}, ${config.venueAddress}`,
                })
              }
              className="inline-flex items-center gap-1.5 py-2 hover:text-[#9B1C1C] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Simpan (.ics)
            </button>
          </div>
        </div>

        <FingerHeartHands />
      </section>

      {/* ==================================================================== */}
      {/* SECTION 5: LOVE STORY (WINDING TRAVEL PATH)                          */}
      {/* ==================================================================== */}
      <section
        id="cerita"
        className="py-12 px-5 flex flex-col items-center relative"
      >
        <CurvedText
          text="LOVE STORY"
          width={290}
          height={54}
          curveDepth={18}
          fontSize={30}
          outlined
        />

        <div className="w-full max-w-[380px] mt-4 space-y-8 relative">
          {/* Chapter 1: Groom holding phone on left + text on right */}
          {config.loveStory[0] && (
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-5">
                <img
                  src={DEFAULT_MEDIA_ASSETS.loveStoryGroomPhone}
                  alt="Ilustrasi mempelai pria memegang ponsel"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto mix-blend-multiply select-none"
                />
              </div>
              <div className="col-span-7 text-center px-1">
                <h3 className="font-hand font-bold text-[15px] text-[#4A1414] mb-2">
                  {config.loveStory[0].title}
                </h3>
                <p className="text-[13.5px] leading-[1.65] text-[#3A1212]">
                  {config.loveStory[0].body}
                </p>
              </div>
            </div>
          )}

          {/* Winding dashed connector with pin & plane */}
          <div className="flex justify-center -my-3">
            <svg viewBox="0 0 280 56" fill="none" className="w-64 h-14" aria-hidden="true">
              <path
                d="M44 10 C84 6, 130 10, 140 28 C150 46, 198 48, 236 38"
                stroke="#A08574"
                strokeWidth="2.2"
                strokeDasharray="6 6"
                strokeLinecap="round"
              />
              <circle cx="44" cy="10" r="5" fill="#FFFDF7" stroke="#8C6D5A" strokeWidth="2" />
              <path
                d="M126 26 L154 20 L142 35 L138 29 L129 31 Z"
                fill="#FFFDF7"
                stroke="#3A1212"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <circle cx="236" cy="38" r="5" fill="#FFFDF7" stroke="#8C6D5A" strokeWidth="2" />
            </svg>
          </div>

          {/* Chapter 2: Text on left + boarding pass doodle on right */}
          {config.loveStory[1] && (
            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-8 text-center px-1">
                <h3 className="font-hand font-bold text-[15px] text-[#4A1414] mb-2">
                  {config.loveStory[1].title}
                </h3>
                <p className="text-[13.5px] leading-[1.65] text-[#3A1212]">
                  {config.loveStory[1].body}
                </p>
              </div>
              <div className="col-span-4 flex flex-col items-center justify-center">
                {/* Hand-drawn miniature boarding pass tickets matching screenshot 6 */}
                <svg viewBox="0 0 96 96" fill="none" className="w-24 h-24" aria-hidden="true">
                  <g transform="translate(20, 10) rotate(14)">
                    <rect
                      x="6"
                      y="6"
                      width="42"
                      height="64"
                      rx="6"
                      fill="#FFFDF7"
                      stroke="#3A1212"
                      strokeWidth="2"
                    />
                    <line x1="12" y1="22" x2="42" y2="22" stroke="#3A1212" strokeWidth="1.5" strokeDasharray="3 3" />
                    <path d="M18 46 L36 36 L30 52 L26 47 Z" fill="#9B1C1C" />
                  </g>
                  <g transform="translate(10, 18) rotate(-14)">
                    <rect
                      x="6"
                      y="6"
                      width="42"
                      height="64"
                      rx="6"
                      fill="#FFFDF7"
                      stroke="#3A1212"
                      strokeWidth="2"
                    />
                    <line x1="12" y1="22" x2="42" y2="22" stroke="#3A1212" strokeWidth="1.5" strokeDasharray="3 3" />
                    <path d="M18 46 L36 36 L30 52 L26 47 Z" fill="#9B1C1C" />
                  </g>
                </svg>
              </div>
            </div>
          )}

          {/* Chapter 3: Text on left + Bride holding phone on right */}
          {config.loveStory[2] && (
            <div className="grid grid-cols-12 gap-3 items-center pt-2">
              <div className="col-span-7 text-center px-1">
                <h3 className="font-hand font-bold text-[15px] text-[#4A1414] mb-2">
                  {config.loveStory[2].title}
                </h3>
                <p className="text-[13.5px] leading-[1.65] text-[#3A1212]">
                  {config.loveStory[2].body}
                </p>
              </div>
              <div className="col-span-5">
                <img
                  src={DEFAULT_MEDIA_ASSETS.loveStoryBridePhone}
                  alt="Ilustrasi mempelai wanita memegang ponsel"
                  referrerPolicy="no-referrer"
                  className="w-full h-auto mix-blend-multiply select-none"
                />
              </div>
            </div>
          )}

          {/* Extra chapters if user adds more in Host Studio */}
          {config.loveStory.slice(3).map((chapter, index) => (
            <div
              key={`${chapter.title}-${index}`}
              className="rounded-2xl border border-dashed border-[#B59279] bg-[#FAF3E8]/50 p-4 text-center"
            >
              <h3 className="font-hand font-bold text-[15px] text-[#4A1414] mb-1.5">
                {chapter.title}
              </h3>
              <p className="text-[13.5px] leading-[1.65] text-[#3A1212]">
                {chapter.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 6: WEDDING GIFT (BOARDING-PASS BANK ACCOUNTS + BARCODE QRIS) */}
      {/* ==================================================================== */}
      <section
        id="hadiah"
        className="py-12 px-5 flex flex-col items-center text-center relative"
      >
        <div className="relative w-full max-w-[360px]">
          <SketchHeart filled className="w-6 h-6 absolute top-1 right-1 rotate-12" />
          <CurvedText
            text="WEDDING GIFT"
            width={310}
            height={54}
            curveDepth={18}
            fontSize={29}
            outlined
          />
        </div>

        <p className="mt-2 max-w-[340px] text-[13.5px] leading-[1.65] text-[#4A1414] font-medium">
          {config.giftIntro}
        </p>

        {/* Boarding-Pass Bank Transfer Tickets matching screenshot 7 */}
        <div className="w-full max-w-[360px] mt-7 space-y-6">
          {config.giftAccounts.map((acc, idx) => {
            const isCopied = copiedId === acc.id;
            return (
              <BoardingPassTicket
                key={acc.id}
                tilt={idx % 2 === 0 ? 'left' : 'right'}
              >
                <div className="text-left pl-1">
                  <p className="font-studio font-bold text-sm tracking-wide text-[#4A1414]">
                    {acc.bankName}
                  </p>
                  <p className="font-studio font-bold text-lg text-[#3A1212] tabular-nums tracking-wide mt-0.5">
                    {acc.accountNumber}
                  </p>
                  <p className="text-sm font-medium text-[#6E4742] mt-0.5">
                    a.n. {acc.accountHolder}
                  </p>
                  <div className="mt-2.5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleCopyAccount(acc.id, acc.accountNumber)}
                      className={`min-h-[36px] px-4 py-1.5 rounded-md text-xs font-studio font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                        isCopied
                          ? 'bg-[#2E6B3E] text-white'
                          : 'bg-[#7F1D1D] hover:bg-[#5E1414] text-white'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </BoardingPassTicket>
            );
          })}

          {/* QRIS / Barcode Tanda Kasih Card */}
          <div className="pt-2">
            <div className="mx-auto w-full max-w-[330px] rounded-2xl border-[2px] border-[#9E7D67] bg-[#FAF3E8]/65 p-5 shadow-[0_6px_18px_rgba(58,18,18,0.06)]">
              <div className="flex items-center justify-center gap-2 text-[#4A1414] font-studio font-bold text-sm">
                <QrCode className="w-4 h-4 text-[#9B1C1C]" />
                <span>{config.qrisLabel || 'QRIS / Barcode Hadiah'}</span>
              </div>

              <div className="mt-3 mx-auto w-44 h-44 bg-white p-3 rounded-xl border border-[#D9C3B0] flex items-center justify-center">
                {config.qrisImageUrl ? (
                  <img
                    src={config.qrisImageUrl}
                    alt={config.qrisLabel}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <QRCodeSVG
                    value={
                      config.qrisPayload ||
                      `WEDDING-GIFT:${config.coupleShortTitle}:${config.weddingDateISO}`
                    }
                    size={152}
                    fgColor="#3A1212"
                    bgColor="#FFFFFF"
                    level="M"
                  />
                )}
              </div>

              <p className="mt-2.5 text-xs text-[#6E4742]">
                Pindai barcode QRIS di atas melalui aplikasi m-Banking atau e-Wallet
              </p>

              <button
                type="button"
                onClick={() => setShowQrisModal(true)}
                className="mt-3 min-h-[40px] px-5 py-2 rounded-full border border-[#8B1515] text-[#8B1515] hover:bg-[#8B1515] hover:text-white text-xs font-studio font-semibold transition-colors cursor-pointer"
              >
                Perbesar Barcode / QRIS
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 7: LOVE YOUR WISHES (RSVP & LIVE GUESTBOOK COMMENTS)         */}
      {/* ==================================================================== */}
      <section
        id="rsvp"
        className="py-12 px-5 flex flex-col items-center text-center relative"
      >
        <CurvedText
          text="LOVE YOUR WISHES"
          width={340}
          height={58}
          curveDepth={20}
          fontSize={29}
          outlined
        />

        <p className="font-hand font-bold text-sm text-[#4A1414] mt-1">
          Kindly Confirm Your Attendance
        </p>

        <p className="mt-3 max-w-[340px] text-[13.5px] leading-[1.7] text-[#3A1212]">
          {config.rsvpIntro}
        </p>

        {/* Prominent Maroon RSVP Button matching screenshot 8 */}
        <button
          type="button"
          onClick={() => setShowRsvpForm((prev) => !prev)}
          className="mt-6 min-h-[50px] px-16 py-3 rounded-full bg-[#7F1D1D] hover:bg-[#611313] active:scale-[0.98] text-white font-doodle text-lg tracking-wider shadow-[0_8px_20px_rgba(127,29,29,0.26)] transition-all cursor-pointer"
        >
          {showRsvpForm ? 'Tutup Formulir RSVP' : 'RSVP'}
        </button>

        {/* Clean Unboxed Attendance Summary Metadata (Zero-Pill Discipline) */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs font-studio text-[#6E4742] tabular-nums">
          <span>
            <strong className="text-[#3A1212]">{rsvpStats.total}</strong> Ucapan
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#2E6B3E]">{rsvpStats.hadir}</strong> Hadir
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-[#9B1C1C]">{rsvpStats.tidakHadir}</strong> Tidak Hadir
          </span>
          {rsvpStats.ragu > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-[#8C6239]">{rsvpStats.ragu}</strong> Ragu
              </span>
            </>
          )}
        </div>

        {/* Interactive RSVP & Ucapan Form */}
        {showRsvpForm && (
          <form
            onSubmit={handleRsvpSubmit}
            className="mt-6 w-full max-w-[360px] rounded-2xl border-[2px] border-[#B59279] bg-[#FAF3E8]/80 p-5 text-left font-studio space-y-4"
          >
            <div>
              <label
                htmlFor="rsvp-name"
                className="block text-xs font-semibold text-[#4A1414] mb-1.5"
              >
                Nama Tamu
              </label>
              <input
                id="rsvp-name"
                type="text"
                maxLength={80}
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Contoh: Rina & Keluarga"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#D9C3B0] text-sm text-[#3A1212] focus:outline-none focus:border-[#9B1C1C]"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#4A1414] mb-1.5">
                Konfirmasi Kehadiran
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['hadir', 'tidak_hadir', 'ragu'] as AttendanceStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setAttendance(status)}
                    className={`min-h-[42px] px-2 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      attendance === status
                        ? 'bg-[#7F1D1D] text-white border-[#7F1D1D]'
                        : 'bg-white text-[#4A1414] border-[#D9C3B0] hover:border-[#9B1C1C]'
                    }`}
                  >
                    {ATTENDANCE_TEXT[status]}
                  </button>
                ))}
              </div>
            </div>

            {attendance !== 'tidak_hadir' && (
              <div>
                <label
                  htmlFor="rsvp-count"
                  className="block text-xs font-semibold text-[#4A1414] mb-1.5"
                >
                  Jumlah Tamu Hadir
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
                    className="w-10 h-10 rounded-xl bg-white border border-[#D9C3B0] font-bold text-[#4A1414] hover:border-[#9B1C1C] cursor-pointer"
                  >
                    -
                  </button>
                  <span
                    id="rsvp-count"
                    className="w-12 text-center font-bold text-base text-[#3A1212] tabular-nums"
                  >
                    {guestCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGuestCount((c) => Math.min(10, c + 1))}
                    className="w-10 h-10 rounded-xl bg-white border border-[#D9C3B0] font-bold text-[#4A1414] hover:border-[#9B1C1C] cursor-pointer"
                  >
                    +
                  </button>
                  <span className="text-xs text-[#6E4742]">orang</span>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="rsvp-message"
                  className="text-xs font-semibold text-[#4A1414]"
                >
                  Ucapan &amp; Doa Restu
                </label>
                <span className="text-[11px] text-[#6E4742] tabular-nums">
                  {message.length}/500
                </span>
              </div>
              <textarea
                id="rsvp-message"
                rows={3}
                maxLength={500}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tuliskan doa terbaik untuk Cici & Nazi..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D9C3B0] text-sm text-[#3A1212] focus:outline-none focus:border-[#9B1C1C] resize-none"
              />
            </div>

            {rsvpError && (
              <p className="text-xs font-medium text-[#9B1C1C] bg-[#FDECEC] border border-[#F5C2C2] rounded-xl px-3 py-2">
                {rsvpError}
              </p>
            )}

            {rsvpSuccess && (
              <p className="text-xs font-medium text-[#1F5A32] bg-[#EAF7EE] border border-[#B8E2C4] rounded-xl px-3 py-2">
                Terima kasih! Konfirmasi kehadiran &amp; ucapan Anda telah tersimpan.
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[46px] rounded-xl bg-[#7F1D1D] hover:bg-[#5E1414] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {isSubmitting ? 'Mengirim Ucapan...' : 'Kirim Konfirmasi & Ucapan'}
            </button>
          </form>
        )}

        {/* Live Wishes / Guestbook Wall */}
        <div className="mt-8 w-full max-w-[360px] text-left">
          <div className="flex items-center justify-between pb-2 border-b border-dashed border-[#D9C3B0]">
            <h3 className="font-hand font-bold text-sm text-[#4A1414]">
              Ucapan &amp; Doa Tamu
            </h3>
            {!showRsvpForm && (
              <button
                type="button"
                onClick={() => setShowRsvpForm(true)}
                className="text-xs font-studio font-semibold text-[#9B1C1C] hover:underline cursor-pointer"
              >
                + Tulis Ucapan
              </button>
            )}
          </div>

          {rsvps.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#6E4742]">
                Belum ada ucapan yang masuk. Jadilah yang pertama mengirimkan doa untuk{' '}
                {config.coupleShortTitle}!
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {rsvps.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-[#E6D5C5] bg-[#FFFBF4] p-3.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-studio font-bold text-sm text-[#3A1212] truncate">
                      {item.guestName}
                    </h4>
                    <span
                      className={`text-[11px] font-studio font-semibold shrink-0 ${
                        item.attendance === 'hadir'
                          ? 'text-[#2E6B3E]'
                          : item.attendance === 'tidak_hadir'
                            ? 'text-[#9B1C1C]'
                            : 'text-[#8C6239]'
                      }`}
                    >
                      {ATTENDANCE_TEXT[item.attendance]}
                      {item.attendance !== 'tidak_hadir' && item.guestCount > 0
                        ? ` (${item.guestCount})`
                        : ''}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4A1414] whitespace-pre-line">
                    {item.message}
                  </p>
                  {item.createdAt && (
                    <p className="mt-2 text-[11px] font-studio text-[#8D6E63]">
                      {new Intl.DateTimeFormat('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(item.createdAt)}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ==================================================================== */}
      {/* SECTION 8: CLOSING — SEE YOU AT OUR WEDDING DAY!                     */}
      {/* ==================================================================== */}
      <section
        id="penutup"
        className="pt-10 pb-28 px-5 flex flex-col items-center text-center relative"
      >
        <h2 className="doodle-title-sm text-[23px] sm:text-[26px] uppercase tracking-wide">
          {config.closingHeadline}
        </h2>

        <p className="mt-3 max-w-[320px] text-[14px] leading-[1.65] text-[#4A1414]">
          {config.closingSubtext}
        </p>

        <div className="w-full max-w-[290px] mt-5">
          <img
            src={DEFAULT_MEDIA_ASSETS.closingCoupleTogether}
            alt={`Pasangan ${config.coupleShortTitle}`}
            referrerPolicy="no-referrer"
            className="w-full h-auto mix-blend-multiply select-none"
          />
        </div>

        <p className="mt-3 font-hand font-bold text-xs tracking-[0.2em] text-[#4A1414] uppercase">
          WITH LOVE
        </p>
        <p className="mt-1 font-doodle font-bold text-xl tracking-wider text-[#3A1212] uppercase">
          {config.coupleShortTitle}
        </p>

        <footer className="mt-10 pt-6 border-t border-dashed border-[#D9C3B0] w-full max-w-[320px] flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onOpenHostStudio}
            className="text-xs font-studio font-medium text-[#6E4742] hover:text-[#9B1C1C] underline underline-offset-4 cursor-pointer"
          >
            Kelola Template &amp; Sinkronisasi Google Sheets (Tuan Rumah)
          </button>
          <p className="text-[11px] font-studio text-[#8D6E63]">
            Copyright 2026{' '}
            <a
              href="https://bionora.my.id"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#6E4742] hover:text-[#9B1C1C] underline decoration-transparent hover:decoration-[#9B1C1C] underline-offset-4 transition-colors"
            >
              BionoraDev
            </a>{' '}
            - All Rights Reserved
          </p>
        </footer>
      </section>

      {/* ==================================================================== */}
      {/* MODAL: LOCATION & GOOGLE MAPS                                        */}
      {/* ==================================================================== */}
      {showLocationModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 font-studio"
          role="dialog"
          aria-modal="true"
          aria-label="Lokasi Acara"
        >
          <div className="bg-[#FFFDF7] border border-[#D9C3B0] rounded-3xl max-w-md w-full p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-[#4A1414] font-bold">
                <MapPin className="w-5 h-5 text-[#9B1C1C]" />
                <span>Lokasi Akad &amp; Resepsi</span>
              </div>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                aria-label="Tutup modal lokasi"
                className="w-9 h-9 rounded-full hover:bg-[#FAF3E8] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 text-[#4A1414]" />
              </button>
            </div>

            <p className="text-sm font-bold text-[#3A1212]">{config.venueTitle}</p>
            <p className="text-xs text-[#6E4742] mt-1 leading-relaxed">
              {config.venueAddress}
            </p>

            <div className="mt-4 rounded-2xl overflow-hidden border border-[#D9C3B0] bg-[#FAF3E8] h-52">
              <iframe
                title="Peta Lokasi Pernikahan"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(
                  config.venueAddress
                )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
              <a
                href={
                  config.mapsUrl ||
                  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    config.venueAddress
                  )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-h-[44px] rounded-xl bg-[#7F1D1D] hover:bg-[#5E1414] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                Buka di Google Maps
              </a>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                className="min-h-[44px] px-4 rounded-xl border border-[#D9C3B0] text-sm font-medium text-[#4A1414] hover:bg-[#FAF3E8] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ZOOM QRIS / BARCODE                                           */}
      {/* ==================================================================== */}
      {showQrisModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 font-studio"
          role="dialog"
          aria-modal="true"
          aria-label="Barcode QRIS Hadiah Pernikahan"
        >
          <div className="bg-[#FFFDF7] border border-[#D9C3B0] rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="font-bold text-sm text-[#3A1212]">
                {config.qrisLabel || 'QRIS Tanda Kasih'}
              </span>
              <button
                type="button"
                onClick={() => setShowQrisModal(false)}
                aria-label="Tutup modal QRIS"
                className="w-9 h-9 rounded-full hover:bg-[#FAF3E8] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 text-[#4A1414]" />
              </button>
            </div>

            <div className="mx-auto bg-white p-4 rounded-2xl border border-[#D9C3B0] inline-flex items-center justify-center">
              {config.qrisImageUrl ? (
                <img
                  src={config.qrisImageUrl}
                  alt={config.qrisLabel}
                  referrerPolicy="no-referrer"
                  className="w-64 h-64 object-contain"
                />
              ) : (
                <QRCodeSVG
                  value={
                    config.qrisPayload ||
                    `WEDDING-GIFT:${config.coupleShortTitle}:${config.weddingDateISO}`
                  }
                  size={232}
                  fgColor="#3A1212"
                  bgColor="#FFFFFF"
                  level="H"
                />
              )}
            </div>

            <p className="mt-3 text-xs text-[#6E4742]">
              Arahkan kamera aplikasi pembayaran / m-Banking Anda untuk memindai barcode ini.
            </p>
            <p className="mt-1 text-xs font-semibold text-[#4A1414]">
              {config.brideFullName} &amp; {config.groomFullName}
            </p>

            <button
              type="button"
              onClick={() => setShowQrisModal(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-[#7F1D1D] text-white text-sm font-semibold hover:bg-[#5E1414] transition-colors cursor-pointer"
            >
              Selesai
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
