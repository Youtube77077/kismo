import { Redirect } from 'expo-router';

import { hottestLiveDraw } from '@/components/TabBar';

export default function Hottest() {
  const draw = hottestLiveDraw();
  return <Redirect href={draw ? `/draw/${draw.id}` : '/home'} />;
}
