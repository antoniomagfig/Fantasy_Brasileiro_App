import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { MatchupDto } from '@/api/generated';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { formatPoints } from './components/player-badge';
import { RoundPicker } from './components/round-picker';
import { MATCHUP_STATUS_TEXT, STAGE_TEXT, defaultRound, roundOptions } from './rounds';
import { useApi } from './use-api';
import { useLeagueLive } from './use-league-events';

/** Confrontos de uma rodada, com placar parcial ou final. Toque para ver jogador por jogador. */
export function Matchups({
  leagueId,
  schedule,
  myTeamId,
}: {
  leagueId: string;
  schedule: readonly MatchupDto[];
  myTeamId: string | null;
}) {
  const { tick } = useLeagueLive();
  const options = roundOptions(schedule);
  const [round, setRound] = useState<number | null>(null);
  const shownRound = round ?? defaultRound(options, 'next');

  const result = useApi(
    shownRound ? () => api.competitionMatchups(leagueId, { round: shownRound }) : null,
    `${leagueId}:${shownRound}`,
    tick,
  );

  if (!shownRound) {
    return (
      <EmptyState
        title="Confrontos"
        description="A tabela de confrontos sai quando o draft termina."
      />
    );
  }

  const matchups = result.data ?? [];
  // O meu confronto primeiro.
  const sorted = [...matchups].sort(
    (a, b) => Number(involves(b, myTeamId)) - Number(involves(a, myTeamId)),
  );

  return (
    <View style={styles.gap}>
      <RoundPicker options={options} value={shownRound} onChange={setRound} />
      {result.error ? (
        <ThemedText themeColor="textSecondary">{result.error.message}</ThemedText>
      ) : null}
      {!result.data && !result.error ? <Loading rows={4} /> : null}
      {sorted.map((m) => (
        <MatchupCard
          key={m.id}
          matchup={m}
          myTeamId={myTeamId}
          onPress={() =>
            router.push({
              pathname: '/liga/[id]/confronto/[matchupId]',
              params: { id: leagueId, matchupId: m.id },
            })
          }
        />
      ))}
    </View>
  );
}

function involves(m: MatchupDto, teamId: string | null): boolean {
  return Boolean(teamId && (m.home.teamId === teamId || m.away?.teamId === teamId));
}

export function MatchupCard({
  matchup,
  myTeamId,
  onPress,
}: {
  matchup: MatchupDto;
  myTeamId: string | null;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const mine = involves(matchup, myTeamId);
  const { home, away } = matchup;
  const statusColor = matchup.status === 'live' ? theme.danger : theme.textSecondary;

  const side = (teamId: string, name: string, points: number | null, align: 'left' | 'right') => {
    const winner = matchup.winnerTeamId === teamId;
    return (
      <View style={[styles.side, align === 'right' && styles.sideRight]}>
        <ThemedText
          type={winner ? 'smallBold' : 'small'}
          numberOfLines={2}
          style={[styles.teamName, { textAlign: align }]}>
          {name}
          {teamId === myTeamId ? ' (você)' : ''}
        </ThemedText>
        <ThemedText type="subtitle" style={winner ? { color: theme.primary } : undefined}>
          {matchup.status === 'scheduled' ? '–' : formatPoints(points)}
        </ThemedText>
      </View>
    );
  };

  return (
    <Pressable
      accessibilityRole="button"
      disabled={!onPress || !away}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: mine ? theme.backgroundSelected : theme.backgroundElement,
          borderColor: mine ? theme.primary : 'transparent',
        },
        pressed && styles.pressed,
      ]}>
      <View style={styles.meta}>
        <ThemedText type="small" themeColor="textSecondary">
          {STAGE_TEXT[matchup.stage]}
        </ThemedText>
        <ThemedText type="smallBold" style={{ color: statusColor }}>
          {MATCHUP_STATUS_TEXT[matchup.status]}
        </ThemedText>
      </View>
      <View style={styles.score}>
        {side(home.teamId, home.teamName, home.points, 'left')}
        <ThemedText type="small" themeColor="textSecondary">
          x
        </ThemedText>
        {away ? (
          side(away.teamId, away.teamName, away.points, 'right')
        ) : (
          <View style={[styles.side, styles.sideRight]}>
            <ThemedText type="small" themeColor="textSecondary">
              Folga
            </ThemedText>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  card: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.two, borderWidth: 2 },
  meta: { flexDirection: 'row', justifyContent: 'space-between' },
  score: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  side: { flex: 1, gap: Spacing.half },
  sideRight: { alignItems: 'flex-end' },
  teamName: { alignSelf: 'stretch' },
  pressed: { opacity: 0.7 },
});
