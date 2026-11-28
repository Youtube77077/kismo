import { Heart } from 'lucide-react-native';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { fixed } from '@/theme';

type HeartItem = { id: number; x: number; color: string; size: number };

function FloatingHeart({ item, onDone }: { item: HeartItem; onDone: (id: number) => void }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(
      withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }, (done) => {
        if (done) scheduleOnRN(onDone, item.id);
      }),
    );
  }, [item.id, onDone, t]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value < 0.7 ? 1 : (1 - t.value) / 0.3,
    transform: [
      { translateY: -t.value * 220 },
      { translateX: Math.sin(t.value * 7) * 14 + item.x },
      { scale: 0.6 + Math.min(1, t.value * 4) * 0.5 },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', bottom: 0, right: 0 }, style]}>
      <Heart size={item.size} color={item.color} fill={item.color} />
    </Animated.View>
  );
}

export type FloatingHeartsHandle = { burst: (mine?: boolean) => void };

let nextId = 1;

export const FloatingHearts = forwardRef<FloatingHeartsHandle>(function FloatingHearts(_, ref) {
  const reduce = useReducedMotion();
  const [items, setItems] = useState<HeartItem[]>([]);
  const done = useCallback((id: number) => setItems((all) => all.filter((h) => h.id !== id)), []);
  useImperativeHandle(
    ref,
    () => ({
      burst: (mine = false) => {
        if (reduce) return;
        const id = nextId++;
        const colors = mine ? [fixed.pink] : [fixed.pink, fixed.lime, '#FFFFFF'];
        setItems((all) => [
          ...all.slice(-14),
          {
            id,
            x: -Math.random() * 24,
            color: colors[id % colors.length]!,
            size: mine ? 30 : 20 + (id % 3) * 4,
          },
        ]);
      },
    }),
    [reduce],
  );
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', right: 18, bottom: 0, width: 60, height: 240 }}
    >
      {items.map((h) => (
        <FloatingHeart key={h.id} item={h} onDone={done} />
      ))}
    </View>
  );
});
