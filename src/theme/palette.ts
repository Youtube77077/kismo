export type Palette = {
  bg: string;
  surface: string;
  surfaceHigh: string;
  border: string;
  borderStrong: string;
  muted: string;
  text: string;
  inverse: string;
  lime: string;
  onLime: string;
  pink: string;
  onPink: string;
  pinkText: string;
  track: string;
  scrim: string;
  backdropFrom: string;
  backdropTo: string;
};

export const palettes: Record<'dark' | 'light', Palette> = {
  dark: {
    bg: '#0B0B0B',
    surface: '#161616',
    surfaceHigh: '#232323',
    border: '#232323',
    borderStrong: '#333333',
    muted: '#8A8A8A',
    text: '#FFFFFF',
    inverse: '#0B0B0B',
    lime: '#C8FF00',
    onLime: '#0B0B0B',
    pink: '#FF2D8A',
    onPink: '#0B0B0B',
    pinkText: '#FF2D8A',
    track: '#2A2A2A',
    scrim: 'rgba(11,11,11,0.72)',
    backdropFrom: '#2E2E2E',
    backdropTo: '#0F0F0F',
  },
  light: {
    bg: '#FFFFFF',
    surface: '#F4F4F4',
    surfaceHigh: '#E9E9E9',
    border: '#EAEAEA',
    borderStrong: '#D2D2D2',
    muted: '#6B6B6B',
    text: '#0B0B0B',
    inverse: '#FFFFFF',
    lime: '#C8FF00',
    onLime: '#0B0B0B',
    pink: '#FF2D8A',
    onPink: '#0B0B0B',
    pinkText: '#C40E63',
    track: '#0B0B0B',
    scrim: 'rgba(11,11,11,0.62)',
    backdropFrom: '#FFFFFF',
    backdropTo: '#E4E4E4',
  },
};
