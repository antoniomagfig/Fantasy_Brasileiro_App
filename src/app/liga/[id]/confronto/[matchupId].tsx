import { Stack, useLocalSearchParams } from 'expo-router';

import { MatchupScreen } from '@/features/league/matchup-screen';

export default function ConfrontoScreen() {
  const { id, matchupId } = useLocalSearchParams<{ id: string; matchupId: string }>();

  return (
    <>
      <Stack.Screen options={{ title: 'Confronto' }} />
      <MatchupScreen leagueId={id} matchupId={matchupId} />
    </>
  );
}
