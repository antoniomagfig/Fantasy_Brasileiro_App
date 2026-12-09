import { Stack, useLocalSearchParams } from 'expo-router';

import { PlayerDetail } from '@/features/player/player-detail';

export default function PlayerScreen() {
  const { id, liga } = useLocalSearchParams<{ id: string; liga?: string }>();

  return (
    <>
      <Stack.Screen options={{ title: 'Jogador' }} />
      <PlayerDetail key={`${id}:${liga ?? ''}`} playerId={id} leagueId={liga} />
    </>
  );
}
