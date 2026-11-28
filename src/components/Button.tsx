import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, space } from '@/theme';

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
  const fg =
    variant === 'primary' ? colors.onLime : variant === 'inverse' ? colors.black : colors.text;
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
        styles.base,
        { height, borderRadius: size === 'sm' ? radius.sm : radius.md },
        variant === 'primary' && styles.primary,
        variant === 'secondary' && styles.secondary,
        variant === 'inverse' && styles.inverse,
        variant === 'ghost' && styles.ghost,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.row}>
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : Icon ? (
          <Icon color={fg} size={size === 'sm' ? 16 : 20} strokeWidth={2.4} />
        ) : null}
        <Txt variant={size === 'sm' ? 'caption' : 'subheading'} color={fg} style={styles.label}>
          {loading && loadingLabel ? loadingLabel : label}
        </Txt>
      </View>
    </Tap>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: space(2) },
  row: { flexDirection: 'row', alignItems: 'center', gap: space(1) },
  primary: { backgroundColor: colors.lime },
  secondary: { borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: 'transparent' },
  inverse: { backgroundColor: colors.white },
  ghost: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.4 },
  label: { fontFamily: 'SpaceGrotesk_700Bold' },
});
