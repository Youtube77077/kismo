import { Check, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { countries, currencyNames, type Country } from '@config/currencies';
import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { Txt } from './Txt';

export function CountryPicker({
  visible,
  onClose,
  selected,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  selected: string | null;
  onPick: (c: Country) => void;
}) {
  const s = useStyles();
  const { c } = useTheme();
  const [q, setQ] = useState('');
  const list = useMemo(
    () =>
      countries
        .filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [q],
  );
  return (
    <Sheet visible={visible} onClose={onClose} label="Pick your country">
      <View style={{ gap: space(1.5) }}>
        <Txt variant="heading">Where are you shopping from?</Txt>
        <View style={s.search}>
          <Search size={16} color={c.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search countries"
            placeholderTextColor={c.muted}
            style={s.input}
            accessibilityLabel="Search countries"
          />
        </View>
        <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
          {list.map((x) => (
            <Tap
              key={x.code}
              accessibilityLabel={x.name}
              accessibilityState={{ selected: selected === x.code }}
              onPress={() => {
                onPick(x);
                onClose();
              }}
              style={s.row}
              haptic="tap"
            >
              <View style={{ flex: 1 }}>
                <Txt variant="bodyStrong">{x.name}</Txt>
                <Txt variant="caption" tone="muted">
                  Prices in {currencyNames[x.currency]}
                </Txt>
              </View>
              {selected === x.code ? <Check size={18} color={c.text} /> : null}
            </Tap>
          ))}
        </ScrollView>
      </View>
    </Sheet>
  );
}

const useStyles = makeStyles((c) => ({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1),
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: c.surface,
    paddingHorizontal: space(1.5),
  },
  input: {
    flex: 1,
    minWidth: 0,
    color: c.text,
    fontFamily: fonts.medium,
    fontSize: 15,
    height: 44,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space(1.25),
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
}));
