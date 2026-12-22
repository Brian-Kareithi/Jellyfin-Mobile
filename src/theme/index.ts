import { Platform } from 'react-native';
import { useThemeStore } from '../store/themeStore';

// Brand palette: indigo/violet primary, warm amber secondary. Same hues in both themes,
// re-balanced for contrast against dark vs. light surfaces.
export const darkColors = {
  bg: '#0b0c10',
  bgElevated: '#15171f',
  bgCard: '#1c1f28',
  border: 'rgba(255,255,255,0.08)',
  accent: '#6c5ce7',
  accent2: '#f2a65a',
  text: '#f5f6fa',
  textMuted: 'rgba(245,246,250,0.64)',
  textFaint: 'rgba(245,246,250,0.36)',
  success: '#3dd598',
  danger: '#f25c66',
  pureBlack: '#000000',
  overlay: 'rgba(11,12,16,0.72)',
  overlayStrong: 'rgba(11,12,16,0.92)',
};

export const lightColors = {
  bg: '#f6f6fb',
  bgElevated: '#ffffff',
  bgCard: '#ffffff',
  border: 'rgba(11,12,16,0.08)',
  accent: '#6c5ce7',
  accent2: '#c9711f',
  text: '#15161c',
  textMuted: 'rgba(21,22,28,0.64)',
  textFaint: 'rgba(21,22,28,0.4)',
  success: '#0e9f6e',
  danger: '#d1374b',
  pureBlack: '#000000',
  overlay: 'rgba(255,255,255,0.82)',
  overlayStrong: 'rgba(255,255,255,0.95)',
};

export type ThemeColors = typeof darkColors;

/** Live theme colors for the current light/dark mode. Call inside a component. */
export function useColors(): ThemeColors {
  const mode = useThemeStore((s) => s.mode);
  return mode === 'dark' ? darkColors : lightColors;
}

// Default export used by the few places that need a color before the store is read
// (e.g. module-level constants); prefer useColors() in components.
export const colors = darkColors;

export const fonts = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semiBold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extraBold: 'Manrope_800ExtraBold',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

export const typography = {
  display: { fontSize: 32, fontFamily: fonts.extraBold },
  title: { fontSize: 22, fontFamily: fonts.bold },
  subtitle: { fontSize: 16, fontFamily: fonts.semiBold },
  body: { fontSize: 14, fontFamily: fonts.regular },
  caption: { fontSize: 12, fontFamily: fonts.medium },
};

/** Light, flat-color-friendly shadows for cards and raised buttons. */
export const shadow = {
  card: Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 8 },
    android: { elevation: 3 },
    default: {},
  }),
  button: Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.16, shadowRadius: 4 },
    android: { elevation: 2 },
    default: {},
  }),
  floating: Platform.select({
    ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 12 },
    android: { elevation: 6 },
    default: {},
  }),
};

export function formatRuntime(ticks?: number): string {
  if (!ticks) return '';
  const totalMinutes = Math.round(ticks / 600000000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
