import { Stack, useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { JoinLeague } from '@/features/leagues/join-league';

/** Também abre pelo link de convite: /liga/entrar?codigo=K7QM4ZPA */
export default function JoinLeagueScreen() {
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Entrar numa liga' }} />
      <JoinLeague key={codigo ?? ''} initialCode={codigo} />
    </Screen>
  );
}
