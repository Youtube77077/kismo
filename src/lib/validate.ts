export function formatBirthdateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export type BirthdateCheck =
  { ok: true; iso: string; age: number } | { ok: false; reason: 'invalid' | 'under18' };

export function checkBirthdate(text: string, now: Date = new Date()): BirthdateCheck {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!m) return { ok: false, reason: 'invalid' };
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day)
    return { ok: false, reason: 'invalid' };
  if (year < 1900 || d > now) return { ok: false, reason: 'invalid' };
  let age = now.getFullYear() - year;
  const before =
    now.getMonth() < month - 1 || (now.getMonth() === month - 1 && now.getDate() < day);
  if (before) age -= 1;
  if (age < 18) return { ok: false, reason: 'under18' };
  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { ok: true, iso, age };
}

export function luhn(number: string): boolean {
  const digits = number.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function cardBrand(number: string): 'Visa' | 'Mastercard' | 'Amex' | 'Card' {
  const d = number.replace(/\D/g, '');
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^3[47]/.test(d)) return 'Amex';
  return 'Card';
}

export function formatCardInput(raw: string): string {
  return raw
    .replace(/\D/g, '')
    .slice(0, 19)
    .replace(/(.{4})/g, '$1 ')
    .trim();
}

export function formatExpiryInput(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
}

export function checkExpiry(
  text: string,
  now: Date = new Date(),
): { month: number; year: number } | null {
  const m = /^(\d{2})\/(\d{2})$/.exec(text);
  if (!m) return null;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return null;
  const end = new Date(year, month, 0, 23, 59, 59);
  return end >= now ? { month, year } : null;
}

export function checkTiktok(handle: string): boolean {
  return /^@?[a-zA-Z0-9._]{2,24}$/.test(handle.trim());
}

export function checkFullName(name: string): boolean {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length >= 2 && parts.every((p) => p.length >= 1) && name.trim().length <= 80;
}
