// Palette: Honeydew, Grape Soda, Deep Purple, Midnight Violet, Coffee Bean (+ white/black)
export const palette = {
  honeydew: '#e2fcef',
  grapeSoda: '#9b287b',
  deepPurple: '#5c164e',
  midnightViolet: '#402039',
  coffeeBean: '#170f11',
  white: '#ffffff',
  black: '#000000',
};

export const colors = {
  bg: palette.coffeeBean,
  bgElevated: palette.midnightViolet,
  bgCard: palette.deepPurple,
  border: 'rgba(226,252,239,0.12)',
  accent: palette.grapeSoda,
  accent2: palette.honeydew,
  text: palette.white,
  textMuted: 'rgba(255,255,255,0.62)',
  textFaint: 'rgba(255,255,255,0.35)',
  success: palette.honeydew,
  danger: palette.deepPurple,
  pureBlack: palette.black,
};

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

export function formatRuntime(ticks?: number): string {
  if (!ticks) return '';
  const totalMinutes = Math.round(ticks / 600000000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
