import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LivePager } from '@/components/LivePager';
import { goBack } from '@/components/Screen';

export default function LiveShow() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  return (
    <LivePager
      startId={id}
      topInset={insets.top}
      bottomInset={insets.bottom}
      onClose={() => goBack('/lives')}
    />
  );
}
