import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius } from '@/theme';

import { Txt } from './Txt';

export function LiveBadge({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const reduce = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    pulse.value = withRepeat(
      withSequence(withTiming(0.25, { duration: 600 }), withTiming(1, { duration: 600 })),
      -1,
    );
  }, [pulse, reduce]);
  const dot = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <View
      accessible
      accessibilityLabel="Live now"
      style={[styles.badge, size === 'sm' && styles.sm]}
    >
      <Animated.View style={[styles.dot, dot]} />
      <Txt variant="label" color={colors.onPink}>
        LIVE
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.pink,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sm: { paddingHorizontal: 8, paddingVertical: 3 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.onPink },
});
