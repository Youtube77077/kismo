import { Redirect } from 'expo-router';

import { useUser } from '@/services';

export default function Index() {
  const user = useUser();
  return <Redirect href={user.onboarded ? '/home' : '/onboarding'} />;
}
