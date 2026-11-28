import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

import { Txt } from './Txt';

export function DemoBadge({ label = 'DEMO' }: { label?: string }) {
  return (
    <View style={styles.badge} accessibilityLabel="Demo mode">
      <Txt variant="label" color={colors.muted}>
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
});
