import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { makeStyles, space, useTheme } from '@/theme';

import { Tap } from './Tap';
import { Txt } from './Txt';

export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles();
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function goBack(fallback: string = '/home') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback as never);
}

export function TopBar({
  title,
  right,
  onBack,
  fallback,
}: {
  title?: string;
  right?: ReactNode;
  onBack?: () => void;
  fallback?: string;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + space(1) }]}>
      <Tap
        accessibilityLabel="Go back"
        onPress={onBack ?? (() => goBack(fallback))}
        style={styles.back}
        haptic="tap"
      >
        <ChevronLeft color={c.text} size={26} strokeWidth={2.2} />
      </Tap>
      <View style={styles.titleWrap}>
        {title ? (
          <Txt variant="subheading" numberOfLines={1} align="center">
            {title}
          </Txt>
        ) : null}
      </View>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  screen: { flex: 1, backgroundColor: c.bg },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space(1),
    paddingBottom: space(1),
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  titleWrap: { flex: 1, minWidth: 0 },
  right: { minWidth: 44, alignItems: 'flex-end', paddingRight: space(1) },
}));
