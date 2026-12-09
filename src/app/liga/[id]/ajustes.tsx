import { Stack, useLocalSearchParams } from 'expo-router';

import { LeagueAdmin } from '@/features/league/league-admin';

export default function LeagueAdminScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <>
      <Stack.Screen options={{ title: 'Ajustes da liga' }} />
      <LeagueAdmin key={id} leagueId={id} />
    </>
  );
}
