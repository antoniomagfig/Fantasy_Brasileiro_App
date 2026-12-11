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
import { STAGE_TEXT, defaultRound, roundOptions } from './rounds';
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
      {sorted[0] ? (
        <ThemedText type="small" themeColor="textSecondary">
          {STAGE_TEXT[sorted[0].stage]}, {STATUS_SHORT[sorted[0].status]}
        </ThemedText>
      ) : null}
      <View>
        {sorted.map((m) => (
          <MatchupCard
            key={m.id}
            matchup={m}
            myTeamId={myTeamId}
            showMeta={false}
            onPress={() =>
              router.push({
                pathname: '/liga/[id]/confronto/[matchupId]',
                params: { id: leagueId, matchupId: m.id },
              })
            }
          />
        ))}
      </View>
    </View>
  );
}

const STATUS_SHORT: Record<MatchupDto['status'], string> = {
  scheduled: 'antes da trava',
  live: 'ao vivo',
  final: 'encerrado',
};

function involves(m: MatchupDto, teamId: string | null): boolean {
  return Boolean(teamId && (m.home.teamId === teamId || m.away?.teamId === teamId));
}

export function MatchupCard({
  matchup,
  myTeamId,
  onPress,
  showMeta = true,
}: {
  matchup: MatchupDto;
  myTeamId: string | null;
  onPress?: () => void;
  /** Fase e situação acima do placar. Na lista só aparece quando está ao vivo. */
  showMeta?: boolean;
}) {
  const theme = useTheme();
  const mine = involves(matchup, myTeamId);
  const { home, away } = matchup;
  const live = matchup.status === 'live';
  const scheduled = matchup.status === 'scheduled';

  // Placar no estilo da transmissão: nome | caixa do placar | caixa | nome.
  // A caixa do vencedor fica dourada.
  const name = (teamId: string, teamName: string, align: 'left' | 'right') => (
    <View style={[styles.team, align === 'right' && styles.teamRight]}>
      <ThemedText
        type={matchup.winnerTeamId === teamId || teamId === myTeamId ? 'smallBold' : 'small'}
        numberOfLines={2}
        style={{ textAlign: align }}>
        {teamName}
      </ThemedText>
      {teamId === myTeamId ? (
        <ThemedText type="small" themeColor="primary" style={{ textAlign: align }}>
          seu time
        </ThemedText>
      ) : null}
    </View>
  );
  const box = (teamId: string, points: number | null) => {
    const winner = matchup.winnerTeamId === teamId;
    return (
      <View
        style={[
          styles.box,
          { backgroundColor: winner ? theme.primary : theme.scoreboard, borderColor: theme.border },
        ]}>
        <ThemedText
          type="subtitle"
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.boxText, { color: winner ? theme.onPrimary : theme.text }]}>
          {scheduled ? '–' : formatPoints(points)}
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
          borderBottomColor: theme.border,
          borderLeftColor: mine ? theme.primary : 'transparent',
          backgroundColor: mine ? theme.backgroundElement : 'transparent',
        },
        pressed && styles.pressed,
      ]}>
      {showMeta || live ? (
        <View style={styles.meta}>
          {live ? <View style={[styles.liveDot, { backgroundColor: theme.danger }]} /> : null}
          <ThemedText type="small" style={{ color: live ? theme.danger : theme.textSecondary }}>
            {STAGE_TEXT[matchup.stage]}, {STATUS_SHORT[matchup.status]}
          </ThemedText>
        </View>
      ) : null}
      <View style={styles.score}>
        {name(home.teamId, home.teamName, 'right')}
        {box(home.teamId, home.points)}
        {away ? (
          box(away.teamId, away.points)
        ) : (
          <View style={[styles.box, { borderColor: theme.border }]}>
            <ThemedText type="small" themeColor="textSecondary">
              folga
            </ThemedText>
          </View>
        )}
        {away ? name(away.teamId, away.teamName, 'left') : <View style={styles.team} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  card: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
    gap: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 3,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  score: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  team: { flex: 1, gap: 0 },
  teamRight: { alignItems: 'flex-end' },
  box: {
    width: 64,
    height: 44,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxText: { fontSize: 24, lineHeight: 28, fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.7 },
});
