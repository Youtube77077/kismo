import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import type { ImageRef } from '@/sim/types';
import { colors } from '@/theme';

import { ItemArt } from './ItemArt';

type Props = {
  image: ImageRef | undefined;
  style?: StyleProp<ViewStyle>;
  animated?: boolean;
  label?: string;
};

export function ItemImage({ image, style, animated, label }: Props) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!animated || reduce) return;
    t.value = withRepeat(
      withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [animated, reduce, t]);
  const kb = useAnimatedStyle(() => ({
    transform: [
      { scale: 1.04 + t.value * 0.1 },
      { translateX: -8 + t.value * 16 },
      { translateY: 4 - t.value * 10 },
      { rotate: `${-1 + t.value * 2}deg` },
    ],
  }));
  const content = !image ? (
    <View style={styles.placeholder} />
  ) : image.kind === 'art' ? (
    <ItemArt art={image.art} />
  ) : (
    <Image
      source={{ uri: image.uri }}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      transition={200}
    />
  );
  return (
    <View
      style={[styles.box, style]}
      accessible={!!label}
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      <Animated.View style={[StyleSheet.absoluteFill, animated ? kb : null]}>
        {content}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: colors.surface },
  placeholder: { flex: 1, backgroundColor: colors.surfaceHigh },
});
