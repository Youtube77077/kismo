import { useEffect } from 'react';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { radius, space, useTheme } from '@/theme';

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
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const o = useSharedValue(0.5);
  useEffect(() => {
    if (!reduce) o.set(withRepeat(withTiming(1, { duration: 700 }), -1, true));
  }, [o, reduce]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      style={[{ width, height, borderRadius: r, backgroundColor: c.surfaceHigh }, anim, style]}
    />
  );
}

export function TileSkeleton() {
  return (
    <View accessibilityLabel="Loading" style={{ flex: 1, gap: space(1) }}>
      <Skeleton height={210} r={radius.md} />
      <Skeleton width="70%" height={14} />
      <Skeleton width="40%" height={12} />
    </View>
  );
}
