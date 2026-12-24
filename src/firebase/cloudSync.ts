import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { DEFAULT_SETTINGS } from '../store/defaults';
import type {
  AppearanceMode,
  CountdownOption,
  FontFamilyOption,
  FontWeightOption,
  LineSpacingOption,
  OverlayWindowSize,
  Script,
  StudioSettings,
  TextAlignment,
  TextColorOption,
} from '../types/reed';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';

// Blueprint-synchronized constants
const MAX_TITLE_LEN = 160;
const MAX_BODY_LEN = 200_000;
const MAX_POSITIONING_LEN = 80;
const MAX_EMAIL_LEN = 254;
const MAX_DISPLAY_NAME_LEN = 120;
const MAX_PHOTO_URL_LEN = 512;
const SCRIPTS_QUERY_LIMIT = 100;

const FONT_WEIGHTS: FontWeightOption[] = [400, 500, 600];
const FONT_FAMILIES: FontFamilyOption[] = ['Plus Jakarta Sans', 'Inter', 'JetBrains Mono'];
const TEXT_ALIGNS: TextAlignment[] = ['left', 'center', 'right'];
const LINE_SPACINGS: LineSpacingOption[] = [1.3, 1.5, 1.8];
const TEXT_COLORS: TextColorOption[] = ['white', 'cream', 'amber'];
const COUNTDOWNS: CountdownOption[] = [0, 3, 5, 10];
const WINDOW_SIZES: OverlayWindowSize[] = [
  'Compact (Android)',
  'Standard (Android)',
  'Wide (Android)',
];
const APPEARANCES: AppearanceMode[] = ['light', 'dark'];

export function sanitizeTitle(raw: string): string {
  const trimmed = raw.trim();
  return (trimmed || 'Untitled script').slice(0, MAX_TITLE_LEN);
}

export function sanitizeBody(raw: string): string {
  return raw.slice(0, MAX_BODY_LEN);
}

export function sanitizeProgress(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(1, raw));
}

export function sanitizeSettings(raw: Partial<StudioSettings>): StudioSettings {
  const merged = { ...DEFAULT_SETTINGS, ...raw };
  return {
    wpm: Math.max(60, Math.min(300, Math.round(Number(merged.wpm) || DEFAULT_SETTINGS.wpm))),
    fontSize: Math.max(
      18,
      Math.min(52, Math.round(Number(merged.fontSize) || DEFAULT_SETTINGS.fontSize))
    ),
    fontWeight: FONT_WEIGHTS.includes(merged.fontWeight)
      ? merged.fontWeight
      : DEFAULT_SETTINGS.fontWeight,
    fontFamily: FONT_FAMILIES.includes(merged.fontFamily)
      ? merged.fontFamily
      : DEFAULT_SETTINGS.fontFamily,
    textAlign: TEXT_ALIGNS.includes(merged.textAlign)
      ? merged.textAlign
      : DEFAULT_SETTINGS.textAlign,
    lineSpacing: LINE_SPACINGS.includes(merged.lineSpacing)
      ? merged.lineSpacing
      : DEFAULT_SETTINGS.lineSpacing,
    textColor: TEXT_COLORS.includes(merged.textColor)
      ? merged.textColor
      : DEFAULT_SETTINGS.textColor,
    readingWidth: Math.max(
      60,
      Math.min(100, Math.round(Number(merged.readingWidth) || DEFAULT_SETTINGS.readingWidth))
    ),
    countdown: COUNTDOWNS.includes(merged.countdown)
      ? merged.countdown
      : DEFAULT_SETTINGS.countdown,
    rememberPosition: Boolean(merged.rememberPosition),
    mirrorText: Boolean(merged.mirrorText),
    bgTransparency: Math.max(
      20,
      Math.min(100, Math.round(Number(merged.bgTransparency) || DEFAULT_SETTINGS.bgTransparency))
    ),
    positioning: String(merged.positioning || DEFAULT_SETTINGS.positioning).slice(
      0,
      MAX_POSITIONING_LEN
    ),
    autoStartAfterCountdown: Boolean(merged.autoStartAfterCountdown),
    defaultWindowSize: WINDOW_SIZES.includes(merged.defaultWindowSize)
      ? merged.defaultWindowSize
      : DEFAULT_SETTINGS.defaultWindowSize,
    appearance: APPEARANCES.includes(merged.appearance)
      ? merged.appearance
      : DEFAULT_SETTINGS.appearance,
    hapticFeedback: Boolean(merged.hapticFeedback),
  };
}

