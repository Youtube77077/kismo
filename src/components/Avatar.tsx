import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

import { Txt } from './Txt';

const tones = ['#2A2A2A', '#303030', '#262626', '#363636', '#2D2D2D'];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (
    (
      (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')
    ).toUpperCase() || 'K'
  );
}

export function Avatar({ name, size = 40, ring }: { name: string; size?: number; ring?: boolean }) {
  const tone = tones[name.length % tones.length];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.base,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: tone },
        ring && { borderWidth: 2, borderColor: colors.text },
      ]}
    >
      <Txt variant="subheading" style={{ fontSize: size * 0.38, lineHeight: size * 0.46 }}>
        {initials(name)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
