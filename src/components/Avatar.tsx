import { Image } from 'expo-image';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { avatarFor } from '@/data/avatars';
import { fixed, useTheme } from '@/theme';

import { Txt } from './Txt';

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return (
    (
      (parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '')
    ).toUpperCase() || 'K'
  );
}

function Glow({ size }: { size: number }) {
  const reduce = useReducedMotion();
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    pulse.set(
      withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [pulse, reduce]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.12 + pulse.value * 0.28,
    transform: [{ scale: 1 + pulse.value * 0.05 }],
  }));
  const outer = size + Math.max(6, size * 0.1);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: outer,
          height: outer,
          borderRadius: outer / 2,
          backgroundColor: fixed.pink,
          shadowColor: fixed.pink,
          shadowOpacity: 0.9,
          shadowRadius: size * 0.2,
          shadowOffset: { width: 0, height: 0 },
        },
        style,
      ]}
    />
  );
}

export function Avatar({
  name,
  size = 40,
  ring,
  live,
  photo,
}: {
  name: string;
  size?: number;
  ring?: boolean;
  live?: boolean;
  photo?: string | number | null;
}) {
  const { c } = useTheme();
  const source = photo ?? avatarFor(name);
  const gap = live ? Math.max(2, Math.round(size * 0.05)) : 0;
  const inner = size - gap * 2 - (live ? Math.max(2, size * 0.04) * 2 : 0);
  const face = (
    <View
      style={[
        {
          width: live ? inner : size,
          height: live ? inner : size,
          borderRadius: size,
          backgroundColor: c.surfaceHigh,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        },
        ring && !live && { borderWidth: 2, borderColor: c.text },
      ]}
    >
      {source ? (
        <Image
          source={typeof source === 'string' ? { uri: source } : source}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
        />
      ) : (
        <Txt
          variant="subheading"
          style={{
            fontSize: (live ? inner : size) * 0.38,
            lineHeight: (live ? inner : size) * 0.48,
          }}
        >
          {initials(name)}
        </Txt>
      )}
    </View>
  );
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      {live ? (
        <>
          <Glow size={size} />
          <View
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: Math.max(2, size * 0.04),
              borderColor: fixed.pink,
              backgroundColor: c.bg,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {face}
          </View>
        </>
      ) : (
        face
      )}
    </View>
  );
}
