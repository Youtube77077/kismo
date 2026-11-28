import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '@/lib/haptics';
import { createRng } from '@/lib/rng';
import { fonts, radius, space, makeStyles, useTheme } from '@/theme';

import { Txt } from './Txt';

const ITEM = 96;

export function DrawReel({
  total,
  winner,
  durationMs,
  seed,
  onLanded,
}: {
  total: number;
  winner: number;
  durationMs: number;
  seed: string;
  onLanded?: () => void;
}) {
  const { c } = useTheme();
  const styles = useStyles();
  const reduce = useReducedMotion();
  const numbers = useMemo(() => {
    const rng = createRng(seed.split('').reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 5381));
    const list = Array.from({ length: 46 }, () => rng.int(1, Math.max(1, total)));
    list.push(winner);
    list.push(rng.int(1, Math.max(1, total)));
    return list;
  }, [seed, total, winner]);
  const target = (numbers.length - 2) * ITEM;
  const y = useSharedValue(0);
  useEffect(() => {
    const duration = reduce ? 300 : Math.max(1200, durationMs);
    y.set(
      withTiming(target, { duration, easing: Easing.bezier(0.12, 0.8, 0.18, 1) }, (done) => {
        if (done) {
          scheduleOnRN(haptics.success);
          if (onLanded) scheduleOnRN(onLanded);
        }
      }),
    );
  }, [durationMs, onLanded, reduce, target, y]);
  const reel = useAnimatedStyle(() => ({ transform: [{ translateY: -y.value + ITEM }] }));

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityLabel="Drawing the winning ticket"
      accessibilityLiveRegion="polite"
    >
      <Txt variant="label" color={c.muted} align="center">
        DRAWING FROM {total} TICKETS
      </Txt>
      <View style={styles.window}>
        <Animated.View style={reel}>
          {numbers.map((n, i) => (
            <View key={i} style={styles.item}>
              <Txt style={styles.number}>#{n}</Txt>
            </View>
          ))}
        </Animated.View>
        <View pointerEvents="none" style={[styles.fade, styles.fadeTop]} />
        <View pointerEvents="none" style={[styles.fade, styles.fadeBottom]} />
        <View pointerEvents="none" style={styles.marker} />
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { gap: space(1.5), alignItems: 'stretch', width: '100%' },
  window: {
    height: ITEM * 3,
    overflow: 'hidden',
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
  },
  item: { height: ITEM, alignItems: 'center', justifyContent: 'center' },
  number: {
    fontFamily: fonts.bold,
    fontSize: 64,
    lineHeight: 72,
    color: c.text,
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: ITEM,
    backgroundColor: c.surface,
    opacity: 0.72,
  },
  fadeTop: { top: 0 },
  fadeBottom: { bottom: 0 },
  marker: {
    position: 'absolute',
    left: space(1),
    right: space(1),
    top: ITEM,
    height: ITEM,
    borderRadius: radius.md,
    borderWidth: 3,
    borderColor: c.lime,
  },
}));
