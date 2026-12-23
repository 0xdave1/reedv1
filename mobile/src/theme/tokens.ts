export const colors = {
  // Brand & Accents
  primary: '#012D1D',
  onPrimary: '#FFFFFF',
  primaryContainer: '#1B4332',
  onPrimaryContainer: '#C1ECD4',
  secondary: '#526259',
  secondaryContainer: '#D5E7DB',
  onSecondaryContainer: '#25342C',
  accent: '#D97706',
  recording: '#DC2626',
  success: '#15803D',
  warning: '#B45309',
  error: '#BA1A1A',
  errorContainer: '#FFDAD6',

  // Light Surfaces (Warm White)
  surface: '#F9FAF6',
  surfaceLowest: '#FFFFFF',
  surfaceLow: '#F3F4F1',
  surfaceContainer: '#EEEEEB',
  surfaceHigh: '#E8E8E5',
  surfaceHighest: '#E2E3E0',
  onSurface: '#1A1C1A',
  onSurfaceVariant: '#414844',
  outline: '#717973',
  outlineVariant: '#C1C8C2',

  // Dark Studio Surfaces
  darkSurface: '#121412',
  darkSurfaceLowest: '#0C0F0D',
  darkSurfaceContainer: '#1E201E',
  darkSurfaceHigh: '#282A29',
  darkPrimary: '#A5D0B9',
  darkOnPrimary: '#0E3727',
  darkOnSurface: '#E2E3E0',
  darkOnSurfaceVariant: '#C1C8C2',
  darkOutlineVariant: '#414844',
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
    shadowColor: '#012D1D',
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
