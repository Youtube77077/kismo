import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';

import { fonts, makeStyles, radius, space, useTheme } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

type Variant = 'primary' | 'secondary' | 'ghost' | 'inverse';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: LucideIcon;
  loading?: boolean;
  loadingLabel?: string;
  disabled?: boolean;
  size?: 'lg' | 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
  testID?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon: Icon,
  loading,
  loadingLabel,
  disabled,
  size = 'lg',
  style,
  accessibilityHint,
  testID,
}: Props) {
  const { c } = useTheme();
  const s = useStyles();
  const fg = variant === 'primary' ? c.onLime : variant === 'inverse' ? c.inverse : c.text;
  const height = size === 'lg' ? 56 : size === 'md' ? 48 : 40;
  return (
    <Tap
      testID={testID}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      onPress={loading || disabled ? undefined : onPress}
      haptic={variant === 'primary' ? 'light' : 'tap'}
      style={[
        s.base,
        { height, borderRadius: size === 'sm' ? radius.sm : radius.md },
        variant === 'primary' && s.primary,
        variant === 'secondary' && s.secondary,
        variant === 'inverse' && s.inverse,
        disabled && s.disabled,
        style,
      ]}
    >
      <View style={s.row}>
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : Icon ? (
          <Icon color={fg} size={size === 'sm' ? 16 : 20} strokeWidth={2.4} />
        ) : null}
        <Txt
          variant={size === 'sm' ? 'caption' : 'subheading'}
          color={fg}
          style={{ fontFamily: fonts.bold }}
        >
          {loading && loadingLabel ? loadingLabel : label}
        </Txt>
      </View>
    </Tap>
  );
}

const useStyles = makeStyles((c) => ({
  base: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: space(2) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  primary: { backgroundColor: c.lime },
  secondary: { borderWidth: 1.5, borderColor: c.borderStrong, backgroundColor: 'transparent' },
  inverse: { backgroundColor: c.text },
  disabled: { opacity: 0.4 },
}));
