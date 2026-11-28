import { Image } from 'expo-image';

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

export function Logo({
  version = 'wordmark-white',
  height = 24,
}: {
  version?: keyof typeof sources;
  height?: number;
}) {
  return (
    <Image
      source={sources[version]}
      style={{ height, width: height * ratios[version] }}
      contentFit="contain"
      accessibilityLabel="Kismo"
      accessible
    />
  );
}
