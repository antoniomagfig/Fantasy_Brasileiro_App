import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { LeagueDto } from '@/api/generated';
import { SegmentedControl } from '@/components/segmented-control';
import { Spacing } from '@/constants/theme';

import { Playoffs } from './playoffs';
import { Standings } from './standings';
import { useApi } from './use-api';
import { useLeagueLive } from './use-league-events';

type TableView = 'classificacao' | 'mata-mata';

/**
 * Classificação da fase de liga e chave do mata-mata. Abre no mata-mata
 * quando ele já começou.
 */
export function LeagueTable({
  leagueId,
  myTeamId,
  status,
}: {
  leagueId: string;
  myTeamId: string | null;
  status: LeagueDto['status'];
}) {
  const { roundTick } = useLeagueLive();
  const inPlayoffs = status === 'playoffs' || status === 'finished';
  const [view, setView] = useState<TableView>(inPlayoffs ? 'mata-mata' : 'classificacao');
  const playoffs = useApi(() => api.competitionPlayoffs(leagueId), leagueId, roundTick);

  return (
    <View style={styles.gap}>
      <SegmentedControl
        options={[
          { value: 'classificacao', label: 'Classificação' },
          { value: 'mata-mata', label: 'Mata-mata' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'classificacao' ? (
        <Standings
          leagueId={leagueId}
          myTeamId={myTeamId}
          playoffSpots={playoffs.data?.teams ?? 4}
        />
      ) : (
        <Playoffs leagueId={leagueId} result={playoffs} myTeamId={myTeamId} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
});
