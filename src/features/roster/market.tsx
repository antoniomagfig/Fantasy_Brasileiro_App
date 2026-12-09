import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SegmentedControl } from '@/components/segmented-control';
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
      <SegmentedControl
        options={[
          { value: 'fa', label: 'Livres' },
          { value: 'trades', label: 'Trocas' },
          { value: 'history', label: 'Histórico' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'fa' ? <FreeAgency leagueId={leagueId} teamId={teamId} /> : null}
      {tab === 'trades' ? <Trades leagueId={leagueId} teamId={teamId} /> : null}
      {tab === 'history' ? <Transactions leagueId={leagueId} teamId={teamId} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
});
