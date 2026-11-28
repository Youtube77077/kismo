import { rates, type CurrencyCode } from '@config/currencies';
import { economics } from '@config/economics';

export type Cents = number;

let display: CurrencyCode = economics.baseCurrency;

export function setDisplayCurrency(code: CurrencyCode) {
  display = rates[code] ? code : economics.baseCurrency;
}

export function displayCurrency(): CurrencyCode {
  return display;
}

const cache = new Map<string, Intl.NumberFormat>();
function formatter(code: CurrencyCode, decimals: boolean): Intl.NumberFormat {
  const key = `${code}-${decimals}`;
  let f = cache.get(key);
  if (!f) {
    const base = new Intl.NumberFormat(undefined, { style: 'currency', currency: code });
    const digits = base.resolvedOptions().maximumFractionDigits ?? 2;
    f = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: decimals ? digits : 0,
      maximumFractionDigits: decimals ? digits : 0,
    });
    cache.set(key, f);
  }
  return f;
}

const plain = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });

export function toCents(units: number): Cents {
  return Math.round(units * 100);
}

export function convert(baseCents: Cents, to: CurrencyCode = display): number {
  return (baseCents / 100) * rates[to];
}

export function fromCurrency(amount: number, from: CurrencyCode = display): Cents {
  return Math.round((amount / rates[from]) * 100);
}

export function formatIn(
  baseCents: Cents,
  code: CurrencyCode,
  opts: { forceDecimals?: boolean } = {},
): string {
  const value = convert(baseCents, code);
  const rounded = Math.round(value * 100) / 100;
  const whole = Math.abs(rounded - Math.round(rounded)) < 0.005;
  return formatter(code, opts.forceDecimals || !whole).format(rounded);
}

export function formatMoney(baseCents: Cents, opts: { forceDecimals?: boolean } = {}): string {
  return formatIn(baseCents, display, opts);
}

export function formatMajor(amount: number, code: CurrencyCode = display): string {
  const whole = Math.abs(amount - Math.round(amount)) < 0.005;
  return formatter(code, !whole).format(amount);
}

export function currencySymbol(code: CurrencyCode = display): string {
  return (
    formatter(code, false)
      .formatToParts(0)
      .find((p) => p.type === 'currency')?.value ?? code
  );
}

export function formatMoneyCompact(baseCents: Cents): string {
  const value = convert(baseCents);
  const sym = currencySymbol();
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${sym}${(value / 1_000_000).toFixed(1)}M`;
  if (abs >= 10_000) return `${sym}${Math.round(value / 1000)}k`;
  if (abs >= 1_000) return `${sym}${(value / 1000).toFixed(1)}k`;
  return formatter(display, false).format(Math.round(value));
}

export function formatCount(n: number): string {
  if (n >= 10_000) return `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k`;
  return plain.format(n);
}
