import { palettes } from '@/theme/palette';

function luminance(hex: string) {
  const v = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(v.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function ratio(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}

describe.each(['dark', 'light'] as const)('%s theme contrast (WCAG AA)', (scheme) => {
  const c = palettes[scheme];
  const pairs: [string, string, string][] = [
    ['text on bg', c.text, c.bg],
    ['text on surface', c.text, c.surface],
    ['text on raised surface', c.text, c.surfaceHigh],
    ['muted on bg', c.muted, c.bg],
    ['muted on surface', c.muted, c.surface],
    ['black on lime', c.onLime, c.lime],
    ['black on pink', c.onPink, c.pink],
    ['pink text on bg', c.pinkText, c.bg],
    ['pink text on surface', c.pinkText, c.surface],
    ['inverse on text', c.inverse, c.text],
  ];
  it.each(pairs)('%s passes 4.5:1', (_label, fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('timer colours on media', () => {
  it('urgent red and white both read on the dark scrim', () => {
    expect(ratio('#FF3B3B', '#0B0B0B')).toBeGreaterThanOrEqual(4.5);
    expect(ratio('#FFFFFF', '#0B0B0B')).toBeGreaterThanOrEqual(4.5);
  });
});
