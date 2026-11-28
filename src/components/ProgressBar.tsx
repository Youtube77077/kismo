import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { radius, useTheme } from '@/theme';

type Props = {
  value: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function ProgressBar({ value, height = 10, style, accessibilityLabel }: Props) {
  const { c } = useTheme();
  const clamped = Math.max(0, Math.min(1, value));
  const progress = useSharedValue(clamped);
  useEffect(() => {
    progress.set(withTiming(clamped, { duration: 420, easing: Easing.out(Easing.cubic) }));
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
      style={[
        {
          overflow: 'hidden',
          width: '100%',
          height,
          borderRadius: radius.pill,
          backgroundColor: c.track,
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transformOrigin: 'left', backgroundColor: c.lime, borderRadius: radius.pill },
          fill,
        ]}
      />
    </View>
  );
}
