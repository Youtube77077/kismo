import { useEffect, useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { radius, makeStyles } from '@/theme';

type Props = {
  steps: number[];
  value: number;
  onChange: (v: number) => void;
  label: string;
  format: (v: number) => string;
};

export function Slider({ steps, value, onChange, label, format }: Props) {
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, steps.indexOf(value));
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const onLayout = (e: LayoutChangeEvent) => {
    const lw = e.nativeEvent.layout.width;
    setWidth(lw);
    w.set(lw);
    x.set((index / (steps.length - 1)) * lw);
  };
  const commit = (i: number) => {
    const v = steps[i];
    if (v != null && v !== value) onChange(v);
  };
  const n = steps.length;
  const snap = (px: number) => {
    'worklet';
    const ratio = Math.min(1, Math.max(0, px / Math.max(1, w.value)));
    return Math.round(ratio * (n - 1));
  };
  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      x.value = Math.min(w.value, Math.max(0, e.x));
    })
    .onUpdate((e) => {
      x.value = Math.min(w.value, Math.max(0, e.x));
      scheduleOnRN(commit, snap(e.x));
    })
    .onFinalize(() => {
      const i = snap(x.value);
      x.value = withSpring((i / (n - 1)) * w.value, { damping: 18, stiffness: 220 });
      scheduleOnRN(commit, i);
    });
  const fill = useAnimatedStyle(() => ({ width: x.value }));
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - 14 }] }));
  useEffect(() => {
    if (width) x.set(withSpring((index / (n - 1)) * width, { damping: 18, stiffness: 220 }));
  }, [index, width, n, x]);
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: format(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const next =
          e.nativeEvent.actionName === 'increment'
            ? Math.min(n - 1, index + 1)
            : Math.max(0, index - 1);
        x.set(withSpring((next / (n - 1)) * width));
        commit(next);
      }}
    >
      <GestureDetector gesture={pan}>
        <View style={styles.hit} onLayout={onLayout}>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, fill]} />
          </View>
          <View style={styles.ticks} pointerEvents="none">
            {steps.map((s) => (
              <View key={s} style={styles.tick} />
            ))}
          </View>
          <Animated.View style={[styles.thumb, thumb]} />
        </View>
      </GestureDetector>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  hit: { height: 44, justifyContent: 'center' },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: c.surfaceHigh,
    overflow: 'hidden',
  },
  fill: { height: 8, backgroundColor: c.lime },
  ticks: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 1,
  },
  tick: { width: 2, height: 14, backgroundColor: c.borderStrong, borderRadius: 1 },
  thumb: {
    position: 'absolute',
    left: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.text,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
}));
