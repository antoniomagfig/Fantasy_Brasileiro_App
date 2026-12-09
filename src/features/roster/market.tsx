import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MyLeagueDto } from '@/api/generated';
import { Chip } from '@/components/chip';
import { Spacing } from '@/constants/theme';

import { FreeAgency } from './free-agency';
import { Trades } from './trades';

/** Aba Free agency: jogadores livres e trocas da liga escolhida. */
export function Market({
  league,
  initialTab = 'fa',
}: {
  league: MyLeagueDto;
  /** Aba que abre primeiro (a notificação de troca abre em Trocas). */
  initialTab?: 'fa' | 'trades';
}) {
  const [tab, setTab] = useState<'fa' | 'trades'>(initialTab);
  return (
    <View style={styles.gap}>
      <View style={styles.tabs}>
        <Chip label="Jogadores livres" grow selected={tab === 'fa'} onPress={() => setTab('fa')} />
        <Chip label="Trocas" grow selected={tab === 'trades'} onPress={() => setTab('trades')} />
      </View>
      {tab === 'fa' ? (
        <FreeAgency leagueId={league.id} teamId={league.teamId} />
      ) : (
        <Trades leagueId={league.id} teamId={league.teamId} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  tabs: { flexDirection: 'row', gap: Spacing.two },
});
