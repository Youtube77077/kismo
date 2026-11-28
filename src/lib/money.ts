import { economics } from '@config/economics';

export type Cents = number;

const cache = new Map<string, Intl.NumberFormat>();
function formatter(decimals: boolean): Intl.NumberFormat {
  const key = `${economics.currency}-${decimals}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: economics.currency,
      minimumFractionDigits: decimals ? 2 : 0,
      maximumFractionDigits: decimals ? 2 : 0,
    });
    cache.set(key, f);
  }
  return f;
}

const plain = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });

export function toCents(units: number): Cents {
  return Math.round(units * 100);
}

export function formatMoney(cents: Cents, opts: { forceDecimals?: boolean } = {}): string {
  const whole = cents % 100 === 0 && !opts.forceDecimals;
  return formatter(!whole).format(cents / 100);
}

export function formatMoneyCompact(cents: Cents): string {
  const value = cents / 100;
  const sym = formatter(false)
    .formatToParts(0)
    .find((p) => p.type === 'currency')?.value;
  const prefix = sym ?? '';
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${prefix}${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `${prefix}${Math.round(value / 1000)}k`;
  if (abs >= 1_000) return `${prefix}${(value / 1000).toFixed(1)}k`;
  return formatter(false).format(Math.round(value));
}

export function formatCount(n: number): string {
  if (n >= 10_000) return `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k`;
  return plain.format(n);
}
