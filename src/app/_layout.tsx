import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { SimulatorDriver } from '@/components/SimulatorDriver';
import { haptics } from '@/lib/haptics';
import { ToastHost } from '@/components/Toast';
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
const STEP_MS = 120;
let splashShown = false;

function Letter({
  src,
  x,
  w,
  index,
  reduce,
}: {
  src: number;
  x: number;
  w: number;
  index: number;
  reduce: boolean;
}) {
  const t = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    t.set(withDelay(index * STEP_MS, withSpring(1, { damping: 11, stiffness: 220, mass: 0.6 })));
  }, [t, index, reduce]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, t.value * 2),
    transform: [{ translateY: (1 - t.value) * 22 }, { scale: 0.4 + t.value * 0.6 }],
  }));
  return (
    <Animated.Image
      source={src}
      resizeMode="contain"
      style={[
        { position: 'absolute', left: x * SCALE, top: 0, width: w * SCALE, height: WORD_H * SCALE },
        style,
      ]}
    />
  );
}

function SplashOverlay({ ready }: { ready: boolean }) {
  const reduce = useReducedMotion();
  const [gone, setGone] = useState(splashShown);
  const [introDone, setIntroDone] = useState(splashShown);
  const overlay = useSharedValue(1);
  const exit = useSharedValue(0);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    if (splashShown) return;
    const total = reduce ? 300 : LETTERS.length * STEP_MS + 520;
    const h = reduce ? undefined : setTimeout(() => haptics.light(), LETTERS.length * STEP_MS);
    const t = setTimeout(() => setIntroDone(true), total);
    return () => {
      if (h) clearTimeout(h);
      clearTimeout(t);
    };
  }, [reduce]);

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
          <Letter key={l.key} src={l.src} x={l.x} w={l.w} index={i} reduce={reduce} />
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
  splash: {
    backgroundColor: fixed.black,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  },
});