function formatTimestampLabel(tsMs: number): string {
  const diffMs = Date.now() - tsMs;
  if (diffMs < 60_000) return 'Just now';
  const date = new Date(tsMs);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return 'Today';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function toSafeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `script-${Date.now()}`;
}

export async function syncUserProfile(user: User): Promise<void> {
  if (!user.email) return;
  const path = `users/${user.uid}/private/profile`;
  const ref = doc(db, path);
  try {
    const existing = await getDoc(ref);
    const payload: Record<string, unknown> = {
      email: user.email.slice(0, MAX_EMAIL_LEN),
      updatedAt: serverTimestamp(),
    };
    if (user.displayName) {
      payload.displayName = user.displayName.slice(0, MAX_DISPLAY_NAME_LEN);
    }
    if (user.photoURL && user.photoURL.startsWith('https://')) {
      payload.photoURL = user.photoURL.slice(0, MAX_PHOTO_URL_LEN);
    }

    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserScripts(uid: string): Promise<Script[]> {
  const path = `users/${uid}/scripts`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(SCRIPTS_QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    const items: Script[] = snap.docs.map((d) => {
      const data = d.data();
      const updatedTs = (data.updatedAt as Timestamp | undefined)?.toMillis?.() ?? Date.now();
      return {
        id: d.id,
        title: typeof data.title === 'string' ? data.title : 'Untitled script',
        body: typeof data.body === 'string' ? data.body : '',
        updatedAtTs: updatedTs,
        updatedAtLabel: formatTimestampLabel(updatedTs),
        isRecent: Boolean(data.isRecent),
        lastProgress: sanitizeProgress(Number(data.lastProgress ?? 0)),
      };
    });
    return items.sort((a, b) => b.updatedAtTs - a.updatedAtTs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCloudScript(uid: string, script: Script): Promise<void> {
  const id = toSafeId(script.id);
  const path = `users/${uid}/scripts/${id}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      title: sanitizeTitle(script.title),
      body: sanitizeBody(script.body),
      lastProgress: sanitizeProgress(script.lastProgress ?? 0),
      isRecent: script.isRecent !== false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveCloudScriptContent(
  uid: string,
  scriptId: string,
  title: string,
  body: string
): Promise<void> {
  const id = toSafeId(scriptId);
  const path = `users/${uid}/scripts/${id}`;
  const ref = doc(db, path);
  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        title: sanitizeTitle(title),
        body: sanitizeBody(body),
        lastProgress: 0,
        isRecent: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await updateDoc(ref, {
      title: sanitizeTitle(title),
      body: sanitizeBody(body),
      isRecent: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveCloudScriptProgress(
  uid: string,
  scriptId: string,
  progress: number
): Promise<void> {
  const id = toSafeId(scriptId);
  const path = `users/${uid}/scripts/${id}`;
  try {
    await updateDoc(doc(db, path), {
      lastProgress: sanitizeProgress(progress),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudScript(uid: string, scriptId: string): Promise<void> {
  const id = toSafeId(scriptId);
  const path = `users/${uid}/scripts/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserSettings(
  uid: string
): Promise<{ settings: StudioSettings; hasOnboarded: boolean } | null> {
  const path = `users/${uid}/settings/preferences`;
  try {
    const snap = await getDoc(doc(db, path));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<StudioSettings> & { hasOnboarded?: boolean };
    return {
      settings: sanitizeSettings(data),
      hasOnboarded: Boolean(data.hasOnboarded),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudSettings(
  uid: string,
  settings: StudioSettings,
  hasOnboarded: boolean
): Promise<void> {
  const path = `users/${uid}/settings/preferences`;
  const ref = doc(db, path);
  const clean = sanitizeSettings(settings);
  try {
    await setDoc(ref, {
      ownerId: uid,
      ...clean,
      hasOnboarded: Boolean(hasOnboarded),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
