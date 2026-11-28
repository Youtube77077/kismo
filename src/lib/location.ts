import * as Localization from 'expo-localization';
import * as Location from 'expo-location';

import { countryByCode, nearestCountry, type Country } from '@config/currencies';

export function deviceCountry(): Country {
  try {
    const region = Localization.getLocales()[0]?.regionCode;
    return countryByCode(region) ?? countryByCode('DE')!;
  } catch {
    return countryByCode('DE')!;
  }
}

export type LocateResult =
  { ok: true; country: Country } | { ok: false; reason: 'denied' | 'unavailable' };

export async function locateCountry(): Promise<LocateResult> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { ok: false, reason: 'denied' };
    const pos = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }),
      new Promise<null>((r) => setTimeout(() => r(null), 8000)),
    ]);
    if (!pos) return { ok: false, reason: 'unavailable' };
    return { ok: true, country: nearestCountry(pos.coords.latitude, pos.coords.longitude) };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
