import type { StudioSettings } from '../types/reed';

export const DEFAULT_SETTINGS: StudioSettings = {
  wpm: 160,
  fontSize: 32,
  fontWeight: 500,
  fontFamily: 'Plus Jakarta Sans',
  textAlign: 'left',
  lineSpacing: 1.5,
  textColor: 'white',
  readingWidth: 85,
  countdown: 3,
  rememberPosition: true,
  mirrorText: false,
  bgTransparency: 75,
  positioning: 'Top-center (near lens)',
  autoStartAfterCountdown: true,
  defaultWindowSize: 'Compact (Android)',
  appearance: 'light',
  hapticFeedback: true,
};
