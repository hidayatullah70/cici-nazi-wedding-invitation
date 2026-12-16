import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  AttendanceStatus,
  DEFAULT_INVITATION_CONFIG,
  GuestRsvp,
  InvitationConfig,
} from '../types/invitation';

const INVITATION_DOC_PATH = 'invitations/main';
const RSVPS_COLLECTION = 'rsvps';

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const cleaned = (val ?? fallback).trim();
  return cleaned.length > max ? cleaned.slice(0, max) : cleaned;
}

/**
 * Sanitizes and truncates InvitationConfig verbatim against firebase-blueprint.json
 * volumetric boundaries prior to writing to Firestore.
 */
export function sanitizeInvitationConfig(config: InvitationConfig): InvitationConfig {
  const isoValid = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(config.weddingDateISO)
    ? config.weddingDateISO
    : DEFAULT_INVITATION_CONFIG.weddingDateISO;

  return {
    coupleShortTitle:
      clampStr(config.coupleShortTitle, 80) || DEFAULT_INVITATION_CONFIG.coupleShortTitle,
    coverKicker: clampStr(config.coverKicker, 60) || DEFAULT_INVITATION_CONFIG.coverKicker,
    coverHeadline:
      clampStr(config.coverHeadline, 100) || DEFAULT_INVITATION_CONFIG.coverHeadline,
    weddingDateISO: isoValid,
    quoteText: clampStr(config.quoteText, 600) || DEFAULT_INVITATION_CONFIG.quoteText,
    quoteSource: clampStr(config.quoteSource, 80) || DEFAULT_INVITATION_CONFIG.quoteSource,
    groomFullName:
      clampStr(config.groomFullName, 100) || DEFAULT_INVITATION_CONFIG.groomFullName,
    groomOrderLabel:
      clampStr(config.groomOrderLabel, 80) || DEFAULT_INVITATION_CONFIG.groomOrderLabel,
    groomParents:
      clampStr(config.groomParents, 140) || DEFAULT_INVITATION_CONFIG.groomParents,
    brideFullName:
      clampStr(config.brideFullName, 100) || DEFAULT_INVITATION_CONFIG.brideFullName,
    brideOrderLabel:
      clampStr(config.brideOrderLabel, 80) || DEFAULT_INVITATION_CONFIG.brideOrderLabel,
    brideParents:
      clampStr(config.brideParents, 140) || DEFAULT_INVITATION_CONFIG.brideParents,
    akadTime: clampStr(config.akadTime, 80) || DEFAULT_INVITATION_CONFIG.akadTime,
    resepsiTime: clampStr(config.resepsiTime, 80) || DEFAULT_INVITATION_CONFIG.resepsiTime,
    venueTitle: clampStr(config.venueTitle, 120) || DEFAULT_INVITATION_CONFIG.venueTitle,
    venueAddress:
      clampStr(config.venueAddress, 240) || DEFAULT_INVITATION_CONFIG.venueAddress,
    mapsUrl: clampStr(config.mapsUrl, 500),
    loveStory: (config.loveStory || []).slice(0, 5).map((item) => ({
      title: clampStr(item.title, 100, 'Babak Kisah'),
      body: clampStr(item.body, 500, ''),
    })),
    giftIntro: clampStr(config.giftIntro, 300),
    giftAccounts: (config.giftAccounts || []).slice(0, 6).map((acc, idx) => ({
      id: clampStr(acc.id, 64) || `acc-${idx + 1}`,
      bankName: clampStr(acc.bankName, 60, 'Bank'),
      accountNumber: clampStr(acc.accountNumber, 60, '-'),
      accountHolder: clampStr(acc.accountHolder, 100, '-'),
    })),
    qrisLabel: clampStr(config.qrisLabel, 120),
    qrisPayload: clampStr(config.qrisPayload, 400),
    qrisImageUrl: (config.qrisImageUrl || '').slice(0, 150000),
    groomPhotoUrl: (config.groomPhotoUrl || '').slice(0, 150000),
    bridePhotoUrl: (config.bridePhotoUrl || '').slice(0, 150000),
    rsvpIntro: clampStr(config.rsvpIntro, 300),
    closingHeadline: clampStr(config.closingHeadline, 100),
    closingSubtext: clampStr(config.closingSubtext, 200),
    googleSheetId: clampStr(config.googleSheetId, 128),
    googleSheetUrl: clampStr(config.googleSheetUrl, 300),
    googleSheetTitle: clampStr(config.googleSheetTitle, 120),
  };
}

