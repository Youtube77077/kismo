import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { haptics } from '@/lib/haptics';
import { createRng } from '@/lib/rng';
import { fixed, fonts } from '@/theme';

import { Txt } from './Txt';

type Props = {
  total: number;
  winner: number;
  durationMs: number;
  seed: string;
  holderOf: (ticket: number) => string | undefined;
};

/** Ticket numbers flip by, slowing down, then settle on the winning ticket. */
export function PickTicker({ total, winner, durationMs, seed, holderOf }: Props) {
  const [shown, setShown] = useState(1);
  const [done, setDone] = useState(false);
  const [budgetMs] = useState(durationMs);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const rng = createRng(seed.split('').reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 3));
    const budget = Math.max(1200, budgetMs * 0.85);
    const start = Date.now();
    const step = () => {
      const elapsed = Date.now() - start;
      if (elapsed >= budget || total <= 1) {
        setShown(winner);
        setDone(true);
        haptics.medium();
        return;
      }
      const progress = elapsed / budget;
      setShown(rng.int(1, Math.max(1, total)));
      haptics.tap();
      timer.current = setTimeout(step, 60 + progress * progress * 380);
    };
    step();
    return () => clearTimeout(timer.current);
  }, [budgetMs, seed, total, winner]);

  const owner = holderOf(shown);
  return (
    <View style={{ alignItems: 'center', gap: 4 }} accessibilityLiveRegion="polite">
      <Txt
        color={done ? fixed.lime : fixed.white}
        style={{
          fontFamily: fonts.bold,
          fontSize: 48,
          lineHeight: 56,
          fontVariant: ['tabular-nums'],
        }}
      >
        #{shown}
      </Txt>
      <Txt variant="caption" color="rgba(255,255,255,0.75)" numberOfLines={1}>
        {done ? `${owner === 'me' ? 'You' : (owner ?? 'Someone')} won` : (owner ?? ' ')}
      </Txt>
    </View>
  );
}
