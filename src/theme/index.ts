import { Platform } from 'react-native';

export { palettes, type Palette } from './palette';

export const fixed = {
  white: '#FFFFFF',
  black: '#0B0B0B',
  lime: '#C8FF00',
  pink: '#FF2D8A',
} as const;

export const fonts = {
  regular: 'TommySoft-Regular',
  medium: 'TommySoft-Regular',
  semibold: 'TommySoft-Bold',
  bold: 'TommySoft-Bold',
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, Menlo, monospace',
  }),
} as const;

export const space = (n: number) => n * 8;

export const radius = { sm: 12, md: 16, lg: 20, pill: 999 } as const;

export const type = {
  display: { fontFamily: fonts.bold, fontSize: 38, lineHeight: 44, letterSpacing: -0.4 },
  title: { fontFamily: fonts.bold, fontSize: 27, lineHeight: 33, letterSpacing: -0.2 },
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, letterSpacing: 0 },
  subheading: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 21, letterSpacing: 0 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6 },
  number: {
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 19,
    fontVariant: ['tabular-nums'] as const,
  },
  mono: { fontFamily: fonts.mono, fontSize: 12, lineHeight: 17 },
} as const;

export type TypeVariant = keyof typeof type;

export const motion = {
  fast: 140,
  base: 220,
  slow: 360,
  spring: { damping: 18, stiffness: 260, mass: 0.7 },
} as const;

export { makeStyles, ThemeProvider, ThemeScope, useTheme } from './provider';
