import { Stack } from 'expo-router';

import { Screen } from '@/components/screen';
import { CreateLeague } from '@/features/leagues/create-league';

export default function NewLeagueScreen() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Criar liga' }} />
      <CreateLeague />
    </Screen>
  );
}
