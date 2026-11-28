import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius } from '@/theme';

type Props = {
  value: number;
  height?: number;
  color?: string;
  track?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function ProgressBar({
  value,
  height = 10,
  color = colors.lime,
  track = colors.surfaceHigh,
  style,
  accessibilityLabel,
}: Props) {
  const clamped = Math.max(0, Math.min(1, value));
  const progress = useSharedValue(clamped);
  useEffect(() => {
    progress.value = withTiming(clamped, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [clamped, progress]);
  const fill = useAnimatedStyle(() => ({
    transform: [{ scaleX: Math.max(progress.value, 0.001) }],
  }));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[styles.track, { height, borderRadius: radius.pill, backgroundColor: track }, style]}
    >
      <Animated.View
        style={[styles.fill, { backgroundColor: color, borderRadius: radius.pill }, fill]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', width: '100%' },
  fill: { ...StyleSheet.absoluteFill, transformOrigin: 'left' },
});
