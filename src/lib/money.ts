export type Cents = number;

const whole = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const fraction = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function toCents(units: number): Cents {
  return Math.round(units * 100);
}

export function formatCoins(cents: Cents, opts: { forceDecimals?: boolean } = {}): string {
  const negative = cents < 0;
  const abs = Math.abs(cents);
  const value = abs / 100;
  const text =
    abs % 100 === 0 && !opts.forceDecimals ? whole.format(value) : fraction.format(value);
  return negative ? `-${text}` : text;
}

export function formatCompact(cents: Cents): string {
  const value = cents / 100;
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 10_000) return `${Math.round(value / 1000)}k`;
  if (Math.abs(value) >= 1_000) return `${(value / 1000).toFixed(1)}k`;
  return whole.format(Math.round(value));
}

export function formatCount(n: number): string {
  if (n >= 10_000) return `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k`;
  return whole.format(n);
}
