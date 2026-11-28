import type { LucideIcon } from 'lucide-react-native';

import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

export function Chip({
  label,
  selected,
  onPress,
  icon: Icon,
  small,
  testID,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: LucideIcon;
  small?: boolean;
  testID?: string;
}) {
  const { c } = useTheme();
  const s = useStyles();
  return (
    <Tap
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      haptic="tap"
      testID={testID}
      style={[s.chip, small && s.small, selected && s.selected]}
    >
      {Icon ? <Icon size={16} color={selected ? c.inverse : c.text} strokeWidth={2} /> : null}
      <Txt
        variant="caption"
        color={selected ? c.inverse : c.text}
        style={selected ? { fontFamily: fonts.bold } : undefined}
      >
        {label}
      </Txt>
    </Tap>
  );
}

const useStyles = makeStyles((c) => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: space(2),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.borderStrong,
    backgroundColor: c.bg,
  },
  small: { height: 32, paddingHorizontal: space(1.5) },
  selected: { backgroundColor: c.text, borderColor: c.text },
}));
