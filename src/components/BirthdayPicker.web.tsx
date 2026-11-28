import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { makeStyles, space, useTheme } from '@/theme';

import { Sheet } from './Sheet';
import { Tap } from './Tap';
import { Txt } from './Txt';

export type BirthdayProps = {
  value: Date | null;
  onChange: (d: Date) => void;
  testID?: string;
};

export function formatBirthday(d: Date) {
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleDateString(undefined, { month: 'long' }),
);

type Part = 'day' | 'month' | 'year';

export function BirthdayPicker({ value, onChange, testID }: BirthdayProps) {
  const s = useStyles();
  const { c } = useTheme();
  const [open, setOpen] = useState<Part | null>(null);
  const [day, setDay] = useState<number | null>(value?.getDate() ?? null);
  const [month, setMonth] = useState<number | null>(value?.getMonth() ?? null);
  const [year, setYear] = useState<number | null>(value?.getFullYear() ?? null);
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => thisYear - i);
  const daysIn = new Date(year ?? 2000, (month ?? 0) + 1, 0).getDate();

  const update = (d: number | null, m: number | null, y: number | null) => {
    setDay(d);
    setMonth(m);
    setYear(y);
    if (d != null && m != null && y != null) {
      const max = new Date(y, m + 1, 0).getDate();
      onChange(new Date(y, m, Math.min(d, max)));
    }
  };

  const options =
    open === 'day'
      ? Array.from({ length: daysIn }, (_, i) => ({ label: String(i + 1), v: i + 1 }))
      : open === 'month'
        ? MONTHS.map((label, v) => ({ label, v }))
        : years.map((v) => ({ label: String(v), v }));

  const box = (part: Part, label: string, text: string | null, grow: number) => (
    <Tap
      accessibilityLabel={`Pick ${label.toLowerCase()}`}
      onPress={() => setOpen(part)}
      style={[s.box, { flex: grow }]}
      testID={testID ? `${testID}-${part}` : undefined}
    >
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
      <Txt variant="bodyStrong" color={text ? c.text : c.muted}>
        {text ?? 'Pick'}
      </Txt>
    </Tap>
  );

  return (
    <View style={s.row}>
      {box('day', 'Day', day != null ? String(day) : null, 1)}
      {box('month', 'Month', month != null ? MONTHS[month]! : null, 1.6)}
      {box('year', 'Year', year != null ? String(year) : null, 1.2)}
      <Sheet visible={open != null} onClose={() => setOpen(null)} label="Pick a date">
        <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={s.grid}>
          {options.map((o) => {
            const on =
              (open === 'day' && o.v === day) ||
              (open === 'month' && o.v === month) ||
              (open === 'year' && o.v === year);
            return (
              <Tap
                key={o.label}
                accessibilityLabel={o.label}
                onPress={() => {
                  if (open === 'day') update(o.v, month, year);
                  else if (open === 'month') update(day, o.v, year);
                  else update(day, month, o.v);
                  setOpen(null);
                }}
                style={[s.option, open === 'month' && s.optionWide, on && s.optionOn]}
                testID={testID ? `${testID}-${open}-${o.v}` : undefined}
              >
                <Txt variant="bodyStrong" color={on ? c.inverse : c.text}>
                  {o.label}
                </Txt>
              </Tap>
            );
          })}
        </ScrollView>
      </Sheet>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: { flexDirection: 'row', gap: space(1) },
  box: { backgroundColor: c.surface, borderRadius: 16, padding: space(1.5), gap: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1), paddingBottom: space(2) },
  option: {
    minWidth: 64,
    height: 48,
    paddingHorizontal: space(1.5),
    borderRadius: 14,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionWide: { minWidth: 120 },
  optionOn: { backgroundColor: c.text },
}));
