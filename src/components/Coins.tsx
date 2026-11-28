import { StyleSheet, View } from 'react-native';

import { formatCoins } from '@/lib/money';
import { colors, type TypeVariant } from '@/theme';

import { Txt } from './Txt';

export function CoinGlyph({ size = 14, color = colors.text }: { size?: number; color?: string }) {
  return (
    <View
      accessibilityElementsHidden
      style={[
        styles.glyph,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: color,
          borderWidth: Math.max(1.5, size / 8),
        },
      ]}
    >
      <View
        style={{
          width: size * 0.32,
          height: size * 0.32,
          borderRadius: size,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

export function Coins({
  cents,
  variant = 'number',
  color = colors.text,
  sign,
  decimals,
}: {
  cents: number;
  variant?: TypeVariant;
  color?: string;
  sign?: boolean;
  decimals?: boolean;
}) {
  const text = formatCoins(Math.abs(cents), { forceDecimals: decimals });
  const prefix = sign ? (cents > 0 ? '+' : cents < 0 ? '−' : '') : cents < 0 ? '−' : '';
  const size =
    variant === 'display' ? 28 : variant === 'title' ? 20 : variant === 'heading' ? 16 : 13;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${prefix === '−' ? 'minus ' : ''}${text} coins`}
    >
      <CoinGlyph size={size} color={color} />
      <Txt variant={variant} color={color} style={{ fontVariant: ['tabular-nums'] }}>
        {prefix}
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  glyph: { alignItems: 'center', justifyContent: 'center' },
});
