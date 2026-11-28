import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { colors, radius, space } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

export function Chip({
  label,
  selected,
  onPress,
  icon: Icon,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: LucideIcon;
}) {
  return (
    <Tap
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      haptic="tap"
      style={[styles.chip, selected && styles.selected]}
    >
      {Icon ? (
        <Icon size={16} color={selected ? colors.black : colors.text} strokeWidth={2} />
      ) : null}
      <Txt
        variant="caption"
        color={selected ? colors.black : colors.text}
        style={{ fontFamily: 'SpaceGrotesk_600SemiBold' }}
      >
        {label}
      </Txt>
    </Tap>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: space(2),
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bg,
  },
  selected: { backgroundColor: colors.white, borderColor: colors.white },
});
