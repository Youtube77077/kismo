import { memo, useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { createRng } from '@/lib/rng';
import { fixed } from '@/theme';

const PALETTE = [fixed.lime, fixed.pink, '#FFFFFF', fixed.lime, fixed.pink, fixed.black];

type Piece = {
  x: number;
  delay: number;
  drift: number;
  spin: number;
  size: number;
  color: string;
  round: boolean;
  duration: number;
};

const Particle = memo(function Particle({ p, height }: { p: Piece; height: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      p.delay,
      withTiming(1, { duration: p.duration, easing: Easing.out(Easing.quad) }),
    );
  }, [p, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [
      { translateX: p.x + Math.sin(t.value * 6) * p.drift },
      { translateY: -40 + t.value * (height + 80) },
      { rotate: `${t.value * p.spin}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        styles.piece,
        {
          width: p.size,
          height: p.round ? p.size : p.size * 0.45,
          borderRadius: p.round ? p.size : 2,
          backgroundColor: p.color,
        },
        style,
      ]}
    />
  );
});

export function Confetti({ count = 70, burstKey }: { count?: number; burstKey: string | number }) {
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const pieces = useMemo<Piece[]>(() => {
    const seed = String(burstKey)
      .split('')
      .reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rng = createRng(seed);
    return Array.from({ length: count }, (_, i) => ({
      x: rng.next() * width,
      delay: rng.next() * 500,
      drift: 10 + rng.next() * 30,
      spin: (rng.next() - 0.5) * 900,
      size: 7 + rng.next() * 8,
      color: PALETTE[i % PALETTE.length]!,
      round: rng.next() < 0.3,
      duration: 1800 + rng.next() * 1400,
    }));
  }, [burstKey, count, width]);
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Particle key={`${burstKey}-${i}`} p={p} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: 0, left: 0 },
});