export function subscribeInvitationConfig(
  onData: (config: InvitationConfig) => void,
  onError?: (err: Error) => void
) {
  const ref = doc(db, 'invitations', 'main');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (snapshot.exists()) {
        const raw = snapshot.data();
        onData({
          ...DEFAULT_INVITATION_CONFIG,
          ...(raw as Partial<InvitationConfig>),
          loveStory: Array.isArray(raw.loveStory)
            ? raw.loveStory
            : DEFAULT_INVITATION_CONFIG.loveStory,
          giftAccounts: Array.isArray(raw.giftAccounts)
            ? raw.giftAccounts
            : DEFAULT_INVITATION_CONFIG.giftAccounts,
        });
      } else {
        onData(DEFAULT_INVITATION_CONFIG);
      }
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.GET, INVITATION_DOC_PATH);
      }
    }
  );
}

export async function saveInvitationConfig(config: InvitationConfig): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Silakan login dengan akun Google tuan rumah untuk menyimpan perubahan.');
  }
  const clean = sanitizeInvitationConfig(config);
  const ref = doc(db, 'invitations', 'main');
  try {
    await setDoc(ref, {
      ...clean,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, INVITATION_DOC_PATH);
  }
}

export function subscribeRsvps(
  onData: (items: GuestRsvp[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(
    collection(db, RSVPS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: GuestRsvp[] = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | null | undefined;
        return {
          id: d.id,
          guestName: String(data.guestName || ''),
          attendance: (data.attendance as AttendanceStatus) || 'hadir',
          guestCount: Number(data.guestCount ?? 1),
          message: String(data.message || ''),
          syncedToSheet: Boolean(data.syncedToSheet),
          createdAt: ts && typeof ts.toDate === 'function' ? ts.toDate() : null,
        };
      });
      onData(list);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, RSVPS_COLLECTION);
      }
    }
  );
}

export async function submitGuestRsvp(input: {
  guestName: string;
  attendance: AttendanceStatus;
  guestCount: number;
  message: string;
}): Promise<string> {
  const guestName = clampStr(input.guestName, 80);
  const message = clampStr(input.message, 500);
  const attendance: AttendanceStatus = ['hadir', 'tidak_hadir', 'ragu'].includes(
    input.attendance
  )
    ? input.attendance
    : 'hadir';
  const guestCount =
    attendance === 'tidak_hadir'
      ? 0
      : Math.min(10, Math.max(1, Math.round(Number(input.guestCount) || 1)));

  if (!guestName) {
    throw new Error('Mohon isi nama Anda terlebih dahulu.');
  }
  if (!message) {
    throw new Error('Mohon tuliskan ucapan & doa untuk mempelai.');
  }

  try {
    const docRef = await addDoc(collection(db, RSVPS_COLLECTION), {
      guestName,
      attendance,
      guestCount,
      message,
      syncedToSheet: false,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, RSVPS_COLLECTION);
  }
}

export async function markRsvpsSynced(rsvpIds: string[]): Promise<void> {
  if (!rsvpIds.length) return;
  try {
    // Batch up to 450 updates per commit
    for (let i = 0; i < rsvpIds.length; i += 450) {
      const slice = rsvpIds.slice(i, i + 450);
      const batch = writeBatch(db);
      slice.forEach((id) => {
        batch.update(doc(db, RSVPS_COLLECTION, id), { syncedToSheet: true });
      });
      await batch.commit();
    }
  } catch (error) {
    // Fallback single update error telemetry
    if (rsvpIds.length === 1) {
      try {
        await updateDoc(doc(db, RSVPS_COLLECTION, rsvpIds[0]), { syncedToSheet: true });
        return;
      } catch (innerErr) {
        handleFirestoreError(innerErr, OperationType.UPDATE, `${RSVPS_COLLECTION}/${rsvpIds[0]}`);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, RSVPS_COLLECTION);
  }
}

export async function deleteGuestRsvp(rsvpId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, RSVPS_COLLECTION, rsvpId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${RSVPS_COLLECTION}/${rsvpId}`);
  }
}
