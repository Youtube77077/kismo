import { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius, space } from '@/theme';

export function Skeleton({
  width = '100%',
  height = 16,
  r = radius.sm,
  style,
}: {
  width?: DimensionValue;
  height?: DimensionValue;
  r?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduce = useReducedMotion();
  const o = useSharedValue(0.5);
  useEffect(() => {
    if (!reduce) o.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, [o, reduce]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      style={[{ width, height, borderRadius: r, backgroundColor: colors.surfaceHigh }, anim, style]}
    />
  );
}

export function DrawCardSkeleton() {
  return (
    <View
      accessibilityLabel="Loading draws"
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: space(1.5),
        gap: space(1.5),
      }}
    >
      <Skeleton height={190} r={radius.md} />
      <Skeleton width="70%" height={20} />
      <Skeleton width="45%" height={14} />
      <Skeleton height={10} r={radius.pill} />
    </View>
  );
}
