import type { LucideIcon } from 'lucide-react-native';
import { AlertCircle } from 'lucide-react-native';
import { View } from 'react-native';

import { makeStyles, radius, space, useTheme } from '@/theme';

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
  const { c } = useTheme();
  const s = useStyles();
  return (
    <View style={s.box}>
      <View style={s.icon}>
        <Icon color={c.text} size={26} strokeWidth={1.8} />
      </View>
      <Txt variant="heading" align="center">
        {title}
      </Txt>
      {body ? (
        <Txt tone="muted" align="center">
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
  const { c } = useTheme();
  const s = useStyles();
  return (
    <View style={s.box} accessibilityRole="alert">
      <View style={s.icon}>
        <AlertCircle color={c.text} size={26} strokeWidth={1.8} />
      </View>
      <Txt variant="heading" align="center">
        {title}
      </Txt>
      <Txt tone="muted" align="center">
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

const useStyles = makeStyles((c) => ({
  box: {
    alignItems: 'center',
    gap: space(1),
    padding: space(3),
    borderRadius: radius.lg,
    backgroundColor: c.surface,
  },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space(1),
  },
}));
