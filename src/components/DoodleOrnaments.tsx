import React from 'react';

/** Hand-drawn curved arc text (matches "YOU ARE INVITED", "NAZI & CICI", "GROOM & BRIDE", etc.) */
export function CurvedText({
  text,
  width = 320,
  height = 58,
  curveDepth = 22,
  fontSize = 24,
  outlined = true,
  className = '',
}: {
  text: string;
  width?: number;
  height?: number;
  curveDepth?: number;
  fontSize?: number;
  outlined?: boolean;
  className?: string;
}) {
  const pathId = React.useId();
  const startY = height - 8;
  const controlY = Math.max(8, startY - curveDepth * 1.9);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`mx-auto overflow-visible select-none ${className}`}
      style={{ width: '100%', maxWidth: width, height: 'auto' }}
      aria-label={text}
    >
      <defs>
        <path
          id={pathId}
          d={`M 16,${startY} Q ${width / 2},${controlY} ${width - 16},${startY}`}
          fill="none"
        />
      </defs>
      <text
        fontSize={fontSize}
        fontWeight={outlined ? 700 : 600}
        className={outlined ? 'font-doodle' : 'font-hand'}
        fill={outlined ? '#A41E1E' : '#4A1414'}
        stroke={outlined ? '#4A1010' : 'none'}
        strokeWidth={outlined ? 3.2 : 0}
        paintOrder="stroke fill"
        letterSpacing={outlined ? '2.5' : '1.5'}
      >
        <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </svg>
  );
}

