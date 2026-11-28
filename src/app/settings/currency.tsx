import { Check, MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CountryPicker } from '@/components/CountryPicker';
import { Screen, TopBar } from '@/components/Screen';
import { Tap } from '@/components/Tap';
import { toast } from '@/components/Toast';
import { Txt } from '@/components/Txt';
import { formatMajor } from '@/lib/money';
import { services, useUser } from '@/services';
import { makeStyles, radius, space, useTheme } from '@/theme';
import {
  countryByCode,
  currencyNames,
  rates,
  ratesAsOf,
  type CurrencyCode,
} from '@config/currencies';

const codes = Object.keys(rates) as CurrencyCode[];

export default function CurrencyScreen() {
  const insets = useSafeAreaInsets();
  const s = useStyles();
  const { c } = useTheme();
  const user = useUser();
  const [picker, setPicker] = useState(false);
  const country = countryByCode(user.country);

  return (
    <Screen>
      <TopBar title="Currency & country" fallback="/profile" />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + space(4) }]}>
        <Tap accessibilityLabel="Change country" onPress={() => setPicker(true)} style={s.country}>
          <MapPin size={20} color={c.text} />
          <View style={{ flex: 1 }}>
            <Txt variant="bodyStrong">{country?.name ?? 'Pick your country'}</Txt>
            <Txt variant="caption" tone="muted">
              Tap to change
            </Txt>
          </View>
        </Tap>
        <Txt variant="label" tone="muted" style={{ marginTop: space(1.5) }}>
          SHOW PRICES IN
        </Txt>
        {[user.currency, ...codes.filter((x) => x !== user.currency)].map((code) => {
          const on = user.currency === code;
          const unit = code === 'JPY' ? 1000 : rates[code] > 3 ? 100 : 10;
          const mine = Math.round(((unit * rates[user.currency]) / rates[code]) * 100) / 100;
          return (
            <Tap
              key={code}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={currencyNames[code]}
              onPress={() => {
                services.user.update({ currency: code });
                toast(`Prices now in ${currencyNames[code]}`, {
                  body: 'Everything in the app now shows in this currency.',
                });
              }}
              style={[s.row, on && s.rowOn]}
              haptic="tap"
            >
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong">
                  {currencyNames[code]} · {code}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {on
                    ? 'Your currency'
                    : `${formatMajor(mine, user.currency)} = ${formatMajor(unit, code)}`}
                </Txt>
              </View>
              {on ? <Check size={18} color={c.text} /> : null}
            </Tap>
          );
        })}
        <Txt variant="caption" tone="muted" align="center" style={{ marginTop: space(1) }}>
          Sellers set prices in their own currency. We convert them for you at the latest rates (
          {ratesAsOf}).
        </Txt>
      </ScrollView>
      <CountryPicker
        visible={picker}
        onClose={() => setPicker(false)}
        selected={user.country}
        onPick={(x) => {
          services.user.update({ country: x.code, currency: x.currency });
          toast(`Set to ${x.name}`, { body: `Prices in ${currencyNames[x.currency]}.` });
        }}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  content: {
    paddingHorizontal: space(2),
    gap: space(1),
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  country: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(2),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.surface,
    borderRadius: radius.md,
    padding: space(1.5),
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rowOn: { borderColor: c.text },
}));
