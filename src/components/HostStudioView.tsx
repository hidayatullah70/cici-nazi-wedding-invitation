import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Heart,
  Image as ImageIcon,
  Link2,
  Lock,
  LogOut,
  Music,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AttendanceStatus,
  DEFAULT_INVITATION_CONFIG,
  GuestRsvp,
  InvitationConfig,
} from '../types/invitation';
import { compressImageFileToDataUrl, formatFullIndonesianDate } from '../lib/dateUtils';
import {
  createWeddingSpreadsheet,
  listAppSpreadsheets,
  syncRsvpsToSpreadsheet,
  WorkspaceAuthExpiredError,
} from '../lib/googleSheets';
import { WeddingInvitationView } from './WeddingInvitationView';

interface HostStudioViewProps {
  config: InvitationConfig;
  rsvps: GuestRsvp[];
  user: User | null;
  accessToken: string | null;
  isCheckingAuth: boolean;
  isLoggingIn: boolean;
  authNotice: string | null;
  musicLabel: string;
  isPlaying: boolean;
  onGoogleSignIn: () => Promise<void>;
  onLogout: () => Promise<void>;
  onTokenExpired: () => void;
  onSaveConfig: (next: InvitationConfig) => Promise<void>;
  onLocalDraftChange: (next: InvitationConfig) => void;
  onMarkRsvpsSynced: (ids: string[]) => Promise<void>;
  onDeleteRsvp: (id: string) => Promise<void>;
  onUploadMusic: (file: File) => void;
  onResetMusic: () => void;
  onToggleMusic: () => void;
  onBackToInvitation: () => void;
  onLockHostStudio: () => void;
}

type StudioTab = 'editor' | 'rsvp' | 'share';
type EditorSection = 'couple' | 'event' | 'story' | 'gift' | 'media';

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void>;
}

const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  hadir: 'Hadir',
  tidak_hadir: 'Tidak Hadir',
  ragu: 'Masih Ragu',
};

const STUDIO_TABS: { id: StudioTab; label: string }[] = [
  { id: 'rsvp', label: 'RSVP & Sheets' },
  { id: 'editor', label: 'Edit Template' },
  { id: 'share', label: 'Link Tamu' },
];

function formatNameForMessage(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/(^|[\s&/-])([a-z])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
  }
  return trimmed;
}

