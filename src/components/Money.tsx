import { formatMoney } from '@/lib/money';
import type { TypeVariant } from '@/theme';

import { Txt } from './Txt';

export function Money({
  cents,
  variant = 'number',
  color,
  tone,
  sign,
  decimals,
}: {
  cents: number;
  variant?: TypeVariant;
  color?: string;
  tone?: 'text' | 'muted' | 'pink';
  sign?: boolean;
  decimals?: boolean;
}) {
  const text = formatMoney(Math.abs(cents), { forceDecimals: decimals ?? cents % 100 !== 0 });
  const prefix = sign ? (cents > 0 ? '+' : cents < 0 ? '−' : '') : cents < 0 ? '−' : '';
  return (
    <Txt variant={variant} color={color} tone={tone} style={{ fontVariant: ['tabular-nums'] }}>
      {prefix}
      {text}
    </Txt>
  );
}
