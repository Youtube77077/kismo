import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
  useFonts,
} from '@expo-google-fonts/space-grotesk';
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

import { Logo } from '@/components/Logo';
import { SimulatorDriver } from '@/components/SimulatorDriver';
import { haptics } from '@/lib/haptics';
import { ToastHost } from '@/components/Toast';
import { ScreenTimeGuard } from '@/components/ScreenTimeGuard';
import { setDisplayCurrency } from '@/lib/money';
import { useReady, useUser } from '@/services';
import { useApp } from '@/store';
import { fixed, palettes, ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function SplashOverlay({ ready }: { ready: boolean }) {
  const reduce = useReducedMotion();
  const [gone, setGone] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const overlay = useSharedValue(1);
  const mark = useSharedValue(0);
  const ring = useSharedValue(0);
  const word = useSharedValue(0);
  const exit = useSharedValue(0);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    if (reduce) {
      mark.set(withTiming(1, { duration: 200 }));
      word.set(withTiming(1, { duration: 200 }));
      const t = setTimeout(() => setIntroDone(true), 400);
      return () => clearTimeout(t);
    }
    mark.set(withSpring(1, { damping: 9, stiffness: 180, mass: 0.8 }));
    ring.set(withDelay(180, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) })));
    word.set(withDelay(520, withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) })));
    const h = setTimeout(() => haptics.light(), 120);
    const t = setTimeout(() => setIntroDone(true), 1250);
    return () => {
      clearTimeout(h);
      clearTimeout(t);
    };
  }, [mark, ring, word, reduce]);

  useEffect(() => {
    if (!ready || !introDone) return;
    exit.set(withTiming(1, { duration: 360, easing: Easing.in(Easing.cubic) }));
    overlay.set(
      withDelay(
        80,
        withTiming(0, { duration: 320 }, (done) => {
          if (done) scheduleOnRN(setGone, true);
        }),
      ),
    );
  }, [ready, introDone, exit, overlay]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlay.value }));
  const group = useAnimatedStyle(() => ({ transform: [{ scale: 1 + exit.value * 0.18 }] }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, mark.value * 1.6),
    transform: [{ scale: 0.25 + mark.value * 0.75 }, { rotate: `${(1 - mark.value) * -14}deg` }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: (1 - ring.value) * 0.8,
    transform: [{ scale: 0.6 + ring.value * 1.9 }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.value,
    transform: [{ translateY: (1 - word.value) * 14 }],
  }));

  if (gone) return null;
  return (
    <Animated.View
      pointerEvents={ready && introDone ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.splash, overlayStyle]}
    >
      <Animated.View style={[styles.splashGroup, group]}>
        <View style={styles.markWrap}>
          <Animated.View style={[styles.ring, ringStyle]} />
          <Animated.View style={markStyle}>
            <Logo version="mark-white" height={86} />
          </Animated.View>
        </View>
        <Animated.View style={wordStyle}>
          <Logo version="wordmark-white" height={30} />
        </Animated.View>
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
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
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
  splashGroup: { alignItems: 'center', gap: 22 },
  markWrap: { width: 140, height: 140, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 6,
    borderColor: fixed.lime,
  },
  splash: {
    backgroundColor: fixed.black,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  },
});
