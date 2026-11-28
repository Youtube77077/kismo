import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { services } from '@/services';

export default function DemoSetup() {
  const { to, name, speed } = useLocalSearchParams<{
    to?: string;
    name?: string;
    speed?: string;
  }>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    const s = Number(speed);
    if (s >= 1 && s <= 20) services.admin.setSpeed(s);
    services.user
      .update({
        onboarded: true,
        ageConfirmed: true,
        interests: ['watches', 'sneakers', 'cards'],
        goal: 'both',
        name: name ?? 'Alex',
      })
      .then(() => setDone(true));
  }, [name, speed]);
  if (!done) return null;
  return <Redirect href={(to && to.startsWith('/') ? to : '/home') as never} />;
}
