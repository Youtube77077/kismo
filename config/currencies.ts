export type CurrencyCode =
  'EUR' | 'USD' | 'GBP' | 'CHF' | 'NOK' | 'SEK' | 'DKK' | 'PLN' | 'CZK' | 'CAD' | 'AUD' | 'JPY';

export const ratesAsOf = '2026-11-28';

export const rates: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.08,
  GBP: 0.85,
  CHF: 0.95,
  NOK: 11.6,
  SEK: 11.4,
  DKK: 7.46,
  PLN: 4.3,
  CZK: 25.2,
  CAD: 1.5,
  AUD: 1.65,
  JPY: 162,
};

export const currencyNames: Record<CurrencyCode, string> = {
  EUR: 'Euro',
  USD: 'US dollar',
  GBP: 'British pound',
  CHF: 'Swiss franc',
  NOK: 'Norwegian krone',
  SEK: 'Swedish krona',
  DKK: 'Danish krone',
  PLN: 'Polish złoty',
  CZK: 'Czech koruna',
  CAD: 'Canadian dollar',
  AUD: 'Australian dollar',
  JPY: 'Japanese yen',
};

export type Country = {
  code: string;
  name: string;
  currency: CurrencyCode;
  lat: number;
  lon: number;
};

const eu = (code: string, name: string, lat: number, lon: number): Country => ({
  code,
  name,
  currency: 'EUR',
  lat,
  lon,
});

export const countries: Country[] = [
  eu('AT', 'Austria', 47.6, 14.1),
  eu('BE', 'Belgium', 50.6, 4.6),
  eu('BG', 'Bulgaria', 42.7, 25.3),
  eu('HR', 'Croatia', 45.1, 15.6),
  eu('CY', 'Cyprus', 35.0, 33.2),
  eu('CZ', 'Czechia', 49.8, 15.5),
  eu('DK', 'Denmark', 56.0, 9.5),
  eu('EE', 'Estonia', 58.6, 25.0),
  eu('FI', 'Finland', 64.0, 26.0),
  eu('FR', 'France', 46.6, 2.4),
  eu('DE', 'Germany', 51.1, 10.4),
  eu('GR', 'Greece', 39.1, 22.0),
  eu('HU', 'Hungary', 47.2, 19.5),
  eu('IE', 'Ireland', 53.2, -8.0),
  eu('IT', 'Italy', 42.8, 12.6),
  eu('LV', 'Latvia', 56.9, 24.6),
  eu('LT', 'Lithuania', 55.3, 23.9),
  eu('LU', 'Luxembourg', 49.8, 6.1),
  eu('MT', 'Malta', 35.9, 14.4),
  eu('NL', 'Netherlands', 52.2, 5.3),
  eu('PL', 'Poland', 52.1, 19.4),
  eu('PT', 'Portugal', 39.6, -8.0),
  eu('RO', 'Romania', 45.9, 24.9),
  eu('SK', 'Slovakia', 48.7, 19.7),
  eu('SI', 'Slovenia', 46.1, 14.8),
  eu('ES', 'Spain', 40.3, -3.7),
  eu('SE', 'Sweden', 62.0, 15.0),
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', lat: 54.0, lon: -2.5 },
  { code: 'CH', name: 'Switzerland', currency: 'CHF', lat: 46.8, lon: 8.2 },
  { code: 'NO', name: 'Norway', currency: 'NOK', lat: 61.0, lon: 9.0 },
  { code: 'US', name: 'United States', currency: 'USD', lat: 39.8, lon: -98.6 },
  { code: 'CA', name: 'Canada', currency: 'CAD', lat: 56.1, lon: -106.3 },
  { code: 'AU', name: 'Australia', currency: 'AUD', lat: -25.3, lon: 133.8 },
  { code: 'JP', name: 'Japan', currency: 'JPY', lat: 36.2, lon: 138.3 },
];

export function countryByCode(code: string | null | undefined): Country | undefined {
  return countries.find((c) => c.code === code?.toUpperCase());
}

export function nearestCountry(lat: number, lon: number): Country {
  if (!Number.isFinite(lat) || !Number.isFinite(lon))
    return countries.find((c) => c.code === 'DE')!;
  let best = countries[0]!;
  let bestD = Infinity;
  for (const c of countries) {
    const d = (c.lat - lat) ** 2 + ((c.lon - lon) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}
