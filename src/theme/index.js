import { DarkTheme, DefaultTheme } from '@react-navigation/native';

export const lightColors = {
  background: '#F7F6F2',
  surface: '#FFFFFF',
  surfaceAlt: '#EFECE6',
  text: '#18181B',
  textSecondary: '#52525B',
  textMuted: '#71717A',
  border: '#E4E2DC',
  primary: '#18181B',
  primaryText: '#FFFFFF',
  accent: '#4F46E5',
  accentBg: '#EEF2FF',
  success: '#15803D',
  successBg: '#DCFCE7',
  warning: '#B45309',
  warningBg: '#FEF3C7',
  danger: '#B91C1C',
  dangerBg: '#FEE2E2',
  infoBg: '#EEF2FF',
  info: '#4338CA',
};

export const darkColors = {
  background: '#09090B',
  surface: '#141417',
  surfaceAlt: '#1E1E24',
  text: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  border: '#27272A',
  primary: '#FAFAFA',
  primaryText: '#09090B',
  accent: '#818CF8',
  accentBg: '#1E1B4B',
  success: '#4ADE80',
  successBg: '#052E16',
  warning: '#FBBF24',
  warningBg: '#451A03',
  danger: '#F87171',
  dangerBg: '#450A0A',
  infoBg: '#1E1B4B',
  info: '#A5B4FC',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

export const typography = {
  hero: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  heading: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500',
  },
  overline: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
};

/**
 * Build a React Navigation theme matching our light/dark palette.
 */
export function getNavigationTheme(isDark) {
  const base = isDark ? DarkTheme : DefaultTheme;
  const palette = isDark ? darkColors : lightColors;

  return {
    ...base,
    dark: isDark,
    colors: {
      ...base.colors,
      primary: palette.accent,
      background: palette.background,
      card: palette.surface,
      text: palette.text,
      border: palette.border,
      notification: palette.accent,
    },
  };
}
