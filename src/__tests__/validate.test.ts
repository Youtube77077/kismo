import {
  cardBrand,
  checkBirthdate,
  checkExpiry,
  checkFullName,
  checkTiktok,
  formatBirthdateInput,
  formatCardInput,
  luhn,
} from '@/lib/validate';

const NOW = new Date(2026, 10, 28);

describe('birthdate', () => {
  it('formats as you type', () => {
    expect(formatBirthdateInput('0')).toBe('0');
    expect(formatBirthdateInput('0312')).toBe('03/12');
    expect(formatBirthdateInput('03121999')).toBe('03/12/1999');
  });
  it('accepts adults and rejects under-18s and impossible dates', () => {
    expect(checkBirthdate('03/12/1999', NOW)).toMatchObject({ ok: true, iso: '1999-12-03' });
    expect(checkBirthdate('28/11/2008', NOW)).toMatchObject({ ok: true, age: 18 });
    expect(checkBirthdate('29/11/2008', NOW)).toEqual({ ok: false, reason: 'under18' });
    expect(checkBirthdate('31/02/1990', NOW)).toEqual({ ok: false, reason: 'invalid' });
    expect(checkBirthdate('12/1990', NOW)).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('cards', () => {
  it('checks numbers with Luhn and spots the brand', () => {
    expect(luhn('4242 4242 4242 4242')).toBe(true);
    expect(luhn('4242 4242 4242 4241')).toBe(false);
    expect(cardBrand('5555 5555 5555 4444')).toBe('Mastercard');
    expect(cardBrand('3782 822463 10005')).toBe('Amex');
    expect(formatCardInput('4242424242424242')).toBe('4242 4242 4242 4242');
  });
  it('rejects expired cards', () => {
    expect(checkExpiry('12/30', NOW)).toEqual({ month: 12, year: 2030 });
    expect(checkExpiry('10/26', NOW)).toBeNull();
    expect(checkExpiry('13/29', NOW)).toBeNull();
  });
});

describe('seller form', () => {
  it('checks handles and names', () => {
    expect(checkTiktok('@lena.time')).toBe(true);
    expect(checkTiktok('a')).toBe(false);
    expect(checkFullName('Lena Hartmann')).toBe(true);
    expect(checkFullName('Lena')).toBe(false);
  });
});
