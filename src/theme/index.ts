import { Platform } from 'react-native';

export const colors = {
  bg: '#0B0B0B',
  surface: '#161616',
  surfaceHigh: '#232323',
  border: '#232323',
  borderStrong: '#333333',
  muted: '#8A8A8A',
  text: '#FFFFFF',
  lime: '#C8FF00',
  onLime: '#0B0B0B',
  pink: '#FF2D8A',
  onPink: '#0B0B0B',
  scrim: 'rgba(11,11,11,0.72)',
  white: '#FFFFFF',
  black: '#0B0B0B',
} as const;

export const fonts = {
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'ui-monospace, Menlo, monospace',
  }),
} as const;

export const space = (n: number) => n * 8;

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  pill: 999,
} as const;

export const type = {
  display: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 42, letterSpacing: -1.2 },
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 32, letterSpacing: -0.6 },
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 24, letterSpacing: -0.3 },
  subheading: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 20, letterSpacing: -0.1 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17 },
  label: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.8 },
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
  softSpring: { damping: 20, stiffness: 140 },
} as const;

export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 } as const;
