import { router } from 'expo-router';
import { Coffee } from 'lucide-react-native';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { dayIndex } from '@/store';
import { services, useDraws, useUser } from '@/services';
import { makeStyles, radius, space, useTheme } from '@/theme';

import { Button } from './Button';
import { Txt } from './Txt';

const STEP = 15;

export function ScreenTimeGuard() {
  const user = useUser();
  const { now } = useDraws();
  const s = useStyles();
  const { c } = useTheme();
  useEffect(() => {
    const id = setInterval(() => {
      if (AppState.currentState === 'active') services.user.trackUsage(STEP);
    }, STEP * 1000);
    return () => clearInterval(id);
  }, []);

  const limit = user.saferPlay.screenMinutes;
  const today = user.usage.day === dayIndex(now) ? user.usage.seconds : 0;
  if (!user.onboarded || limit == null || today < limit * 60) return null;
  return (
    <Animated.View entering={FadeIn.duration(250)} style={s.overlay} accessibilityViewIsModal>
      <View style={s.card}>
        <View style={s.icon}>
          <Coffee size={30} color={c.text} />
        </View>
        <Txt variant="title" align="center">
          That’s your time for today
        </Txt>
        <Txt tone="muted" align="center">
          You set a {limit}-minute daily limit. See you tomorrow!
        </Txt>
        <Button
          label="Change my limit"
          variant="secondary"
          onPress={() => router.push('/safer-play')}
        />
      </View>
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space(3),
    zIndex: 1500,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    gap: space(2),
    alignItems: 'stretch',
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: space(3),
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: c.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
}));
