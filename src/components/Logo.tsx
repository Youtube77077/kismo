import { Image } from 'expo-image';
import { View } from 'react-native';

import { fixed, useTheme } from '@/theme';

const sources = {
  'wordmark-white': require('@assets/brand/wordmark-white.png'),
  'wordmark-black': require('@assets/brand/wordmark-black.png'),
  'mark-white': require('@assets/brand/mark-white.png'),
} as const;

const ratios = {
  'wordmark-white': 968 / 248,
  'wordmark-black': 990 / 253,
  'mark-white': 466 / 582,
} as const;

type Version = keyof typeof sources | 'wordmark' | 'mark';

export function Logo({
  version = 'wordmark',
  height = 24,
}: {
  version?: Version;
  height?: number;
}) {
  const { scheme } = useTheme();
  if (version === 'mark' && scheme === 'light') {
    const size = height * 1.5;
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.24,
          backgroundColor: fixed.black,
          alignItems: 'center',
          justifyContent: 'center',
        }}
        accessible
        accessibilityLabel="Kismo"
      >
        <Image
          source={sources['mark-white']}
          style={{ height: height * 0.75, width: height * 0.75 * ratios['mark-white'] }}
          contentFit="contain"
        />
      </View>
    );
  }
  const v: keyof typeof sources =
    version === 'wordmark'
      ? scheme === 'light'
        ? 'wordmark-black'
        : 'wordmark-white'
      : version === 'mark'
        ? 'mark-white'
        : version;
  return (
    <Image
      source={sources[v]}
      style={{ height, width: height * ratios[v] }}
      contentFit="contain"
      accessibilityLabel="Kismo"
      accessible
    />
  );
}
