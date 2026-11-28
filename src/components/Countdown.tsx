import { formatCountdown } from '@/lib/time';
import { useDraws } from '@/services';
import type { TypeVariant } from '@/theme';

import { Txt } from './Txt';

export function Countdown({
  to,
  variant = 'number',
  prefix,
  color,
}: {
  to: number;
  variant?: TypeVariant;
  prefix?: string;
  color?: string;
}) {
  const { now } = useDraws();
  const ms = to - now;
  return (
    <Txt
      variant={variant}
      tone="pink"
      color={color}
      style={{ fontVariant: ['tabular-nums'] }}
      accessibilityLabel={`${prefix ?? ''} ${formatCountdown(ms)}`}
    >
      {prefix ? `${prefix} ` : ''}
      {formatCountdown(ms)}
    </Txt>
  );
}
