import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MyLeagueDto } from '@/api/generated';
import { Chip } from '@/components/chip';
import { Spacing } from '@/constants/theme';

import { FreeAgency } from './free-agency';
import { Trades } from './trades';
import { Transactions } from './transactions';

/** Aba Free agency: jogadores livres, trocas e movimentações da liga escolhida. */
export function Market({
  league,
  initialTab = 'fa',
}: {
  league: MyLeagueDto;
  /** Aba que abre primeiro (a notificação de troca abre em Trocas). */
  initialTab?: 'fa' | 'trades' | 'history';
}) {
  const [tab, setTab] = useState<'fa' | 'trades' | 'history'>(initialTab);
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
      {tab === 'fa' ? <FreeAgency leagueId={league.id} teamId={league.teamId} /> : null}
      {tab === 'trades' ? <Trades leagueId={league.id} teamId={league.teamId} /> : null}
      {tab === 'history' ? <Transactions leagueId={league.id} teamId={league.teamId} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  tabs: { flexDirection: 'row', gap: Spacing.two },
});
