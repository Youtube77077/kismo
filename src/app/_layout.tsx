import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavThemeProvider,
  type ErrorBoundaryProps,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type ImageStyle } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { SimulatorDriver } from '@/components/SimulatorDriver';
import { haptics } from '@/lib/haptics';
import { ToastHost } from '@/components/Toast';
import { WinCelebrationHost } from '@/components/WinCelebration';
import { ScreenTimeGuard } from '@/components/ScreenTimeGuard';
import { setDisplayCurrency } from '@/lib/money';
import { useReady, useUser } from '@/services';
import { useApp } from '@/store';
import { fixed, palettes, ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const LETTERS = [
  { key: 'k', src: require('@assets/brand/letters/k.png'), x: 1, w: 199 },
  { key: 'i', src: require('@assets/brand/letters/i.png'), x: 211, w: 94 },
  { key: 's', src: require('@assets/brand/letters/s.png'), x: 317, w: 180 },
  { key: 'm', src: require('@assets/brand/letters/m.png'), x: 508, w: 241 },
  { key: 'o', src: require('@assets/brand/letters/o.png'), x: 761, w: 207 },
];
const WORD_W = 968;
const WORD_H = 248;
const SPLASH_W = 220;
const SCALE = SPLASH_W / WORD_W;
const FRAME = 1 / 30;
const INTRO_S = 1.6;
const BLUR_SAMPLES = [0, 0.008, 0.016, 0.024];
const BLUR_OPACITY = [1, 0.32, 0.2, 0.1];
let splashShown = false;

function selectorAmount(time: number, index: number) {
  'worklet';
  const freq = 2;
  const decay = 9;
  const duration = 0.1;
  const t = time - index * FRAME;
  if (t < duration) return 100 * (1 - Math.min(1, Math.max(0, t / duration)));
  const amp = -100 / duration;
  const w = freq * Math.PI * 2;
  return (amp * Math.sin((t - duration) * w)) / Math.exp(decay * (t - duration)) / w;
}

function scaleWobble(time: number, index: number) {
  'worklet';
  const t = time - 0.06 * index;
  if (t < 0) return 0;
  return (50 * Math.cos(2 * t * 2 * Math.PI)) / Math.exp(8 * t);
}

function Letter({
  src,
  x,
  w,
  index,
  time,
}: {
  src: number;
  x: number;
  w: number;
  index: number;
  time: SharedValue<number>;
}) {
  const frame = {
    position: 'absolute' as const,
    left: x * SCALE,
    top: 0,
    width: w * SCALE,
    height: WORD_H * SCALE,
  };
  return (
    <>
      {BLUR_SAMPLES.map((lag, k) => (
        <LetterSample
          key={lag}
          src={src}
          frame={frame}
          index={index}
          time={time}
          lag={lag}
          weight={BLUR_OPACITY[k]!}
        />
      ))}
    </>
  );
}

function LetterSample({
  src,
  frame,
  index,
  time,
  lag,
  weight,
}: {
  src: number;
  frame: ImageStyle;
  index: number;
  time: SharedValue<number>;
  lag: number;
  weight: number;
}) {
  const style = useAnimatedStyle(() => {
    const t = time.value - lag;
    const a = selectorAmount(t, index) / 100;
    const grow = Math.max(0, 1 - a);
    const scale = grow * (1 + scaleWobble(t, index) / 100);
    let opacity = Math.min(1, grow * 1.5);
    if (lag > 0) {
      const moving = Math.abs(selectorAmount(time.value, index) - selectorAmount(t, index));
      opacity *= weight * Math.min(1, moving / 6);
    }
    return {
      opacity,
      transform: [{ translateY: a * WORD_H * SCALE * 0.6 }, { scale }],
    };
  });
  return <Animated.Image source={src} resizeMode="contain" style={[frame, style]} />;
}

function SplashOverlay({ ready }: { ready: boolean }) {
  const reduce = useReducedMotion();
  const [gone, setGone] = useState(splashShown);
  const [introDone, setIntroDone] = useState(splashShown);
  const overlay = useSharedValue(1);
  const exit = useSharedValue(0);
  const time = useSharedValue(0);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    if (splashShown) return;
    if (reduce) time.set(INTRO_S);
    else time.set(withTiming(INTRO_S, { duration: INTRO_S * 1000, easing: Easing.linear }));
    const total = reduce ? 300 : 1300;
    const h = reduce ? undefined : setTimeout(() => haptics.light(), 260);
    const t = setTimeout(() => setIntroDone(true), total);
    return () => {
      if (h) clearTimeout(h);
      clearTimeout(t);
    };
  }, [reduce, time]);

  useEffect(() => {
    if (!ready || !introDone || gone) return;
    splashShown = true;
    exit.set(withTiming(1, { duration: 380, easing: Easing.in(Easing.cubic) }));
    overlay.set(
      withDelay(
        60,
        withTiming(0, { duration: 320 }, (done) => {
          if (done) scheduleOnRN(setGone, true);
        }),
      ),
    );
  }, [ready, introDone, gone, exit, overlay]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlay.value }));
  const group = useAnimatedStyle(() => ({ transform: [{ scale: 1 + exit.value * 0.12 }] }));

  if (gone) return null;
  return (
    <Animated.View
      pointerEvents={ready && introDone ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.splash, overlayStyle]}
    >
      <Animated.View
        accessibilityLabel="Kismo"
        accessible
        style={[{ width: SPLASH_W, height: WORD_H * SCALE }, group]}
      >
        {LETTERS.map((l, i) => (
          <Letter key={l.key} src={l.src} x={l.x} w={l.w} index={i} time={time} />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

function Shell({ ready }: { ready: boolean }) {
  const { scheme, c } = useTheme();
  const base = scheme === 'light' ? DefaultTheme : DarkTheme;
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: c.bg,
      card: c.bg,
      text: c.text,
      border: c.border,
      primary: c.text,
    },
  };
  return (
    <NavThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'light' ? 'dark' : 'light'} />
      <View style={[styles.root, { backgroundColor: c.bg }]}>
        {ready ? (
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.bg },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="index" options={{ animation: 'none' }} />
            <Stack.Screen
              name="onboarding"
              options={{ animation: 'fade', gestureEnabled: false }}
            />
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen
              name="live/[id]"
              options={{
                animation: 'fade_from_bottom',
                contentStyle: { backgroundColor: fixed.black },
              }}
            />
            <Stack.Screen
              name="create"
              options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
            />
          </Stack>
        ) : null}
        <SimulatorDriver />
        {ready ? <ScreenTimeGuard /> : null}
        <ToastHost />
        {ready ? <WinCelebrationHost /> : null}
        <SplashOverlay ready={ready} />
      </View>
    </NavThemeProvider>
  );
}

