import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { makeStyles, useTheme } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

export type BirthdayProps = {
  value: Date | null;
  onChange: (d: Date) => void;
  testID?: string;
};

const FALLBACK = new Date(2000, 0, 1);

export function formatBirthday(d: Date) {
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function BirthdayPicker({ value, onChange, testID }: BirthdayProps) {
  const { scheme, c } = useTheme();
  const s = useStyles();
  const [open, setOpen] = useState(false);
  const handle = (e: DateTimePickerEvent, d?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (e.type === 'set' && d) onChange(d);
  };
  const picker = (
    <DateTimePicker
      value={value ?? FALLBACK}
      mode="date"
      display="spinner"
      maximumDate={new Date()}
      minimumDate={new Date(1900, 0, 1)}
      onChange={handle}
      themeVariant={scheme === 'light' ? 'light' : 'dark'}
      textColor={c.text}
      testID={testID}
    />
  );
  if (Platform.OS === 'ios') return <View style={s.wheel}>{picker}</View>;
  return (
    <>
      <Tap accessibilityLabel="Pick your birthday" onPress={() => setOpen(true)} style={s.field}>
        <Txt tone={value ? 'text' : 'muted'}>{value ? formatBirthday(value) : 'Pick a date'}</Txt>
      </Tap>
      {open ? picker : null}
    </>
  );
}

const useStyles = makeStyles((c) => ({
  wheel: { backgroundColor: c.surface, borderRadius: 20, overflow: 'hidden' },
  field: {
    height: 56,
    borderRadius: 16,
    backgroundColor: c.surface,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
}));
