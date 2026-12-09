import { Stack, useLocalSearchParams } from 'expo-router';

import { HUB_TABS, LeagueHub, type HubTab } from '@/features/league/league-hub';

export default function LeagueScreen() {
  const { id, aba } = useLocalSearchParams<{ id: string; aba?: string }>();
  const initialTab = HUB_TABS.find((t) => t === aba) as HubTab | undefined;

  return (
    <>
      <Stack.Screen options={{ title: 'Liga' }} />
      <LeagueHub key={id} leagueId={id} initialTab={initialTab} />
    </>
  );
}
