const INDONESIAN_MONTHS = [
  'JANUARI',
  'FEBRUARI',
  'MARET',
  'APRIL',
  'MEI',
  'JUNI',
  'JULI',
  'AGUSTUS',
  'SEPTEMBER',
  'OKTOBER',
  'NOVEMBER',
  'DESEMBER',
];

const INDONESIAN_MONTHS_TITLE = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const INDONESIAN_DAYS = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function parseISODateParts(isoDate: string): {
  year: number;
  monthIndex: number; // 0-11
  day: number;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return { year: 2027, monthIndex: 4, day: 29 };
  }
  const year = Number(match[1]);
  const monthIndex = Math.min(11, Math.max(0, Number(match[2]) - 1));
  const day = Math.min(31, Math.max(1, Number(match[3])));
  return { year, monthIndex, day };
}

export function formatDotDate(isoDate: string): string {
  const { year, monthIndex, day } = parseISODateParts(isoDate);
  const dd = String(day).padStart(2, '0');
  const mm = String(monthIndex + 1).padStart(2, '0');
  return `${dd} . ${mm} . ${year}`;
}

export function formatFullIndonesianDate(isoDate: string): string {
  const { year, monthIndex, day } = parseISODateParts(isoDate);
  const dateObj = new Date(year, monthIndex, day);
  const dayName = INDONESIAN_DAYS[dateObj.getDay()];
  const monthName = INDONESIAN_MONTHS_TITLE[monthIndex];
  return `${dayName}, ${day} ${monthName} ${year}`;
}

export function getMonthYearUpper(isoDate: string): string {
  const { year, monthIndex } = parseISODateParts(isoDate);
  return `${INDONESIAN_MONTHS[monthIndex]} ${year}`;
}

export function buildCalendarMatrix(isoDate: string): {
  monthYearLabel: string;
  highlightDay: number;
  cells: (number | null)[];
} {
  const { year, monthIndex, day } = parseISODateParts(isoDate);
  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(d);
  }

  return {
    monthYearLabel: `${INDONESIAN_MONTHS[monthIndex]} ${year}`,
    highlightDay: day,
    cells,
  };
}

export function getCountdownParts(isoDate: string): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
} {
  const { year, monthIndex, day } = parseISODateParts(isoDate);
  // Target 08:00 WIB (UTC+7)
  const targetMs = Date.UTC(year, monthIndex, day, 1, 0, 0);
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPast: false };
}

export function buildGoogleCalendarLink(params: {
  title: string;
  isoDate: string;
  details: string;
  location: string;
}): string {
  const { year, monthIndex, day } = parseISODateParts(params.isoDate);
  const y = String(year);
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  // 08:00 - 15:00 WIB -> 01:00 - 08:00 UTC
  const dates = `${y}${m}${d}T010000Z/${y}${m}${d}T080000Z`;
  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', params.title);
  url.searchParams.set('dates', dates);
  url.searchParams.set('details', params.details);
  url.searchParams.set('location', params.location);
  return url.toString();
}

export function downloadIcsFile(params: {
  title: string;
  isoDate: string;
  details: string;
  location: string;
}) {
  const { year, monthIndex, day } = parseISODateParts(params.isoDate);
  const y = String(year);
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CiciNaziWedding//ID',
    'BEGIN:VEVENT',
    `DTSTART:${y}${m}${d}T010000Z`,
    `DTEND:${y}${m}${d}T080000Z`,
    `SUMMARY:${params.title}`,
    `DESCRIPTION:${params.details.replace(/\n/g, '\\n')}`,
    `LOCATION:${params.location}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `undangan-cici-nazi-${y}${m}${d}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

/**
 * Compresses an uploaded image file (QRIS barcode or couple photo) to fit
 * comfortably within Firestore's document size limit (~40KB-90KB JPEG).
 */
export function compressImageFileToDataUrl(
  file: File,
  maxDimension = 420,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (dataUrl.length > 145000) {
          resolve(canvas.toDataURL('image/jpeg', 0.65));
        } else {
          resolve(dataUrl);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
