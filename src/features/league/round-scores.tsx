import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { MatchupDto, TeamDto } from '@/api/generated';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { Loading } from '@/components/loading';
import { Spacing } from '@/constants/theme';

import { RoundPicker } from './components/round-picker';
import { TeamRoundView } from './components/team-round-view';
import { defaultRound, roundOptions } from './rounds';
import { useApi } from './use-api';
import { useLeagueLive } from './use-league-events';

/** Pontos por jogador de um time numa rodada já travada. */
export function RoundScores({
  leagueId,
  schedule,
  teams,
  myTeamId,
}: {
  leagueId: string;
  schedule: readonly MatchupDto[];
  teams: readonly TeamDto[];
  myTeamId: string | null;
}) {
  const { tick } = useLeagueLive();
  const options = roundOptions(schedule).filter((o) => o.status !== 'scheduled');
  const [round, setRound] = useState<number | null>(null);
  const [teamId, setTeamId] = useState<string | null>(null);
  const shownRound = round ?? defaultRound(options, 'last');
  const shownTeam = teamId ?? myTeamId ?? teams[0]?.id ?? null;

  const result = useApi(
    shownTeam && shownRound ? () => api.lineupRound(shownTeam, shownRound) : null,
    `${shownTeam}:${shownRound}`,
    tick,
  );

  if (options.length === 0 || !shownRound) {
    return (
      <EmptyState
        title="Pontuação da rodada"
        description="Os pontos aparecem quando a primeira rodada da liga travar (início do primeiro jogo)."
      />
    );
  }

  return (
    <View style={styles.gap}>
      <RoundPicker options={options} value={shownRound} onChange={setRound} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.chips}>
          {[...teams]
            .sort((a, b) => Number(b.id === myTeamId) - Number(a.id === myTeamId))
            .map((t) => (
              <Chip
                key={t.id}
                label={t.id === myTeamId ? `${t.name} (você)` : t.name}
                selected={t.id === shownTeam}
                onPress={() => setTeamId(t.id)}
              />
            ))}
        </View>
      </ScrollView>
      {result.data ? (
        <TeamRoundView round={result.data} leagueId={leagueId} />
      ) : result.error ? (
        <ThemedText themeColor="textSecondary">{result.error.message}</ThemedText>
      ) : (
        <Loading variant="card" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  chips: { flexDirection: 'row', gap: Spacing.two },
});
