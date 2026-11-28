import { colors } from '@/theme';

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

describe('brand contrast (WCAG AA)', () => {
  const pairs: [string, string, string][] = [
    ['text on bg', colors.text, colors.bg],
    ['text on surface', colors.text, colors.surface],
    ['text on raised surface', colors.text, colors.surfaceHigh],
    ['muted on bg', colors.muted, colors.bg],
    ['muted on surface', colors.muted, colors.surface],
    ['black on lime', colors.onLime, colors.lime],
    ['black on pink', colors.onPink, colors.pink],
    ['lime on bg', colors.lime, colors.bg],
    ['pink on bg', colors.pink, colors.bg],
    ['pink on surface', colors.pink, colors.surface],
  ];
  it.each(pairs)('%s passes 4.5:1', (_label, fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
});