/** Sketched doodle heart (either outline or scribbled crimson fill like reference screenshots) */
export function SketchHeart({
  filled = false,
  className = 'w-6 h-6',
}: {
  filled?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      {filled ? (
        <path
          d="M18 30.5C17 29.5 6 21.8 5.2 13.8C4.6 8.5 8.8 5.2 13 6.2C15.5 6.8 17.2 8.7 18 10.6C19.1 8.5 21 6.3 24 6C28.4 5.6 31.8 9.2 30.8 14.4C29.6 20.8 20.5 28.4 18 30.5Z"
          fill="#A91D1D"
          stroke="#4A1010"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M18 30C16.8 28.8 7 21.2 6.2 13.5C5.6 8.8 9.2 5.8 13.2 6.8C15.4 7.3 17.1 9.2 18 11C19 9 20.8 6.8 23.8 6.5C28 6.1 31 9.5 30 14.3C28.9 20.4 20.4 28 18 30Z"
          stroke="#3A1212"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/** Ribbon bow & wavy scalloped frame for the QS. Ar-Rum: 21 quote section */
export function RibbonQuoteFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[330px] pt-8 pb-6 px-6">
      {/* Top hand-drawn ribbon bow */}
      <svg
        viewBox="0 0 140 60"
        fill="none"
        className="w-28 h-12 mx-auto -mb-5 relative z-10"
        aria-hidden="true"
      >
        <path
          d="M70 28 C58 10, 32 6, 26 19 C21 30, 44 36, 70 29 C96 36, 119 30, 114 19 C108 6, 82 10, 70 28 Z"
          stroke="#B59279"
          strokeWidth="3.8"
          fill="#FFFDF7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M66 30 C59 42, 49 52, 42 54"
          stroke="#B59279"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <path
          d="M74 30 C81 42, 91 52, 98 54"
          stroke="#B59279"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
      </svg>

      {/* Wavy organic border container */}
      <div className="relative bg-[#FFFBF4] rounded-[42px] border-[2.6px] border-[#B59279] px-6 py-8 shadow-[0_6px_22px_rgba(181,146,121,0.12)]">
        {/* Decorative inner dashed hairline */}
        <div
          className="pointer-events-none absolute inset-2 rounded-[34px] border border-dashed border-[#B59279]/35"
          aria-hidden="true"
        />
        <div className="relative z-10">{children}</div>

        {/* Interlocked heart padlocks at bottom right matching screenshot 2 */}
        <svg
          viewBox="0 0 92 70"
          fill="none"
          className="w-20 h-16 absolute -bottom-5 -right-5 pointer-events-none"
          aria-hidden="true"
        >
          {/* Back padlock */}
          <g transform="translate(36, 4) rotate(14)">
            <path
              d="M12 18 V11 C12 4, 28 4, 28 11 V18"
              stroke="#3A1212"
              strokeWidth="2"
              fill="none"
            />
            <rect
              x="5"
              y="17"
              width="30"
              height="26"
              rx="5"
              fill="#FFFDF7"
              stroke="#3A1212"
              strokeWidth="2"
            />
            <path
              d="M20 36 C16 32, 12 29, 13 25 C14 22.5, 17.5 22.5, 20 25.5 C22.5 22.5, 26 22.5, 27 25 C28 29, 24 32, 20 36 Z"
              stroke="#3A1212"
              strokeWidth="1.6"
              fill="#F8E9E4"
            />
          </g>
          {/* Front padlock */}
          <g transform="translate(6, 16) rotate(-10)">
            <path
              d="M12 18 V11 C12 4, 28 4, 28 11 V18"
              stroke="#3A1212"
              strokeWidth="2"
              fill="none"
            />
            <rect
              x="5"
              y="17"
              width="30"
              height="26"
              rx="5"
              fill="#FFFDF7"
              stroke="#3A1212"
              strokeWidth="2"
            />
            <path
              d="M20 36 C16 32, 12 29, 13 25 C14 22.5, 17.5 22.5, 20 25.5 C22.5 22.5, 26 22.5, 27 25 C28 29, 24 32, 20 36 Z"
              stroke="#3A1212"
              strokeWidth="1.6"
              fill="#F8E9E4"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

/** Pinky promise hands connected by red thread with heart loop (bottom of Quote section) */
export function PinkyPromiseHands() {
  return (
    <svg
      viewBox="0 0 380 110"
      fill="none"
      className="w-full max-w-[380px] mx-auto mt-2 select-none"
      aria-hidden="true"
    >
      {/* Left sleeve & hand */}
      <path
        d="M12 108 C18 82, 24 64, 34 48 C37 43, 44 45, 45 50 C46 43, 52 40, 55 46 C57 40, 62 39, 64 46 C66 36, 72 32, 75 38 C78 44, 71 62, 66 72 C61 82, 57 96, 56 108"
        stroke="#4A1010"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FFFDF7"
      />
      {/* Right sleeve & hand */}
      <path
        d="M368 108 L368 38 C355 46, 342 58, 332 76 L326 108 Z"
        fill="#8E1C1C"
        stroke="#4A1010"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M326 108 C323 92, 319 78, 314 66 C309 55, 304 42, 307 35 C310 30, 316 35, 318 44 C321 38, 327 39, 328 46 C331 41, 336 42, 338 49 C342 45, 348 48, 345 58 C341 72, 338 90, 338 108"
        stroke="#4A1010"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="#FFFDF7"
      />
      {/* Red thread with central heart loop */}
      <path
        d="M72 44 C112 66, 152 84, 182 82 C196 81, 206 66, 198 56 C191 49, 180 56, 184 67 C188 78, 204 86, 224 81 C254 74, 286 56, 308 42"
        stroke="#8B1A1A"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** Dashed pin-to-heart-to-pin divider used in Groom & Bride and Akad/Resepsi */
export function PinHeartDivider({ className = 'my-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 44"
      fill="none"
      className={`w-48 h-10 mx-auto ${className}`}
      aria-hidden="true"
    >
      {/* Left pin */}
      <path
        d="M28 32 C28 32, 18 22, 18 15 C18 9.5, 22.5 5, 28 5 C33.5 5, 38 9.5, 38 15 C38 22, 28 32, 28 32 Z"
        fill="#C9A891"
        stroke="#7D5A47"
        strokeWidth="1.5"
      />
      <circle cx="28" cy="15" r="4" fill="#FFFDF7" />
      {/* Right pin */}
      <path
        d="M192 32 C192 32, 182 22, 182 15 C182 9.5, 186.5 5, 192 5 C197.5 5, 202 9.5, 202 15 C202 22, 192 32, 192 32 Z"
        fill="#C9A891"
        stroke="#7D5A47"
        strokeWidth="1.5"
      />
      <circle cx="192" cy="15" r="4" fill="#FFFDF7" />
      {/* Dashed heart curve */}
      <path
        d="M32 34 C64 40, 88 26, 110 34 C122 25, 128 14, 119 9 C112 5, 108 12, 110 17 C112 12, 108 5, 101 9 C92 14, 98 25, 110 34 C132 26, 156 40, 188 34"
        stroke="#8B6F5E"
        strokeWidth="1.5"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Globe with airplane emblem for top of Groom & Bride maroon wavy card */
export function GlobeAirplaneEmblem() {
  return (
    <svg
      viewBox="0 0 88 80"
      fill="none"
      className="w-20 h-18 mx-auto"
      aria-hidden="true"
    >
      <circle cx="44" cy="40" r="24" fill="#E8C7B8" opacity="0.65" />
      <path
        d="M31 28 C37 25, 45 28, 43 35 C41 41, 32 42, 30 37 Z M48 34 C54 31, 61 36, 59 44 C56 50, 49 51, 47 45 Z"
        fill="#FFFDF7"
        opacity="0.85"
      />
      <ellipse
        cx="44"
        cy="40"
        rx="34"
        ry="15"
        transform="rotate(-24 44 40)"
        stroke="#C59E8A"
        strokeWidth="2.2"
        fill="none"
      />
      {/* Airplane icon */}
      <path
        d="M55 36 L75 26 L65 44 L61 39 L53 42 L57 37 Z"
        fill="#C59E8A"
        stroke="#8B5A48"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Hand-drawn wedding rings with diamond & tiny hearts for Save The Date */
export function WeddingRingsDoodle({ className = 'w-28 h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 100" fill="none" className={className} aria-hidden="true">
      {/* Diamond */}
      <path
        d="M56 26 L46 15 L52 8 L66 8 L72 15 Z"
        stroke="#6B5347"
        strokeWidth="1.8"
        fill="#FFFDF7"
        strokeLinejoin="round"
      />
      <path d="M46 15 H72 M52 8 L56 15 L62 8 M56 15 L56 26" stroke="#6B5347" strokeWidth="1.3" />
      {/* Left ring */}
      <circle cx="46" cy="54" r="22" stroke="#6B5347" strokeWidth="2.2" fill="none" />
      <circle cx="46" cy="54" r="18" stroke="#6B5347" strokeWidth="1.2" fill="none" />
      {/* Right ring */}
      <circle cx="74" cy="58" r="22" stroke="#6B5347" strokeWidth="2.2" fill="none" />
      <circle cx="74" cy="58" r="18" stroke="#6B5347" strokeWidth="1.2" fill="none" />
      {/* Floating tiny hearts */}
      <path
        d="M84 18 C80 14, 77 11, 79 8 C80.5 6.5, 83 7.5, 84 9.5 C85 7.5, 87.5 6.5, 89 8 C91 11, 88 14, 84 18 Z"
        fill="#D7B9A6"
        stroke="#6B5347"
        strokeWidth="1.2"
      />
      <path
        d="M98 30 C95 27, 93 25, 94.5 23 C95.5 22, 97.2 22.8, 98 24 C98.8 22.8, 100.5 22, 101.5 23 C103 25, 101 27, 98 30 Z"
        fill="#D7B9A6"
        stroke="#6B5347"
        strokeWidth="1.1"
      />
    </svg>
  );
}

/** Vintage circular TRAVEL stamp with maroon airplane (bottom-left of Akad/Resepsi frame) */
export function TravelStampBadge({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
      <circle cx="48" cy="48" r="40" fill="#FFFDF7" stroke="#3A1212" strokeWidth="1.8" strokeDasharray="8 3 22 4" />
      <circle cx="48" cy="48" r="24" stroke="#3A1212" strokeWidth="1.3" />
      <ellipse cx="48" cy="48" rx="12" ry="24" stroke="#3A1212" strokeWidth="1.1" />
      <line x1="24" y1="48" x2="72" y2="48" stroke="#3A1212" strokeWidth="1.1" />
      <text
        x="48"
        y="21"
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="700"
        fill="#3A1212"
        letterSpacing="2"
        className="font-studio"
      >
        TRAVEL
      </text>
      <path
        d="M36 57 L62 34 L54 62 L49 53 L39 58 L44 51 Z"
        fill="#8E1C1C"
        stroke="#3A1212"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Subtle sketched hands forming a heart below "Lihat Lokasi Disini" */
export function FingerHeartHands() {
  return (
    <svg
      viewBox="0 0 320 90"
      fill="none"
      className="w-72 h-20 mx-auto mt-5 opacity-75 select-none"
      aria-hidden="true"
    >
      <path
        d="M32 82 C62 70, 92 56, 118 52 C126 51, 134 55, 134 62 C134 69, 122 72, 112 72"
        stroke="#C4A089"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M288 22 C258 40, 224 52, 200 52 C190 52, 184 58, 188 65 C192 71, 206 72, 218 70"
        stroke="#C4A089"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Heart between hands */}
      <path
        d="M160 76 C144 62, 134 48, 140 36 C145 27, 156 30, 160 39 C164 30, 175 27, 180 36 C186 48, 176 62, 160 76 Z"
        stroke="#C4A089"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Spark lines */}
      <path d="M132 34 L126 28 M188 34 L194 28" stroke="#C4A089" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Perforated boarding-pass ticket wrapper for Wedding Gift bank accounts */
export function BoardingPassTicket({
  children,
  tilt = 'left',
}: {
  children: React.ReactNode;
  tilt?: 'left' | 'right' | 'none';
}) {
  const tiltClass =
    tilt === 'left'
      ? '-rotate-2 hover:rotate-0'
      : tilt === 'right'
        ? 'rotate-1.5 hover:rotate-0'
        : '';

  return (
    <div
      className={`relative mx-auto w-full max-w-[330px] bg-[#FFFDF7] border-[2px] border-[#9E7D67] rounded-xl shadow-[0_6px_18px_rgba(58,18,18,0.06)] transition-transform duration-200 ${tiltClass}`}
    >
      {/* Left & right circular ticket notches */}
      <span
        className="w-4 h-4 rounded-full bg-[#FFFDF7] border-r-[2px] border-[#9E7D67] absolute -left-2.5 top-1/2 -translate-y-1/2"
        aria-hidden="true"
      />
      <span
        className="w-4 h-4 rounded-full bg-[#FFFDF7] border-l-[2px] border-[#9E7D67] absolute -right-2.5 top-1/2 -translate-y-1/2"
        aria-hidden="true"
      />

      {/* Top & bottom thin kraft rule lines */}
      <div className="px-4 py-3.5 flex items-stretch">
        <div className="flex-1 pr-3 border-r-[2px] border-dashed border-[#B59279]">
          <div className="border-y border-[#B59279]/55 py-2.5">{children}</div>
        </div>
        {/* Stub side with miniature airplane icon */}
        <div className="w-16 pl-2 flex flex-col items-center justify-center shrink-0">
          <svg viewBox="0 0 48 32" fill="none" className="w-11 h-7" aria-hidden="true">
            <path
              d="M4 20 L18 17 L24 8 L28 8 L25 16 L39 14 L44 16 L39 19 L25 20 L27 26 L23 26 L18 21 L6 23 Z"
              fill="#B59279"
            />
          </svg>
          <span className="text-[10px] font-studio uppercase tracking-widest text-[#9E7D67] mt-1">
            GIFT
          </span>
        </div>
      </div>
    </div>
  );
}
