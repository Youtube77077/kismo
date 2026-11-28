import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LivePager } from '@/components/LivePager';

export default function LivesTab() {
  const insets = useSafeAreaInsets();
  return <LivePager topInset={insets.top} bottomInset={0} />;
}
