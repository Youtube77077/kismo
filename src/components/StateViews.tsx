import type { LucideIcon } from 'lucide-react-native';
import { AlertCircle } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radius, space } from '@/theme';

import { Button } from './Button';
import { Txt } from './Txt';

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  body?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.box}>
      <View style={styles.icon}>
        <Icon color={colors.text} size={26} strokeWidth={1.8} />
      </View>
      <Txt variant="heading" align="center">
        {title}
      </Txt>
      {body ? (
        <Txt color={colors.muted} align="center">
          {body}
        </Txt>
      ) : null}
      {action && onAction ? (
        <Button
          label={action}
          onPress={onAction}
          variant="secondary"
          size="md"
          style={{ alignSelf: 'stretch', marginTop: space(1) }}
        />
      ) : null}
    </View>
  );
}

export function ErrorState({
  title,
  fix,
  onRetry,
}: {
  title: string;
  fix: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <View style={styles.icon}>
        <AlertCircle color={colors.text} size={26} strokeWidth={1.8} />
      </View>
      <Txt variant="heading" align="center">
        {title}
      </Txt>
      <Txt color={colors.muted} align="center">
        {fix}
      </Txt>
      {onRetry ? (
        <Button
          label="Try again"
          onPress={onRetry}
          variant="secondary"
          size="md"
          style={{ alignSelf: 'stretch', marginTop: space(1) }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: space(1),
    padding: space(3),
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space(1),
  },
});
