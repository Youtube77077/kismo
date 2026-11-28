import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { formatCount } from '@/lib/money';
import { fixed, radius } from '@/theme';

import { Txt } from './Txt';

export function LiveBadge({ viewers, size = 'md' }: { viewers?: number; size?: 'sm' | 'md' }) {
  const reduce = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    pulse.set(
      withRepeat(
        withSequence(withTiming(0.25, { duration: 600 }), withTiming(1, { duration: 600 })),
        -1,
      ),
    );
  }, [pulse, reduce]);
  const dot = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <View
      accessible
      accessibilityLabel={viewers != null ? `Live, ${viewers} watching` : 'Live now'}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: fixed.pink,
        borderRadius: radius.pill,
        paddingHorizontal: size === 'sm' ? 8 : 10,
        paddingVertical: size === 'sm' ? 3 : 5,
      }}
    >
      <Animated.View
        style={[{ width: 6, height: 6, borderRadius: 3, backgroundColor: fixed.black }, dot]}
      />
      <Txt variant="label" color={fixed.black}>
        LIVE{viewers != null ? ` · ${formatCount(viewers)}` : ''}
      </Txt>
    </View>
  );
}