function Themed({ ready }: { ready: boolean }) {
  const user = useUser();
  setDisplayCurrency(user.currency ?? 'EUR');
  return (
    <ThemeProvider appearance={user.appearance ?? 'dark'}>
      <Shell key={user.currency} ready={ready} />
    </ThemeProvider>
  );
}

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={styles.errorWrap}>
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorBody}>
        This screen hit a problem. Your tickets and balance are safe.
      </Text>
      <Text style={styles.errorCode} selectable numberOfLines={4}>
        {error.message}
      </Text>
      <Pressable accessibilityRole="button" onPress={retry} style={styles.errorBtn}>
        <Text style={styles.errorBtnText}>Try again</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    'TommySoft-Regular': require('@assets/fonts/TommySoft-Regular.otf'),
    'TommySoft-Bold': require('@assets/fonts/TommySoft-Bold.otf'),
  });
  const hydrated = useReady();
  useEffect(() => {
    const t = setTimeout(() => {
      if (!useApp.getState().hydrated) useApp.getState().setHydrated();
    }, 2500);
    return () => clearTimeout(t);
  }, []);
  const ready = (fontsLoaded || !!fontError) && hydrated;

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <Themed ready={ready} />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palettes.dark.bg },
  errorWrap: {
    flex: 1,
    backgroundColor: fixed.black,
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  errorTitle: { color: fixed.white, fontSize: 24, fontWeight: '700' },
  errorBody: { color: 'rgba(255,255,255,0.75)', fontSize: 15, lineHeight: 21 },
  errorCode: { color: 'rgba(255,255,255,0.5)', fontSize: 12 },
  errorBtn: {
    marginTop: 12,
    height: 52,
    borderRadius: 26,
    backgroundColor: fixed.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBtnText: { color: fixed.black, fontSize: 16, fontWeight: '700' },
  splash: {
    backgroundColor: fixed.black,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  },
});
