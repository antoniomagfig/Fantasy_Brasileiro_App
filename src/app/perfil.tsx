import { Stack } from 'expo-router';

import { Screen } from '@/components/screen';
import { Account } from '@/features/account/account';

export default function ProfileScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Sua conta' }} />
      <Screen>
        <Account />
      </Screen>
    </>
  );
}
