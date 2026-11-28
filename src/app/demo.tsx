import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { services } from '@/services';

export default function DemoSetup() {
  const { to, name } = useLocalSearchParams<{ to?: string; name?: string }>();
  const [done, setDone] = useState(false);
  useEffect(() => {
    services.user
      .update({
        onboarded: true,
        ageConfirmed: true,
        interests: ['watches', 'sneakers', 'cards'],
        goal: 'both',
        name: name ?? 'Alex',
      })
      .then(() => setDone(true));
  }, [name]);
  if (!done) return null;
  return <Redirect href={(to && to.startsWith('/') ? to : '/home') as never} />;
}