function GoogleGIcon() {
  return (
    <svg
      version="1.1"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      className="w-5 h-5 block shrink-0"
      aria-hidden="true"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export const HostStudioView: React.FC<HostStudioViewProps> = ({
  config,
  rsvps,
  user,
  accessToken,
  isCheckingAuth,
  isLoggingIn,
  authNotice,
  musicLabel,
  isPlaying,
  onGoogleSignIn,
  onLogout,
  onTokenExpired,
  onSaveConfig,
  onLocalDraftChange,
  onMarkRsvpsSynced,
  onDeleteRsvp,
  onUploadMusic,
  onResetMusic,
  onToggleMusic,
  onBackToInvitation,
  onLockHostStudio,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('rsvp');
  const [editorSection, setEditorSection] = useState<EditorSection>('couple');
  const [draft, setDraft] = useState<InvitationConfig>(config);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // RSVP filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | AttendanceStatus>('all');

  // Google Sheets state
  const [isSyncingSheet, setIsSyncingSheet] = useState(false);
  const [manualSheetId, setManualSheetId] = useState(config.googleSheetId || '');
  const [driveSheets, setDriveSheets] = useState<
    { id: string; name: string; webViewLink?: string }[]
  >([]);
  const [isLoadingDriveSheets, setIsLoadingDriveSheets] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [isRunningConfirm, setIsRunningConfirm] = useState(false);

  // Share guest links state
  const [guestNamesInput, setGuestNamesInput] = useState(
    'Bapak/Ibu/Saudara/i\nBapak & Ibu Santoso\nRina Kusuma\nRizky & Partner'
  );
  const [copiedGuestKey, setCopiedGuestKey] = useState<string | null>(null);

  const updateDraft = (patch: Partial<InvitationConfig>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    onLocalDraftChange(next);
  };

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => {
      setStatusBanner((curr) => (curr?.text === text ? null : curr));
    }, 5000);
  };

  const handleSaveCloudConfig = async () => {
    setIsSavingConfig(true);
    try {
      await onSaveConfig(draft);
      showStatus('success', 'Perubahan template berhasil disimpan ke cloud & langsung aktif untuk tamu!');
    } catch (err) {
      showStatus(
        'error',
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan template. Pastikan Anda login dengan akun tuan rumah.'
      );
    } finally {
      setIsSavingConfig(false);
    }
  };

  const handleImageUpload = async (
    file: File | undefined,
    field: 'qrisImageUrl' | 'groomPhotoUrl' | 'bridePhotoUrl'
  ) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 420, 0.82);
      updateDraft({ [field]: dataUrl } as Partial<InvitationConfig>);
      showStatus('success', 'Gambar berhasil diunggah ke pratinjau. Klik Simpan Perubahan untuk memublikasikan.');
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Gagal memproses gambar.');
    }
  };

  const handleRefreshDriveSheets = async () => {
    if (!accessToken) return;
    setIsLoadingDriveSheets(true);
    try {
      const files = await listAppSpreadsheets(accessToken);
      setDriveSheets(files);
    } catch (err) {
      if (err instanceof WorkspaceAuthExpiredError) {
        onTokenExpired();
        showStatus('error', err.message);
      } else {
        showStatus('error', 'Tidak dapat mengambil daftar spreadsheet dari Google Drive.');
      }
    } finally {
      setIsLoadingDriveSheets(false);
    }
  };

  // Explicit User Confirmation before creating a Google Sheet in Google Drive
  const requestCreateGoogleSheet = () => {
    if (!accessToken) {
      showStatus('error', 'Silakan masuk dengan Google terlebih dahulu.');
      return;
    }
    const defaultTitle = `Daftar Tamu RSVP — ${draft.coupleShortTitle} (${draft.weddingDateISO})`;
    setConfirmDialog({
      title: 'Buat Google Sheet Baru di Google Drive?',
      description: `Aplikasi akan membuat file Google Spreadsheet baru bernama "${defaultTitle}" di Google Drive Anda dan langsung mengisi ${rsvps.length} data tamu RSVP saat ini.`,
      confirmLabel: 'Buat & Sinkronkan',
      onConfirm: async () => {
        setIsSyncingSheet(true);
        try {
          const created = await createWeddingSpreadsheet(defaultTitle, accessToken);
          await syncRsvpsToSpreadsheet(created.spreadsheetId, rsvps, accessToken);
          const updatedConfig: InvitationConfig = {
            ...draft,
            googleSheetId: created.spreadsheetId,
            googleSheetUrl: created.spreadsheetUrl,
            googleSheetTitle: created.title,
          };
          setDraft(updatedConfig);
          setManualSheetId(created.spreadsheetId);
          onLocalDraftChange(updatedConfig);
          await onSaveConfig(updatedConfig);
          await onMarkRsvpsSynced(rsvps.map((r) => r.id));
          showStatus(
            'success',
            `Google Sheet "${created.title}" berhasil dibuat di Google Drive Anda dan ${rsvps.length} tamu telah tersinkron!`
          );
        } catch (err) {
          if (err instanceof WorkspaceAuthExpiredError) {
            onTokenExpired();
          }
          showStatus(
            'error',
            err instanceof Error ? err.message : 'Gagal membuat Google Sheet.'
          );
        } finally {
          setIsSyncingSheet(false);
        }
      },
    });
  };

  // Explicit User Confirmation before updating/syncing an existing Google Sheet
  const requestSyncToGoogleSheet = (targetId?: string, targetTitle?: string) => {
    if (!accessToken) {
      showStatus('error', 'Silakan masuk dengan Google terlebih dahulu.');
      return;
    }
    const sheetId = (targetId ?? manualSheetId ?? draft.googleSheetId).trim();
    if (!sheetId) {
      showStatus('error', 'Buat Google Sheet baru atau masukkan Spreadsheet ID terlebih dahulu.');
      return;
    }
    const label = targetTitle || draft.googleSheetTitle || sheetId;
    setConfirmDialog({
      title: 'Sinkronkan Data Tamu ke Google Sheets?',
      description: `Aplikasi akan memperbarui spreadsheet "${label}" di Google Drive Anda dengan total ${rsvps.length} data konfirmasi tamu RSVP & ucapan (tanpa duplikasi).`,
      confirmLabel: 'Ya, Sinkronkan Sekarang',
      onConfirm: async () => {
        setIsSyncingSheet(true);
        try {
          const res = await syncRsvpsToSpreadsheet(sheetId, rsvps, accessToken);
          const updatedConfig: InvitationConfig = {
            ...draft,
            googleSheetId: sheetId,
            googleSheetUrl: res.spreadsheetUrl,
            googleSheetTitle: res.sheetTitle,
          };
          setDraft(updatedConfig);
          onLocalDraftChange(updatedConfig);
          await onSaveConfig(updatedConfig);
          await onMarkRsvpsSynced(rsvps.map((r) => r.id));
          showStatus(
            'success',
            `Berhasil menyinkronkan ${res.syncedCount} data tamu ke "${res.sheetTitle}"!`
          );
        } catch (err) {
          if (err instanceof WorkspaceAuthExpiredError) {
            onTokenExpired();
          }
          showStatus(
            'error',
            err instanceof Error ? err.message : 'Gagal menyinkronkan ke Google Sheets.'
          );
        } finally {
          setIsSyncingSheet(false);
        }
      },
    });
  };

  const requestDeleteRsvp = (item: GuestRsvp) => {
    setConfirmDialog({
      title: 'Hapus Ucapan Tamu?',
      description: `Hapus data RSVP & ucapan dari "${item.guestName}" secara permanen dari daftar tamu?`,
      confirmLabel: 'Hapus Data',
      danger: true,
      onConfirm: async () => {
        try {
          await onDeleteRsvp(item.id);
          showStatus('success', `Data "${item.guestName}" telah dihapus.`);
        } catch (err) {
          showStatus(
            'error',
            err instanceof Error ? err.message : 'Gagal menghapus data tamu.'
          );
        }
      },
    });
  };

  const handleExportCsv = () => {
    const header = ['ID', 'Waktu', 'Nama Tamu', 'Kehadiran', 'Jumlah Tamu', 'Ucapan'];
    const escapeCsv = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = rsvps.map((r) => [
      r.id,
      r.createdAt ? r.createdAt.toISOString() : '',
      r.guestName,
      ATTENDANCE_LABELS[r.attendance],
      r.guestCount,
      r.message,
    ]);
    const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `rsvp-${draft.coupleShortTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  };

  const stats = useMemo(() => {
    const hadir = rsvps.filter((r) => r.attendance === 'hadir');
    const tidakHadir = rsvps.filter((r) => r.attendance === 'tidak_hadir');
    const ragu = rsvps.filter((r) => r.attendance === 'ragu');
    const totalPax = hadir.reduce((sum, r) => sum + (r.guestCount || 0), 0);
    const unsynced = rsvps.filter((r) => !r.syncedToSheet).length;
    return {
      total: rsvps.length,
      hadir: hadir.length,
      tidakHadir: tidakHadir.length,
      ragu: ragu.length,
      totalPax,
      unsynced,
    };
  }, [rsvps]);

  const filteredRsvps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rsvps.filter((item) => {
      if (attendanceFilter !== 'all' && item.attendance !== attendanceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.guestName.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [rsvps, searchQuery, attendanceFilter]);

  const guestList = useMemo(() => {
    return guestNamesInput
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  }, [guestNamesInput]);

  const baseShareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : '';

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedGuestKey(key);
    window.setTimeout(() => setCopiedGuestKey(null), 1800);
  };

  const needsGoogleAuth = !user || !accessToken;

  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#3A1212] font-studio">
      {/* Clean Responsive Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FFFDF7]/95 backdrop-blur-md border-b border-[#E6D5C5]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 md:gap-6">
          <button
            type="button"
            onClick={onBackToInvitation}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#3A1212] hover:text-[#9B1C1C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Host Studio</span>
          </button>

          {/* Desktop / Tablet Inline Tabs */}
          <nav
            aria-label="Navigasi Host Studio"
            className="hidden md:flex items-center gap-1.5"
          >
            {STUDIO_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#7F1D1D] text-white'
                    : 'text-[#6E4742] hover:bg-[#FAF3E8] hover:text-[#3A1212]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLockHostStudio}
              title="Kunci kembali akses PIN Tuan Rumah"
              className="min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-2 rounded-lg border border-[#D9C3B0] bg-[#FAF3E8] hover:bg-[#F2E5D5] text-xs font-semibold text-[#4A1414] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kunci</span>
            </button>
            <button
              type="button"
              onClick={onBackToInvitation}
              className="min-h-[38px] sm:min-h-[40px] px-3 sm:px-4 py-2 rounded-lg border border-[#D9C3B0] bg-white hover:bg-[#FAF3E8] text-xs font-semibold text-[#3A1212] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat Undangan
            </button>
          </div>
        </div>

        {/* Mobile Full-Width 3-Tab Switcher (All 3 Tabs Clearly Visible & Tappable) */}
        <nav
          aria-label="Navigasi Host Studio Mobile"
          className="md:hidden border-t border-[#EFE5D8] px-3 py-2 bg-[#FFFDF7]"
        >
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#FAF3E8] border border-[#E6D5C5]">
            {STUDIO_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-2 py-2 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors text-center leading-tight whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#7F1D1D] text-white shadow-xs'
                    : 'text-[#6E4742] hover:text-[#3A1212]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Global Status Toast Banner */}
        {statusBanner && (
          <div
            className={`mb-6 rounded-xl px-4 py-3 text-sm font-medium border flex items-center justify-between gap-3 ${
              statusBanner.type === 'success'
                ? 'bg-[#EAF7EE] border-[#B8E2C4] text-[#1F5A32]'
                : 'bg-[#FDECEC] border-[#F5C2C2] text-[#9B1C1C]'
            }`}
          >
            <span>{statusBanner.text}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-xs font-bold underline cursor-pointer shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 1: RSVP DASHBOARD & GOOGLE SHEETS / GOOGLE DRIVE SYNC          */}
        {/* ================================================================== */}
        {activeTab === 'rsvp' && (
          <div className="space-y-6">
            {/* Compact KPI Summary Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
              {[
                { label: 'Total Konfirmasi', value: stats.total, sub: `${stats.unsynced} belum tersinkron` },
                { label: 'Tamu Hadir', value: stats.hadir, sub: `Total ${stats.totalPax} orang (pax)` },
                { label: 'Tidak Hadir', value: stats.tidakHadir, sub: 'Mengirimkan doa restu' },
                { label: 'Masih Ragu', value: stats.ragu, sub: 'Menunggu konfirmasi akhir' },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-[#E6D5C5] bg-white p-4 sm:p-5"
                >
                  <p className="text-xs font-medium text-[#6E4742]">{card.label}</p>
                  <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#3A1212]">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-[#8D6E63]">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* Google Sheets & Google Drive Connection Card */}
            <section className="rounded-2xl border border-[#D9C3B0] bg-[#FAF3E8]/75 p-5 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[#3A1212] font-bold text-base">
                    <FileSpreadsheet className="w-5 h-5 text-[#1F7A4C]" />
                    <h2>Sinkronisasi Google Sheets di Google Drive Tuan Rumah</h2>
                  </div>
                  <p className="mt-1 text-sm text-[#6E4742] max-w-2xl leading-relaxed">
                    Hubungkan akun Google Anda untuk membuat otomatis atau memperbarui file{' '}
                    <strong>Google Sheets</strong> di <strong>Google Drive</strong> dengan
                    seluruh data reservasi kehadiran &amp; ucapan tamu.
                  </p>
                </div>

                {user && accessToken && (
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-bold text-[#3A1212]">
                        {user.displayName || user.email}
                      </p>
                      <p className="text-[11px] text-[#2E6B3E] font-medium">
                        Terhubung ke Google Drive &amp; Sheets
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="min-h-[40px] px-3 py-2 rounded-lg border border-[#D9C3B0] bg-white hover:bg-[#FDECEC] hover:text-[#9B1C1C] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Keluar
                    </button>
                  </div>
                )}
              </div>

              {isCheckingAuth ? (
                <div className="mt-5 h-12 rounded-xl bg-[#EFE5D8] animate-pulse" />
              ) : needsGoogleAuth ? (
                <div className="mt-5 rounded-xl bg-white border border-[#E6D5C5] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#3A1212]">
                      Masuk dengan akun Google Tuan Rumah
                    </p>
                    <p className="text-xs text-[#6E4742] mt-1">
                      Diperlukan untuk membuat file Google Sheets di Google Drive Anda,
                      menyinkronkan daftar RSVP, dan menyimpan perubahan template ke cloud.
                    </p>
                    {authNotice && (
                      <p className="mt-2 text-xs font-medium text-[#9B1C1C]">{authNotice}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    disabled={isLoggingIn}
                    className="gsi-material-button shrink-0"
                  >
                    <GoogleGIcon />
                    <span>{isLoggingIn ? 'Menghubungkan...' : 'Sign in with Google'}</span>
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {/* Linked Sheet Status or Create Action */}
                  <div className="rounded-xl bg-white border border-[#E6D5C5] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#6E4742]">
                        Google Sheet Tujuan
                      </p>
                      {draft.googleSheetId ? (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[#3A1212] truncate">
                            {draft.googleSheetTitle || draft.googleSheetId}
                          </span>
                          <span className="text-xs text-[#6E4742]" aria-hidden="true">
                            ·
                          </span>
                          <a
                            href={
                              draft.googleSheetUrl ||
                              `https://docs.google.com/spreadsheets/d/${draft.googleSheetId}/edit`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-[#1F7A4C] hover:underline inline-flex items-center gap-1"
                          >
                            Buka di Google Drive
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      ) : (
                        <p className="mt-1 text-sm text-[#6E4742]">
                          Belum ada Google Sheet terhubung. Klik tombol di kanan untuk membuat
                          otomatis di Google Drive Anda.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        disabled={isSyncingSheet}
                        onClick={requestCreateGoogleSheet}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1F7A4C] hover:bg-[#175F3B] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Buat Google Sheet Baru
                      </button>

                      {draft.googleSheetId && (
                        <button
                          type="button"
                          disabled={isSyncingSheet}
                          onClick={() => requestSyncToGoogleSheet()}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#7F1D1D] hover:bg-[#5E1414] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-4 h-4 ${isSyncingSheet ? 'animate-spin' : ''}`}
                          />
                          {isSyncingSheet
                            ? 'Menyinkronkan...'
                            : `Sinkronkan (${rsvps.length} Tamu)`}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Optional: Connect Existing Spreadsheet ID or Browse App-Created Drive Sheets */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-white border border-[#E6D5C5] p-4">
                      <label
                        htmlFor="manual-sheet-id"
                        className="block text-xs font-semibold text-[#4A1414] mb-1.5"
                      >
                        Atau Hubungkan ID Google Sheet yang Sudah Ada
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="manual-sheet-id"
                          type="text"
                          value={manualSheetId}
                          onChange={(e) => setManualSheetId(e.target.value)}
                          placeholder="Tempel Spreadsheet ID dari URL..."
                          className="flex-1 min-w-0 min-h-[40px] px-3 rounded-lg border border-[#D9C3B0] text-xs text-[#3A1212] focus:outline-none focus:border-[#9B1C1C]"
                        />
                        <button
                          type="button"
                          disabled={!manualSheetId.trim() || isSyncingSheet}
                          onClick={() => requestSyncToGoogleSheet(manualSheetId.trim())}
                          className="min-h-[40px] px-3.5 rounded-lg border border-[#7F1D1D] text-[#7F1D1D] hover:bg-[#7F1D1D] hover:text-white disabled:opacity-50 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Hubungkan &amp; Sync
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white border border-[#E6D5C5] p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-[#4A1414]">
                          Spreadsheet Aplikasi di Google Drive Anda
                        </span>
                        <button
                          type="button"
                          onClick={handleRefreshDriveSheets}
                          disabled={isLoadingDriveSheets}
                          className="text-xs font-semibold text-[#9B1C1C] hover:underline cursor-pointer"
                        >
                          {isLoadingDriveSheets ? 'Memuat...' : 'Muat Daftar'}
                        </button>
                      </div>
                      {driveSheets.length === 0 ? (
                        <p className="text-xs text-[#8D6E63]">
                          Klik &ldquo;Muat Daftar&rdquo; untuk melihat spreadsheet yang dibuat
                          melalui aplikasi ini.
                        </p>
                      ) : (
                        <ul className="space-y-1.5 max-h-24 overflow-y-auto">
                          {driveSheets.map((file) => (
                            <li
                              key={file.id}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="truncate text-[#3A1212] font-medium">
                                {file.name}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setManualSheetId(file.id);
                                  requestSyncToGoogleSheet(file.id, file.name);
                                }}
                                className="text-[#1F7A4C] font-semibold hover:underline shrink-0 cursor-pointer"
                              >
                                Pilih &amp; Sync
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Guest RSVP Table & Filter Controls */}
            <section className="rounded-2xl border border-[#E6D5C5] bg-white overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#EFE5D8] flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#8D6E63] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama tamu atau ucapan..."
                    className="w-full min-h-[40px] pl-10 pr-3 rounded-xl border border-[#D9C3B0] text-sm focus:outline-none focus:border-[#9B1C1C]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF3E8]">
                    {(
                      [
                        { id: 'all', label: 'Semua' },
                        { id: 'hadir', label: 'Hadir' },
                        { id: 'tidak_hadir', label: 'Tidak Hadir' },
                        { id: 'ragu', label: 'Ragu' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setAttendanceFilter(f.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          attendanceFilter === f.id
                            ? 'bg-white text-[#3A1212] shadow-xs'
                            : 'text-[#6E4742] hover:text-[#3A1212]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={rsvps.length === 0}
                    className="min-h-[38px] px-3.5 rounded-xl border border-[#D9C3B0] hover:bg-[#FAF3E8] disabled:opacity-50 text-xs font-semibold text-[#3A1212] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Ekspor CSV
                  </button>
                </div>
              </div>

              {filteredRsvps.length === 0 ? (
                <div className="py-12 px-6 text-center">
                  <p className="text-sm font-medium text-[#6E4742]">
                    {rsvps.length === 0
                      ? 'Belum ada tamu yang mengisi RSVP. Bagikan link undangan untuk mulai menerima konfirmasi.'
                      : 'Tidak ada data tamu yang cocok dengan pencarian Anda.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-[#EFE5D8] text-xs font-semibold text-[#6E4742] bg-[#FFFBF4]">
                        <th className="py-3 px-4">Nama Tamu</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Pax</th>
                        <th className="py-3 px-4">Ucapan &amp; Doa</th>
                        <th className="py-3 px-4">Google Sheet</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EAE0]">
                      {filteredRsvps.map((item) => (
                        <tr key={item.id} className="hover:bg-[#FFFBF4]/80">
                          <td className="py-3.5 px-4 font-semibold text-[#3A1212] whitespace-nowrap">
                            <div>{item.guestName}</div>
                            {item.createdAt && (
                              <div className="text-[11px] font-normal text-[#8D6E63]">
                                {new Intl.DateTimeFormat('id-ID', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                }).format(item.createdAt)}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold">
                            <span
                              className={
                                item.attendance === 'hadir'
                                  ? 'text-[#2E6B3E]'
                                  : item.attendance === 'tidak_hadir'
                                    ? 'text-[#9B1C1C]'
                                    : 'text-[#8C6239]'
                              }
                            >
                              {ATTENDANCE_LABELS[item.attendance]}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-[#3A1212]">
                            {item.guestCount}
                          </td>
                          <td className="py-3.5 px-4 text-[#4A1414] max-w-md">
                            <p className="line-clamp-2 text-xs leading-relaxed">
                              {item.message}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                            {item.syncedToSheet ? (
                              <span className="text-[#1F7A4C] font-semibold">Tersinkron</span>
                            ) : (
                              <span className="text-[#8D6E63]">Menunggu Sync</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {user && (
                              <button
                                type="button"
                                onClick={() => requestDeleteRsvp(item)}
                                aria-label={`Hapus ucapan ${item.guestName}`}
                                className="p-2 rounded-lg text-[#8D6E63] hover:text-[#9B1C1C] hover:bg-[#FDECEC] transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 2: FULL TEMPLATE EDITOR + LIVE SIDE-BY-SIDE PREVIEW            */}
        {/* ================================================================== */}
        {activeTab === 'editor' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Structured Template Editor */}
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-2xl border border-[#E6D5C5] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EFE5D8]">
                  <div>
                    <h2 className="font-bold text-base text-[#3A1212]">
                      Editor Template Undangan
                    </h2>
                    <p className="text-xs text-[#6E4742] mt-0.5">
                      Ubah seluruh teks, tanggal, foto mempelai, musik latar, rekening, dan
                      QRIS dengan pratinjau langsung.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDraft(DEFAULT_INVITATION_CONFIG);
                        onLocalDraftChange(DEFAULT_INVITATION_CONFIG);
                        showStatus('success', 'Draft dikembalikan ke template default Cici & Nazi.');
                      }}
                      className="min-h-[40px] px-3 rounded-xl border border-[#D9C3B0] hover:bg-[#FAF3E8] text-xs font-semibold text-[#6E4742] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                    {user ? (
                      <button
                        type="button"
                        disabled={isSavingConfig}
                        onClick={handleSaveCloudConfig}
                        className="min-h-[40px] px-4 rounded-xl bg-[#7F1D1D] hover:bg-[#5E1414] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {isSavingConfig ? 'Menyimpan...' : 'Simpan ke Cloud'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onGoogleSignIn}
                        className="min-h-[40px] px-4 rounded-xl bg-[#7F1D1D] hover:bg-[#5E1414] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Login Google untuk Simpan
                      </button>
                    )}
                  </div>
                </div>

                {/* Section sub-tabs */}
                <div className="mt-4 flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#FAF3E8]">
                  {(
                    [
                      { id: 'couple', label: 'Mempelai & Quote' },
                      { id: 'event', label: 'Jadwal & Lokasi' },
                      { id: 'story', label: 'Love Story' },
                      { id: 'gift', label: 'Rekening & QRIS' },
                      { id: 'media', label: 'Foto & Musik MP4' },
                    ] as { id: EditorSection; label: string }[]
                  ).map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setEditorSection(sec.id)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        editorSection === sec.id
                          ? 'bg-white text-[#3A1212] shadow-xs'
                          : 'text-[#6E4742] hover:text-[#3A1212]'
                      }`}
                    >
                      {sec.label}
                    </button>
                  ))}
                </div>

                {/* Editor Form Fields */}
                <div className="mt-5 space-y-4">
                  {editorSection === 'couple' && (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                            Judul Pasangan (Cover &amp; Header)
                          </label>
                          <input
                            type="text"
                            maxLength={80}
                            value={draft.coupleShortTitle}
                            onChange={(e) =>
                              updateDraft({ coupleShortTitle: e.target.value })
                            }
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                            Judul Utama Cover
                          </label>
                          <input
                            type="text"
                            maxLength={100}
                            value={draft.coverHeadline}
                            onChange={(e) =>
                              updateDraft({ coverHeadline: e.target.value })
                            }
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#F3EAE0]">
                        <div className="space-y-3">
                          <h3 className="text-xs font-bold text-[#9B1C1C] uppercase tracking-wide">
                            Mempelai Wanita
                          </h3>
                          <input
                            type="text"
                            maxLength={100}
                            value={draft.brideFullName}
                            onChange={(e) =>
                              updateDraft({ brideFullName: e.target.value })
                            }
                            placeholder="Nama lengkap mempelai wanita"
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                          <input
                            type="text"
                            maxLength={80}
                            value={draft.brideOrderLabel}
                            onChange={(e) =>
                              updateDraft({ brideOrderLabel: e.target.value })
                            }
                            placeholder="Puteri Dari"
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                          <input
                            type="text"
                            maxLength={140}
                            value={draft.brideParents}
                            onChange={(e) =>
                              updateDraft({ brideParents: e.target.value })
                            }
                            placeholder="Nama kedua orang tua"
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                        </div>

                        <div className="space-y-3">
                          <h3 className="text-xs font-bold text-[#9B1C1C] uppercase tracking-wide">
                            Mempelai Pria
                          </h3>
                          <input
                            type="text"
                            maxLength={100}
                            value={draft.groomFullName}
                            onChange={(e) =>
                              updateDraft({ groomFullName: e.target.value })
                            }
                            placeholder="Nama lengkap mempelai pria"
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                          <input
                            type="text"
                            maxLength={80}
                            value={draft.groomOrderLabel}
                            onChange={(e) =>
                              updateDraft({ groomOrderLabel: e.target.value })
                            }
                            placeholder="Putera Dari"
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                          <input
                            type="text"
                            maxLength={140}
                            value={draft.groomParents}
                            onChange={(e) =>
                              updateDraft({ groomParents: e.target.value })
                            }
                            placeholder="Nama kedua orang tua"
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#F3EAE0] space-y-3">
                        <label className="block text-xs font-semibold text-[#4A1414]">
                          Kutipan Ayat / Pembuka
                        </label>
                        <textarea
                          rows={3}
                          maxLength={600}
                          value={draft.quoteText}
                          onChange={(e) => updateDraft({ quoteText: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-[#D9C3B0] text-sm"
                        />
                        <input
                          type="text"
                          maxLength={80}
                          value={draft.quoteSource}
                          onChange={(e) => updateDraft({ quoteSource: e.target.value })}
                          placeholder="Sumber kutipan (mis. QS. Ar-Rum : 21)"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                        />
                      </div>
                    </>
                  )}

                  {editorSection === 'event' && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                          Tanggal Akad &amp; Resepsi (Otomatis Memperbarui Kalender &amp; Hitung Mundur)
                        </label>
                        <input
                          type="date"
                          value={draft.weddingDateISO}
                          onChange={(e) =>
                            updateDraft({ weddingDateISO: e.target.value })
                          }
                          className="w-full sm:w-64 min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm tabular-nums"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                            Waktu Akad Nikah
                          </label>
                          <input
                            type="text"
                            maxLength={80}
                            value={draft.akadTime}
                            onChange={(e) => updateDraft({ akadTime: e.target.value })}
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                            Waktu Resepsi
                          </label>
                          <input
                            type="text"
                            maxLength={80}
                            value={draft.resepsiTime}
                            onChange={(e) => updateDraft({ resepsiTime: e.target.value })}
                            className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                          Nama Tempat / Kediaman
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={draft.venueTitle}
                          onChange={(e) => updateDraft({ venueTitle: e.target.value })}
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                          Alamat Lengkap
                        </label>
                        <textarea
                          rows={2}
                          maxLength={240}
                          value={draft.venueAddress}
                          onChange={(e) => updateDraft({ venueAddress: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-[#D9C3B0] text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                          Tautan Google Maps
                        </label>
                        <input
                          type="url"
                          maxLength={500}
                          value={draft.mapsUrl}
                          onChange={(e) => updateDraft({ mapsUrl: e.target.value })}
                          placeholder="https://maps.google.com/..."
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                        />
                      </div>
                    </div>
                  )}

                  {editorSection === 'story' && (
                    <div className="space-y-4">
                      {draft.loveStory.map((chapter, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-[#E6D5C5] bg-[#FFFBF4] p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#9B1C1C]">
                              Babak {idx + 1}
                            </span>
                            {draft.loveStory.length > 1 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = draft.loveStory.filter((_, i) => i !== idx);
                                  updateDraft({ loveStory: next });
                                }}
                                className="text-xs text-[#9B1C1C] hover:underline cursor-pointer"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            maxLength={100}
                            value={chapter.title}
                            onChange={(e) => {
                              const next = draft.loveStory.map((c, i) =>
                                i === idx ? { ...c, title: e.target.value } : c
                              );
                              updateDraft({ loveStory: next });
                            }}
                            placeholder="Judul babak"
                            className="w-full min-h-[40px] px-3 rounded-lg bg-white border border-[#D9C3B0] text-sm font-semibold"
                          />
                          <textarea
                            rows={3}
                            maxLength={500}
                            value={chapter.body}
                            onChange={(e) => {
                              const next = draft.loveStory.map((c, i) =>
                                i === idx ? { ...c, body: e.target.value } : c
                              );
                              updateDraft({ loveStory: next });
                            }}
                            placeholder="Cerita singkat..."
                            className="w-full px-3 py-2 rounded-lg bg-white border border-[#D9C3B0] text-sm"
                          />
                        </div>
                      ))}

                      {draft.loveStory.length < 5 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              loveStory: [
                                ...draft.loveStory,
                                {
                                  title: 'Momen Baru',
                                  body: 'Tuliskan cerita indah kalian di sini.',
                                },
                              ],
                            })
                          }
                          className="min-h-[42px] px-4 rounded-xl border border-dashed border-[#B59279] text-xs font-semibold text-[#4A1414] hover:bg-[#FAF3E8] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          Tambah Babak Cerita
                        </button>
                      )}
                    </div>
                  )}

                  {editorSection === 'gift' && (
                    <div className="space-y-5">
                      <div>
                        <label className="block text-xs font-semibold text-[#4A1414] mb-1">
                          Teks Pengantar Wedding Gift
                        </label>
                        <textarea
                          rows={2}
                          maxLength={300}
                          value={draft.giftIntro}
                          onChange={(e) => updateDraft({ giftIntro: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-[#D9C3B0] text-sm"
                        />
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold text-[#9B1C1C] uppercase tracking-wide">
                            Daftar Nomor Rekening / E-Wallet
                          </h3>
                          {draft.giftAccounts.length < 6 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft({
                                  giftAccounts: [
                                    ...draft.giftAccounts,
                                    {
                                      id: `acc-${Date.now()}`,
                                      bankName: 'Bank Mandiri',
                                      accountNumber: '1230009988776',
                                      accountHolder: draft.coupleShortTitle,
                                    },
                                  ],
                                })
                              }
                              className="text-xs font-semibold text-[#7F1D1D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Tambah Rekening
                            </button>
                          )}
                        </div>

                        {draft.giftAccounts.map((acc, idx) => (
                          <div
                            key={acc.id}
                            className="rounded-xl border border-[#E6D5C5] bg-[#FFFBF4] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 relative"
                          >
                            <input
                              type="text"
                              maxLength={60}
                              value={acc.bankName}
                              onChange={(e) => {
                                const next = draft.giftAccounts.map((item, i) =>
                                  i === idx ? { ...item, bankName: e.target.value } : item
                                );
                                updateDraft({ giftAccounts: next });
                              }}
                              placeholder="Nama Bank / E-Wallet"
                              className="min-h-[40px] px-3 rounded-lg bg-white border border-[#D9C3B0] text-sm"
                            />
                            <input
                              type="text"
                              maxLength={60}
                              value={acc.accountNumber}
                              onChange={(e) => {
                                const next = draft.giftAccounts.map((item, i) =>
                                  i === idx
                                    ? { ...item, accountNumber: e.target.value }
                                    : item
                                );
                                updateDraft({ giftAccounts: next });
                              }}
                              placeholder="Nomor Rekening"
                              className="min-h-[40px] px-3 rounded-lg bg-white border border-[#D9C3B0] text-sm tabular-nums"
                            />
                            <div className="flex gap-2">
                              <input
                                type="text"
                                maxLength={100}
                                value={acc.accountHolder}
                                onChange={(e) => {
                                  const next = draft.giftAccounts.map((item, i) =>
                                    i === idx
                                      ? { ...item, accountHolder: e.target.value }
                                      : item
                                  );
                                  updateDraft({ giftAccounts: next });
                                }}
                                placeholder="Atas Nama"
                                className="flex-1 min-h-[40px] px-3 rounded-lg bg-white border border-[#D9C3B0] text-sm"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft({
                                    giftAccounts: draft.giftAccounts.filter(
                                      (_, i) => i !== idx
                                    ),
                                  })
                                }
                                aria-label="Hapus rekening"
                                className="p-2 rounded-lg text-[#9B1C1C] hover:bg-[#FDECEC] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* QRIS Barcode Upload & Payload */}
                      <div className="pt-4 border-t border-[#F3EAE0] space-y-3">
                        <h3 className="text-xs font-bold text-[#9B1C1C] uppercase tracking-wide">
                          Barcode / QRIS Hadiah
                        </h3>
                        <input
                          type="text"
                          maxLength={120}
                          value={draft.qrisLabel}
                          onChange={(e) => updateDraft({ qrisLabel: e.target.value })}
                          placeholder="Label QRIS (mis. QRIS BCA Cici & Nazi)"
                          className="w-full min-h-[40px] px-3 rounded-xl border border-[#D9C3B0] text-sm"
                        />
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FAF3E8] border border-[#B59279] hover:bg-[#F2E5D5] text-xs font-semibold text-[#3A1212] inline-flex items-center gap-2 cursor-pointer">
                            <Upload className="w-4 h-4" />
                            <span>Unggah Gambar Barcode QRIS Asli</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleImageUpload(e.target.files?.[0], 'qrisImageUrl')
                              }
                            />
                          </label>
                          {draft.qrisImageUrl && (
                            <button
                              type="button"
                              onClick={() => updateDraft({ qrisImageUrl: '' })}
                              className="text-xs font-semibold text-[#9B1C1C] hover:underline cursor-pointer"
                            >
                              Gunakan QR Generator Default
                            </button>
                          )}
                        </div>
                        {!draft.qrisImageUrl && (
                          <div>
                            <label className="block text-xs text-[#6E4742] mb-1">
                              Atau ubah teks/payload QR otomatis:
                            </label>
                            <input
                              type="text"
                              maxLength={400}
                              value={draft.qrisPayload}
                              onChange={(e) =>
                                updateDraft({ qrisPayload: e.target.value })
                              }
                              className="w-full min-h-[40px] px-3 rounded-xl border border-[#D9C3B0] text-xs font-mono"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {editorSection === 'media' && (
                    <div className="space-y-5">
                      {/* Background Music MP4 */}
                      <div className="rounded-xl border border-[#E6D5C5] bg-[#FFFBF4] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm font-bold text-[#3A1212]">
                            <Music className="w-4 h-4 text-[#9B1C1C]" />
                            <span>Musik Latar Undangan (MP4 / MP3)</span>
                          </div>
                          <button
                            type="button"
                            onClick={onToggleMusic}
                            className="px-3 py-1.5 rounded-lg bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer"
                          >
                            {isPlaying ? 'Jeda Musik' : 'Uji Putar'}
                          </button>
                        </div>
                        <p className="text-xs text-[#6E4742]">
                          Aktif saat ini: <strong className="text-[#3A1212]">{musicLabel}</strong>
                        </p>
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-[#B59279] hover:bg-[#FAF3E8] text-xs font-semibold text-[#3A1212] inline-flex items-center gap-2 cursor-pointer">
                            <Upload className="w-4 h-4" />
                            <span>Ganti File MP4 / MP3</span>
                            <input
                              type="file"
                              accept="audio/*,video/mp4"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  onUploadMusic(file);
                                  showStatus('success', `Musik "${file.name}" siap diputar!`);
                                }
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={onResetMusic}
                            className="text-xs font-semibold text-[#6E4742] hover:text-[#9B1C1C] cursor-pointer"
                          >
                            Kembali ke Lagu Terlampir
                          </button>
                        </div>
                      </div>

                      {/* Optional Custom Couple Photos */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-xl border border-[#E6D5C5] bg-[#FFFBF4] p-4 space-y-2.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#3A1212]">
                            <ImageIcon className="w-4 h-4 text-[#9B1C1C]" />
                            <span>Foto Mempelai Pria (Bingkai Prangko)</span>
                          </div>
                          <label className="min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#B59279] text-xs font-semibold text-[#3A1212] inline-flex items-center gap-2 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Unggah Foto Pria</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleImageUpload(e.target.files?.[0], 'groomPhotoUrl')
                              }
                            />
                          </label>
                          {draft.groomPhotoUrl && (
                            <button
                              type="button"
                              onClick={() => updateDraft({ groomPhotoUrl: '' })}
                              className="block text-xs text-[#9B1C1C] hover:underline cursor-pointer"
                            >
                              Kembali ke Ilustrasi Doodle
                            </button>
                          )}
                        </div>

                        <div className="rounded-xl border border-[#E6D5C5] bg-[#FFFBF4] p-4 space-y-2.5">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#3A1212]">
                            <ImageIcon className="w-4 h-4 text-[#9B1C1C]" />
                            <span>Foto Mempelai Wanita (Bingkai Prangko)</span>
                          </div>
                          <label className="min-h-[40px] px-3 py-2 rounded-xl bg-white border border-[#B59279] text-xs font-semibold text-[#3A1212] inline-flex items-center gap-2 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Unggah Foto Wanita</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handleImageUpload(e.target.files?.[0], 'bridePhotoUrl')
                              }
                            />
                          </label>
                          {draft.bridePhotoUrl && (
                            <button
                              type="button"
                              onClick={() => updateDraft({ bridePhotoUrl: '' })}
                              className="block text-xs text-[#9B1C1C] hover:underline cursor-pointer"
                            >
                              Kembali ke Ilustrasi Doodle
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Live Interactive Invitation Preview */}
            <div className="lg:col-span-5">
              <div className="sticky top-20 rounded-3xl border-[2px] border-[#D9C3B0] bg-[#FFFDF7] shadow-[0_12px_36px_rgba(58,18,18,0.08)] overflow-hidden">
                <div className="px-4 py-2.5 bg-[#FAF3E8] border-b border-[#E6D5C5] flex items-center justify-between text-xs font-semibold text-[#6E4742]">
                  <span>Pratinjau Langsung Undangan</span>
                  <span className="text-[#9B1C1C]">{draft.coupleShortTitle}</span>
                </div>
                <div className="max-h-[76vh] overflow-y-auto">
                  <WeddingInvitationView
                    config={draft}
                    rsvps={rsvps}
                    guestToName="Tamu Undangan"
                    isOpened
                    isPlaying={isPlaying}
                    onOpenInvitation={() => {}}
                    onToggleMusic={onToggleMusic}
                    onRestartMusic={() => {}}
                    onSkipMusic={() => {}}
                    onSubmitRsvp={async () => {}}
                    onOpenHostStudio={() => {}}
                    isPreviewMode
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 3: PERSONALIZED WHATSAPP GUEST LINK GENERATOR                  */}
        {/* ================================================================== */}
        {activeTab === 'share' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 rounded-2xl border border-[#E6D5C5] bg-white p-5 space-y-3">
              <div className="flex items-center gap-2 font-bold text-base text-[#3A1212]">
                <Link2 className="w-5 h-5 text-[#9B1C1C]" />
                <h2>Buat Link Tamu Personal</h2>
              </div>
              <p className="text-xs text-[#6E4742] leading-relaxed">
                Ketik daftar nama tamu (satu nama per baris). Setiap tamu akan mendapatkan
                link undangan dengan sapaan nama otomatis di layar pembuka.
              </p>
              <textarea
                rows={8}
                value={guestNamesInput}
                onChange={(e) => setGuestNamesInput(e.target.value)}
                placeholder={'Bapak & Ibu Ahmad\nNadia & Partner\nTeman-teman Kantor'}
                className="w-full p-3.5 rounded-xl border border-[#D9C3B0] text-sm focus:outline-none focus:border-[#9B1C1C]"
              />
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#E6D5C5] bg-white p-5">
              <h3 className="font-bold text-sm text-[#3A1212] mb-3">
                Daftar Link Siap Kirim ({guestList.length} Tamu)
              </h3>
              {guestList.length === 0 ? (
                <p className="text-sm text-[#6E4742] py-8 text-center">
                  Masukkan minimal satu nama tamu di sebelah kiri.
                </p>
              ) : (
                <div className="space-y-3">
                  {guestList.map((name, idx) => {
                    const personalUrl = `${baseShareUrl}?to=${encodeURIComponent(name)}`;
                    const formattedDate = formatFullIndonesianDate(draft.weddingDateISO);
                    const brideDisplay = formatNameForMessage(draft.brideFullName);
                    const groomDisplay = formatNameForMessage(draft.groomFullName);
                    const coupleDisplay = formatNameForMessage(draft.coupleShortTitle);
                    const brideParentsLine = `${draft.brideOrderLabel.replace(/\bDari\b/g, 'dari')} ${draft.brideParents.replace(/\bBapak\b/g, 'Bpk.')}`;
                    const groomParentsLine = `${draft.groomOrderLabel.replace(/\bDari\b/g, 'dari')} ${draft.groomParents.replace(/\bBapak\b/g, 'Bpk.')}`;
                    const akadTimeDisplay =
                      draft.akadTime === DEFAULT_INVITATION_CONFIG.akadTime
                        ? '08.00 – 10.30 WIB'
                        : draft.akadTime.replace(/^Pukul\s+/i, '').replace(/\s*-\s*/g, ' – ');
                    const resepsiTimeDisplay =
                      draft.resepsiTime === DEFAULT_INVITATION_CONFIG.resepsiTime
                        ? '11.00 – 15.00 WIB'
                        : draft.resepsiTime.replace(/^Pukul\s+/i, '').replace(/\s*-\s*/g, ' – ');
                    const venueLine =
                      draft.venueTitle === DEFAULT_INVITATION_CONFIG.venueTitle &&
                      draft.venueAddress === DEFAULT_INVITATION_CONFIG.venueAddress
                        ? 'Kediaman Mempelai Wanita - Poris Plawad Tangerang'
                        : `${draft.venueTitle.replace(/^Di\s+/i, '')} - ${draft.venueAddress}`;

                    const waText = [
                      'Kepada Yth.',
                      `*${name}*`,
                      '',
                      "Assalamu'alaikum Warahmatullahi Wabarakatuh.",
                      'Dengan memohon rahmat dan ridho Allah SWT, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada acara pernikahan kami:',
                      '',
                      `*${brideDisplay}*`,
                      brideParentsLine,
                      '&',
                      `*${groomDisplay}*`,
                      groomParentsLine,
                      '',
                      `• *Akad Nikah*: ${formattedDate} (${akadTimeDisplay})`,
                      `  ${venueLine}`,
                      `• *Resepsi*: ${formattedDate} (${resepsiTimeDisplay})`,
                      `  ${venueLine}`,
                      '',
                      'Tanpa mengurangi rasa hormat, perkenankan kami mengundang Bapak/Ibu/Saudara melalui pesan ini.',
                      'Buka undangan digital khusus untuk Anda melalui tautan berikut:',
                      personalUrl,
                      '',
                      'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.',
                      '',
                      "Wassalamu'alaikum Warahmatullahi Wabarakatuh.",
                      'Kami yang berbahagia,',
                      `*${coupleDisplay}*`,
                    ].join('\n');
                    const waHref = `https://wa.me/?text=${encodeURIComponent(waText)}`;
                    const linkKey = `link-${idx}`;
                    const msgKey = `msg-${idx}`;

                    return (
                      <div
                        key={`${name}-${idx}`}
                        className="rounded-xl border border-[#EFE5D8] bg-[#FFFBF4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[#3A1212] truncate flex items-center gap-1.5">
                            <Heart className="w-3.5 h-3.5 text-[#9B1C1C] shrink-0" />
                            {name}
                          </p>
                          <p className="text-xs text-[#6E4742] truncate mt-0.5">
                            {personalUrl}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => copyText(linkKey, personalUrl)}
                            className="min-h-[38px] px-3 rounded-lg border border-[#D9C3B0] bg-white hover:bg-[#FAF3E8] text-xs font-semibold text-[#3A1212] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedGuestKey === linkKey ? (
                              <Check className="w-3.5 h-3.5 text-[#1F7A4C]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            Salin Link
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(msgKey, waText)}
                            className="min-h-[38px] px-3 rounded-lg border border-[#D9C3B0] bg-white hover:bg-[#FAF3E8] text-xs font-semibold text-[#3A1212] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {copiedGuestKey === msgKey ? (
                              <Check className="w-3.5 h-3.5 text-[#1F7A4C]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            Salin Teks
                          </button>
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[38px] px-3.5 rounded-lg bg-[#1F7A4C] hover:bg-[#175F3B] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-7xl mx-auto px-4 sm:px-6 pb-8 pt-4 text-center">
        <p className="text-xs text-[#8D6E63]">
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

      {/* ==================================================================== */}
      {/* EXPLICIT USER CONFIRMATION DIALOG (MANDATORY FOR WORKSPACE WRITES)   */}
      {/* ==================================================================== */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={confirmDialog.title}
        >
          <div className="bg-[#FFFDF7] border border-[#D9C3B0] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-base font-bold text-[#3A1212]">{confirmDialog.title}</h3>
            <p className="mt-2 text-sm text-[#6E4742] leading-relaxed">
              {confirmDialog.description}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isRunningConfirm}
                onClick={() => setConfirmDialog(null)}
                className="min-h-[42px] px-4 rounded-xl border border-[#D9C3B0] text-sm font-semibold text-[#4A1414] hover:bg-[#FAF3E8] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isRunningConfirm}
                onClick={async () => {
                  setIsRunningConfirm(true);
                  try {
                    await confirmDialog.onConfirm();
                  } finally {
                    setIsRunningConfirm(false);
                    setConfirmDialog(null);
                  }
                }}
                className={`min-h-[42px] px-5 rounded-xl text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                  confirmDialog.danger
                    ? 'bg-[#9B1C1C] hover:bg-[#7A1414]'
                    : 'bg-[#1F7A4C] hover:bg-[#175F3B]'
                }`}
              >
                {isRunningConfirm ? 'Memproses...' : confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
