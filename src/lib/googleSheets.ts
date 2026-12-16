import { GuestRsvp } from '../types/invitation';

export interface SpreadsheetInfo {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title: string;
  firstSheetName: string;
}

export class WorkspaceAuthExpiredError extends Error {
  constructor(message = 'Sesi Google Anda berakhir. Silakan masuk kembali dengan Google.') {
    super(message);
    this.name = 'WorkspaceAuthExpiredError';
  }
}

const ATTENDANCE_LABELS: Record<GuestRsvp['attendance'], string> = {
  hadir: 'Hadir',
  tidak_hadir: 'Tidak Hadir',
  ragu: 'Masih Ragu',
};

function formatTimestampID(date: Date | null): string {
  if (!date) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

async function fetchGoogleApi(
  url: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<Response> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new WorkspaceAuthExpiredError();
  }

  return res;
}

/**
 * Fetches spreadsheet metadata to resolve the actual first sheet tab title
 * (never hardcoding "Sheet1").
 */
export async function getSpreadsheetMetadata(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetInfo> {
  const res = await fetchGoogleApi(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    accessToken
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gagal membaca metadata Google Sheet (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const firstSheetName = data.sheets?.[0]?.properties?.title || 'RSVP Tamu';

  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    title: data.properties?.title || 'Daftar Tamu RSVP',
    firstSheetName,
  };
}

/**
 * Creates a brand-new formatted Google Sheet directly inside the host's Google Drive
 * with header styling and frozen top row.
 */
export async function createWeddingSpreadsheet(
  title: string,
  accessToken: string
): Promise<SpreadsheetInfo> {
  const sheetTabTitle = 'RSVP Tamu';
  const createRes = await fetchGoogleApi(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        properties: {
          title,
          locale: 'id_ID',
        },
        sheets: [
          {
            properties: {
              title: sheetTabTitle,
              gridProperties: {
                frozenRowCount: 1,
              },
            },
          },
        ],
      }),
    }
  );

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Gagal membuat Google Sheet (${createRes.status}): ${errText}`);
  }

  const created = await createRes.json();
  const spreadsheetId: string = created.spreadsheetId;
  const spreadsheetUrl: string =
    created.spreadsheetUrl ||
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
  const firstSheetId: number = created.sheets?.[0]?.properties?.sheetId ?? 0;

  // Write header row
  const headerRange = encodeURIComponent(`'${sheetTabTitle}'!A1:F1`);
  await fetchGoogleApi(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${headerRange}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        values: [
          [
            'ID RSVP',
            'Waktu Konfirmasi',
            'Nama Tamu',
            'Status Kehadiran',
            'Jumlah Tamu',
            'Ucapan & Doa',
          ],
        ],
      }),
    }
  );

  // Format header row with maroon fill & crisp white bold text
  await fetchGoogleApi(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId: firstSheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: 6,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.61, green: 0.11, blue: 0.11 },
                  textFormat: {
                    foregroundColor: { red: 1, green: 1, blue: 1 },
                    bold: true,
                  },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
        ],
      }),
    }
  );

  return {
    spreadsheetId,
    spreadsheetUrl,
    title: created.properties?.title || title,
    firstSheetName: sheetTabTitle,
  };
}

/**
 * Syncs all current guest RSVPs cleanly into the target Google Sheet
 * (replaces rows cleanly without duplicate entries while preserving headers).
 */
export async function syncRsvpsToSpreadsheet(
  spreadsheetId: string,
  rsvps: GuestRsvp[],
  accessToken: string
): Promise<{ syncedCount: number; sheetTitle: string; spreadsheetUrl: string }> {
  const meta = await getSpreadsheetMetadata(spreadsheetId, accessToken);
  const tabName = meta.firstSheetName.replace(/'/g, "''");

  // Clear existing data range first so re-syncing stays idempotent without duplicates
  const clearRange = encodeURIComponent(`'${tabName}'!A1:F5000`);
  const clearRes = await fetchGoogleApi(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${clearRange}:clear`,
    accessToken,
    { method: 'POST', body: JSON.stringify({}) }
  );

  if (!clearRes.ok) {
    const errText = await clearRes.text();
    throw new Error(`Gagal memperbarui Google Sheet (${clearRes.status}): ${errText}`);
  }

  const rows: (string | number)[][] = [
    [
      'ID RSVP',
      'Waktu Konfirmasi',
      'Nama Tamu',
      'Status Kehadiran',
      'Jumlah Tamu',
      'Ucapan & Doa',
    ],
    ...rsvps.map((r) => [
      r.id,
      formatTimestampID(r.createdAt),
      r.guestName,
      ATTENDANCE_LABELS[r.attendance] || r.attendance,
      r.guestCount,
      r.message,
    ]),
  ];

  const writeRange = encodeURIComponent(`'${tabName}'!A1:F${rows.length}`);
  const writeRes = await fetchGoogleApi(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${writeRange}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({ values: rows }),
    }
  );

  if (!writeRes.ok) {
    const errText = await writeRes.text();
    throw new Error(`Gagal menulis data tamu ke Google Sheet (${writeRes.status}): ${errText}`);
  }

  return {
    syncedCount: rsvps.length,
    sheetTitle: meta.title,
    spreadsheetUrl: meta.spreadsheetUrl,
  };
}

/**
 * Lists recent Google Sheets files created/managed by this app in the host's Google Drive.
 */
export async function listAppSpreadsheets(
  accessToken: string
): Promise<{ id: string; name: string; webViewLink?: string; modifiedTime?: string }[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const res = await fetchGoogleApi(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,webViewLink,modifiedTime)&orderBy=modifiedTime desc&pageSize=10`,
    accessToken
  );

  if (!res.ok) {
    return [];
  }

  const data = await res.json();
  return data.files || [];
}
