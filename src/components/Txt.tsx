import { Text, type TextProps } from 'react-native';

import { type as typeScale, useTheme, type TypeVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypeVariant;
  color?: string;
  tone?: 'text' | 'muted' | 'pink';
  align?: 'left' | 'center' | 'right';
};

export function Txt({ variant = 'body', color, tone = 'text', align, style, ...rest }: Props) {
  const { c } = useTheme();
  const resolved = color ?? (tone === 'muted' ? c.muted : tone === 'pink' ? c.pinkText : c.text);
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[typeScale[variant], { color: resolved }, align ? { textAlign: align } : null, style]}
    />
  );
}
