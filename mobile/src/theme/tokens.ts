export const colors = {
  // Brand & Accents
  primary: '#073B2C',
  onPrimary: '#FFFFFF',
  primaryContainer: '#11523E',
  onPrimaryContainer: '#D6EDE3',
  secondary: '#4E5E55',
  secondaryContainer: '#E5ECE7',
  onSecondaryContainer: '#17221C',
  accent: '#C49A45',
  accentText: '#8C6A22',
  recording: '#DC2626',
  success: '#15803D',
  warning: '#B45309',
  error: '#BA1A1A',
  errorContainer: '#FFDAD6',

  // Light Surfaces (Warm Ivory)
  surface: '#F7F6F0',
  surfaceLowest: '#FFFFFF',
  surfaceLow: '#F1F0E9',
  surfaceContainer: '#EBEAE2',
  surfaceHigh: '#E5E5DD',
  surfaceHighest: '#DEDFD7',
  onSurface: '#17221C',
  onSurfaceVariant: '#69736C',
  outline: '#69736C',
  outlineVariant: '#E4E5DE',

  // Dark Studio Surfaces
  darkSurface: '#101714',
  darkSurfaceLowest: '#0B110E',
  darkSurfaceContainer: '#18231D',
  darkSurfaceHigh: '#202C26',
  darkPrimary: '#A8D4C2',
  darkOnPrimary: '#073B2C',
  darkOnSurface: '#F7F6F0',
  darkOnSurfaceVariant: '#B4BDB7',
  darkOutlineVariant: '#2E3B34',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  pill: 9999,
} as const;

export const shadows = {
  subtle: {
    shadowColor: '#073B2C',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  floating: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 16,
    elevation: 8,
  },
} as const;
