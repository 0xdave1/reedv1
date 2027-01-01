export type ScreenId =
  | 'splash'
  | 'onboarding'
  | 'home'
  | 'scripts'
  | 'editor'
  | 'setup'
  | 'reading-studio'
  | 'android-floating'
  | 'ios-camera'
  | 'live-translate'
  | 'recording-review'
  | 'pro'
  | 'settings';

export type TextAlignment = 'left' | 'center' | 'right';
export type FontWeightOption = 400 | 500 | 600;
export type LineSpacingOption = 1.3 | 1.5 | 1.8;
export type TextColorOption = 'white' | 'cream' | 'amber';
export type CountdownOption = 0 | 3 | 5 | 10;
export type FontFamilyOption = 'Plus Jakarta Sans' | 'Inter' | 'JetBrains Mono';
export type OverlayWindowSize = 'Compact (Android)' | 'Standard (Android)' | 'Wide (Android)';
export type AppearanceMode = 'light' | 'dark';

export interface Script {
  id: string;
  title: string;
  body: string;
  updatedAtLabel: string;
  updatedAtTs: number;
  isRecent?: boolean;
  lastProgress?: number; // 0 to 1
}

export interface StudioSettings {
  wpm: number;
  fontSize: number;
  fontWeight: FontWeightOption;
  fontFamily: FontFamilyOption;
  textAlign: TextAlignment;
  lineSpacing: LineSpacingOption;
  textColor: TextColorOption;
  readingWidth: number; // percentage 60 - 100
  countdown: CountdownOption;
  rememberPosition: boolean;
  mirrorText: boolean;
  bgTransparency: number; // percentage 20 - 100
  positioning: string;
  autoStartAfterCountdown: boolean;
  defaultWindowSize: OverlayWindowSize;
  appearance: AppearanceMode;
  hapticFeedback: boolean;
}

export interface RecordingTake {
  id: string;
  scriptId: string;
  scriptTitle: string;
  takeNumber: number;
  durationSec: number;
  videoUrl: string | null; // Object URL if captured via real MediaRecorder
  mimeType: string;
  resolution: string;
  fps: number;
  createdAt: number;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function estimateSeconds(wordCount: number, wpm = 145): number {
  if (wordCount <= 0) return 0;
  return Math.max(1, Math.round((wordCount / wpm) * 60));
}

export function formatDuration(totalSeconds: number): string {
  const secs = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`;
}

export function formatClock(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
