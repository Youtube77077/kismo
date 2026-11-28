import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Txt } from './Txt';

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (
    (
      (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')
    ).toUpperCase() || 'K'
  );
}

export function Avatar({ name, size = 40, ring }: { name: string; size?: number; ring?: boolean }) {
  const { c } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: c.surfaceHigh,
          alignItems: 'center',
          justifyContent: 'center',
        },
        ring && { borderWidth: 2, borderColor: c.text },
      ]}
    >
      <Txt variant="subheading" style={{ fontSize: size * 0.38, lineHeight: size * 0.46 }}>
        {initials(name)}
      </Txt>
    </View>
  );
}
