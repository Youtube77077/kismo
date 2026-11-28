import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { services } from '@/services';

export default function DemoSetup() {
  const { to, name, speed, theme, seller } = useLocalSearchParams<{
    to?: string;
    name?: string;
    speed?: string;
    theme?: string;
    seller?: string;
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
      .then(async () => {
        if (seller === '1' && !services.draws.getSnapshot().creators.me) {
          await services.user.applyAsSeller({
            fullName: `${name ?? 'Alex'} Morgan`,
            tiktok: '@alexsells',
            categories: ['shoes', 'accessories'],
            about: 'Sneakers and watches.',
          });
          await services.admin.setCreatorStatus('me', 'approved');
        }
        setDone(true);
      });
  }, [name, speed, theme, seller]);
  if (!done) return null;
  return <Redirect href={(to && to.startsWith('/') ? to : '/home') as never} />;
}
