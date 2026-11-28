import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { services } from '@/services';

export default function DemoSetup() {
  const { to, name, speed, theme } = useLocalSearchParams<{
    to?: string;
    name?: string;
    speed?: string;
    theme?: string;
  }>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    const s = Number(speed);
    if (s >= 1 && s <= 20) services.admin.setSpeed(s);
    services.user
      .update({
        ...(theme === 'light' || theme === 'dark' ? { appearance: theme } : {}),
        onboarded: true,
        ageConfirmed: true,
        interests: ['shoes', 'accessories', 'collectibles', 'music'],
        name: name ?? 'Alex',
      })
      .then(() => setDone(true));
  }, [name, speed, theme]);
  if (!done) return null;
  return <Redirect href={(to && to.startsWith('/') ? to : '/home') as never} />;
}
