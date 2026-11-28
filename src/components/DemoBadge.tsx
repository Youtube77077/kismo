import { View } from 'react-native';

import { radius, useTheme } from '@/theme';

import { Txt } from './Txt';

export function DemoBadge({ label = 'DEMO' }: { label?: string }) {
  const { c } = useTheme();
  return (
    <View
      accessibilityLabel="Demo mode"
      style={{
        borderWidth: 1,
        borderColor: c.borderStrong,
        borderRadius: radius.pill,
        paddingHorizontal: 8,
        paddingVertical: 2,
      }}
    >
      <Txt variant="label" tone="muted">
        {label}
      </Txt>
    </View>
  );
}
