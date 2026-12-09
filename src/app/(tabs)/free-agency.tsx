import { useLocalSearchParams } from 'expo-router';

import { Screen } from '@/components/screen';
import { MaxContentWidth } from '@/constants/theme';
import { LeaguePicker } from '@/features/league/league-picker';
import { Market } from '@/features/roster/market';

export default function FreeAgencyScreen() {
  // ?liga=<id>&aba=trocas vem da notificação de troca.
  const { liga, aba } = useLocalSearchParams<{ liga?: string; aba?: string }>();
  const initialTab = aba === 'trocas' ? 'trades' : 'fa';
  return (
    <Screen maxWidth={MaxContentWidth * 1.4}>
      <LeaguePicker key={liga ?? ''} emptyTitle="Free agency" initialLeagueId={liga}>
        {(league) => (
          <Market key={`${league.id}:${aba ?? ''}`} league={league} initialTab={initialTab} />
        )}
      </LeaguePicker>
    </Screen>
  );
}
