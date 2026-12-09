import { Stack, useLocalSearchParams } from 'expo-router';

import { HUB_TABS, LeagueHub, type HubTab } from '@/features/league/league-hub';
import type { MarketTab } from '@/features/roster/market';

const MARKET_TABS: Record<string, MarketTab> = {
  livres: 'fa',
  trocas: 'trades',
  historico: 'history',
};

export default function LeagueScreen() {
  // ?aba=mercado&mercado=trocas vem da notificação de troca.
  const { id, aba, mercado } = useLocalSearchParams<{
    id: string;
    aba?: string;
    mercado?: string;
  }>();
  const initialTab = HUB_TABS.find((t) => t === aba) as HubTab | undefined;
  const initialMarketTab = mercado ? MARKET_TABS[mercado] : undefined;

  return (
    <>
      <Stack.Screen options={{ title: 'Liga' }} />
      <LeagueHub
        key={`${id}:${aba ?? ''}:${mercado ?? ''}`}
        leagueId={id}
        initialTab={initialTab}
        initialMarketTab={initialMarketTab}
      />
    </>
  );
}
