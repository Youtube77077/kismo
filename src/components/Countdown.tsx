import { formatCountdown } from '@/lib/time';
import { useDraws } from '@/services';
import { colors, type TypeVariant } from '@/theme';

import { Txt } from './Txt';

export function Countdown({
  to,
  variant = 'number',
  prefix,
}: {
  to: number;
  variant?: TypeVariant;
  prefix?: string;
}) {
  const { now } = useDraws();
  const ms = to - now;
  return (
    <Txt
      variant={variant}
      color={colors.pink}
      style={{ fontVariant: ['tabular-nums'] }}
      accessibilityLabel={`${prefix ?? ''} ${formatCountdown(ms)}`}
    >
      {prefix ? `${prefix} ` : ''}
      {formatCountdown(ms)}
    </Txt>
  );
}
