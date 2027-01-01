export type RootRoute =
  | 'onboarding'
  | 'home'
  | 'scripts'
  | 'editor'
  | 'teleprompter-settings'
  | 'reading'
  | 'camera'
  | 'pro'
  | 'settings';

export type SpeedPresetId = 'slow' | 'normal' | 'fast' | 'custom';
export type TextAlignment = 'left' | 'center' | 'right';
export type FontWeightValue = '400' | '500' | '600' | '700';
export type TextColorValue = '#FFFFFF' | '#E8E3D5' | '#E3C073';
export type CountdownSeconds = 0 | 3 | 5 | 10;

export const SPEED_PRESETS: ReadonlyArray<{
  id: Exclude<SpeedPresetId, 'custom'>;
  label: string;
  wpm: number;
}> = [
  { id: 'slow', label: 'Slow', wpm: 100 },
  { id: 'normal', label: 'Normal', wpm: 160 },
  { id: 'fast', label: 'Fast', wpm: 220 },
];

export interface ScriptRecord {
  id: string;
  title: string;
  content: string;
  wordCount: number;
  createdAt: number;
  updatedAt: number;
  lastPositionRatio: number; // 0.0 – 1.0 saved reading position
}

export interface TeleprompterSettings {
  wpm: number; // 60 – 300
  fontSize: number; // 20 – 52 dp
  fontWeight: FontWeightValue;
  textAlign: TextAlignment;
  lineSpacing: number; // multiplier 1.2 – 2.0
  textColor: TextColorValue;
  backgroundOpacity: number; // 0.25 – 0.95
  countdownSeconds: CountdownSeconds;
  mirrorText: boolean;
  rememberPosition: boolean;
  autoStartAfterCountdown: boolean;
  readingLineRatio: number; // vertical band 0.15 – 0.55
  cameraLens: 'front' | 'back';
  defaultOverlayWidthDp: number;
  defaultOverlayHeightDp: number;
  hasCompletedOnboarding: boolean;
}

export interface RecordingTake {
  id: string;
  scriptId: string;
  scriptTitle: string;
  uri: string;
  durationSec: number;
  createdAt: number;
  savedToLibrary: boolean;
}

export const DEFAULT_TELEPROMPTER_SETTINGS: TeleprompterSettings = {
  wpm: 160,
  fontSize: 30,
  fontWeight: '500',
  textAlign: 'left',
  lineSpacing: 1.5,
  textColor: '#FFFFFF',
  backgroundOpacity: 0.78,
  countdownSeconds: 3,
  mirrorText: false,
  rememberPosition: true,
  autoStartAfterCountdown: true,
  readingLineRatio: 0.34,
  cameraLens: 'front',
  defaultOverlayWidthDp: 320,
  defaultOverlayHeightDp: 200,
  hasCompletedOnboarding: false,
};

export function resolveSpeedPreset(wpm: number): SpeedPresetId {
  if (wpm === 100) return 'slow';
  if (wpm === 160) return 'normal';
  if (wpm === 220) return 'fast';
  return 'custom';
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function estimateReadingSeconds(wordCount: number, wpm: number): number {
  if (wordCount <= 0 || wpm <= 0) return 0;
  return Math.max(1, Math.round((wordCount / wpm) * 60));
}

export function formatReadingTime(totalSeconds: number): string {
  const secs = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`;
}

export function formatTimerClock(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
