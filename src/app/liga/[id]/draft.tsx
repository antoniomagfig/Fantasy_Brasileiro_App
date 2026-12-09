import { Stack, useLocalSearchParams } from 'expo-router';

import { DraftRoom } from '@/features/draft/draft-room';

export default function DraftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <>
      <Stack.Screen options={{ title: 'Sala do draft' }} />
      <DraftRoom leagueId={id} />
    </>
  );
}
