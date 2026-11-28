import { Timer } from 'lucide-react-native';
import { View } from 'react-native';

import { formatCountdown } from '@/lib/time';
import { useDraws } from '@/services';
import { deadlineOf } from '@/sim/engine';
import type { Draw } from '@/sim/types';
import { fonts, radius, useTheme } from '@/theme';

import { Txt } from './Txt';

export const URGENT_RED = '#FF3B3B';

export function SaleTimer({ draw, onMedia }: { draw: Draw; onMedia?: boolean }) {
  const { now } = useDraws();
  const { c } = useTheme();
  if (draw.status !== 'live' || !draw.timer) return null;
  const ms = deadlineOf(draw) - now;
  const secs = Math.max(0, Math.ceil(ms / 1000));
  const urgent = secs <= 10;
  if (draw.timer.kind === 'quiet' && !urgent) return null;
  const base = onMedia ? '#FFFFFF' : c.text;
  const color = urgent && secs % 2 === 0 ? URGENT_RED : base;
  const label =
    draw.timer.kind === 'quiet'
      ? `Closing in ${secs}s unless someone buys`
      : urgent
        ? `Last ${secs} seconds to buy`
        : `Sales close in ${formatCountdown(ms)}`;
  return (
    <View
      accessible
      accessibilityLiveRegion={urgent ? 'assertive' : 'none'}
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        alignSelf: 'flex-start',
        borderRadius: radius.pill,
        paddingHorizontal: 8,
        height: 22,
        borderWidth: 1,
        borderColor: urgent ? color : onMedia ? 'rgba(255,255,255,0.35)' : c.borderStrong,
        backgroundColor: onMedia ? 'rgba(11,11,11,0.55)' : 'transparent',
      }}
    >
      <Timer size={12} color={color} strokeWidth={2.4} />
      <Txt
        variant="label"
        color={color}
        style={{ fontFamily: fonts.bold, fontVariant: ['tabular-nums'], letterSpacing: 0.4 }}
      >
        {draw.timer.kind === 'quiet'
          ? `0:${secs.toString().padStart(2, '0')}`
          : formatCountdown(ms)}
      </Txt>
    </View>
  );
}
