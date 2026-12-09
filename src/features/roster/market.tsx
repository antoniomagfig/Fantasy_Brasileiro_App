import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Spacing } from '@/constants/theme';

import { FreeAgency } from './free-agency';
import { Trades } from './trades';
import { Transactions } from './transactions';

export type MarketTab = 'fa' | 'trades' | 'history';

/** Mercado da liga: jogadores livres, trocas e movimentações. */
export function Market({
  leagueId,
  teamId,
  initialTab = 'fa',
}: {
  leagueId: string;
  teamId: string | null;
  /** Aba que abre primeiro (a notificação de troca abre em Trocas). */
  initialTab?: MarketTab;
}) {
  const [tab, setTab] = useState<MarketTab>(initialTab);
  return (
    <View style={styles.gap}>
      <View style={styles.tabs}>
        <Chip label="Livres" grow selected={tab === 'fa'} onPress={() => setTab('fa')} />
        <Chip label="Trocas" grow selected={tab === 'trades'} onPress={() => setTab('trades')} />
        <Chip
          label="Histórico"
          grow
          selected={tab === 'history'}
          onPress={() => setTab('history')}
        />
      </View>
      {tab === 'fa' ? <FreeAgency leagueId={leagueId} teamId={teamId} /> : null}
      {tab === 'trades' ? <Trades leagueId={leagueId} teamId={teamId} /> : null}
      {tab === 'history' ? <Transactions leagueId={leagueId} teamId={teamId} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  tabs: { flexDirection: 'row', gap: Spacing.two },
});
