import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { api } from '@/api/client';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { Loading } from '@/components/loading';
import { Spacing } from '@/constants/theme';

import { TeamRoundView } from './components/team-round-view';
import { MatchupCard } from './matchups';
import { useApi } from './use-api';
import { useLeagueLive } from './use-league-events';

const WIDE = 900;

/** Confronto jogador por jogador: placar e a pontuação dos dois times. */
export function MatchupDetail({
  leagueId,
  matchupId,
  myTeamId,
}: {
  leagueId: string;
  matchupId: string;
  myTeamId: string | null;
}) {
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  const { tick } = useLeagueLive();
  const result = useApi(() => api.competitionMatchup(matchupId), matchupId, tick);
  const [side, setSide] = useState<'home' | 'away' | null>(null);

  if (!result.data) {
    if (result.error) {
      return <EmptyState title="Confronto" description={result.error.message} />;
    }
    return <Loading variant="card" />;
  }

  const { matchup, home, away } = result.data;
  const mySide = matchup.away?.teamId === myTeamId ? 'away' : 'home';
  const shown = side ?? mySide;

  if (!home || !away) {
    return (
      <View style={styles.gap}>
        <MatchupCard matchup={matchup} myTeamId={myTeamId} />
        <ThemedText themeColor="textSecondary">
          {matchup.away
            ? 'As escalações aparecem quando a rodada travar (início do primeiro jogo).'
            : 'Folga nesta rodada.'}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.gap}>
      <MatchupCard matchup={matchup} myTeamId={myTeamId} />
      {wide ? (
        <View style={styles.columns}>
          <View style={styles.flex}>
            <TeamRoundView round={home} leagueId={leagueId} />
          </View>
          <View style={styles.flex}>
            <TeamRoundView round={away} leagueId={leagueId} />
          </View>
        </View>
      ) : (
        <>
          <View style={styles.tabs}>
            <Chip
              grow
              label={home.teamName}
              selected={shown === 'home'}
              onPress={() => setSide('home')}
            />
            <Chip
              grow
              label={away.teamName}
              selected={shown === 'away'}
              onPress={() => setSide('away')}
            />
          </View>
          <TeamRoundView round={shown === 'home' ? home : away} leagueId={leagueId} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  flex: { flex: 1 },
  columns: { flexDirection: 'row', gap: Spacing.four, alignItems: 'flex-start' },
  tabs: { flexDirection: 'row', gap: Spacing.one },
});
