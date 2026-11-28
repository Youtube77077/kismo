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
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Logo } from '@/components/Logo';
import { SimulatorDriver } from '@/components/SimulatorDriver';
import { ToastHost } from '@/components/Toast';
import { ScreenTimeGuard } from '@/components/ScreenTimeGuard';
import { setDisplayCurrency } from '@/lib/money';
import { useReady, useUser } from '@/services';
import { useApp } from '@/store';
import { fixed, palettes, ThemeProvider, useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function SplashOverlay({ ready }: { ready: boolean }) {
  const [gone, setGone] = useState(false);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => {});
    scale.value = withDelay(
      350,
      withTiming(1.08, { duration: 360, easing: Easing.out(Easing.cubic) }),
    );
    opacity.value = withDelay(
      450,
      withTiming(0, { duration: 300 }, (done) => {
        if (done) scheduleOnRN(setGone, true);
      }),
    );
  }, [ready, opacity, scale]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const logo = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  if (gone) return null;
  return (
    <Animated.View
      pointerEvents={ready ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.splash, style]}
    >
      <Animated.View style={logo}>
        <Logo version="wordmark-white" height={52} />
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
  splash: {
    backgroundColor: fixed.black,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  },
});
