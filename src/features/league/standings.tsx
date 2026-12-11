import { StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { StandingDto } from '@/api/generated';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { formatPoints } from './components/player-badge';
import { useApi } from './use-api';
import { useLeagueLive } from './use-league-events';

/**
 * Classificação da fase de liga: pontos (3 por vitória), depois pontos
 * fantasy, confronto direto e sorteio. Os 4 (ou 8, com quartas) primeiros
 * vão ao mata-mata.
 */
export function Standings({
  leagueId,
  myTeamId,
  playoffSpots = 4,
}: {
  leagueId: string;
  myTeamId: string | null;
  /** Quantos times vão ao mata-mata: 4 (semifinal) ou 8 (quartas). */
  playoffSpots?: number;
}) {
  const theme = useTheme();
  const { roundTick } = useLeagueLive();
  const result = useApi(() => api.competitionStandings(leagueId), leagueId, roundTick);

  if (!result.data) {
    if (result.error) {
      return <EmptyState title="Classificação" description={result.error.message} />;
    }
    return <Loading rows={6} />;
  }
  if (result.data.length === 0) {
    return (
      <EmptyState
        title="Classificação"
        description="A classificação aparece quando a fase de liga começa, depois do draft."
      />
    );
  }

  const rows = result.data;
  const cutoff = rows.length > playoffSpots ? playoffSpots : 0;

  return (
    <View style={styles.gap}>
      <ThemedView type="backgroundElement" style={styles.table}>
        <Row header />
        {rows.map((r, i) => (
          <View key={r.teamId}>
            <Row standing={r} mine={r.teamId === myTeamId} />
            {cutoff > 0 && i === cutoff - 1 ? (
              <View style={[styles.cutoff, { backgroundColor: theme.accent }]} />
            ) : null}
          </View>
        ))}
      </ThemedView>
      <ThemedText type="small" themeColor="textSecondary">
        Vitória vale 3; empate e derrota, 0. Desempate: pontos fantasy, confronto direto e sorteio
        da liga. {cutoff > 0 ? 'Acima da linha amarela: vaga no mata-mata.' : ''}
      </ThemedText>
    </View>
  );
}

function Row({
  standing,
  mine,
  header,
}: {
  standing?: StandingDto;
  mine?: boolean;
  header?: boolean;
}) {
  const theme = useTheme();
  const type = header ? 'smallBold' : 'small';
  const muted = header ? 'textSecondary' : undefined;
  const cell = (text: string | number, style: object, bold = false) => (
    <ThemedText
      type={bold ? 'smallBold' : type}
      themeColor={muted}
      numberOfLines={2}
      style={[styles.cell, style]}>
      {text}
    </ThemedText>
  );

  return (
    <View
      style={[
        styles.row,
        header && { borderBottomColor: theme.border, borderBottomWidth: 1 },
        mine && { backgroundColor: theme.backgroundSelected },
      ]}>
      {cell(header ? '#' : (standing?.position ?? ''), styles.pos, !header)}
      {cell(header ? 'Time' : (standing?.teamName ?? ''), styles.team, Boolean(mine))}
      {cell(header ? 'J' : (standing?.played ?? 0), styles.num)}
      {cell(header ? 'V' : (standing?.wins ?? 0), styles.num)}
      {cell(header ? 'E' : (standing?.draws ?? 0), styles.num)}
      {cell(header ? 'D' : (standing?.losses ?? 0), styles.num)}
      {cell(header ? 'Pts' : (standing?.tablePoints ?? 0), styles.num, !header)}
      {cell(header ? 'Fantasy' : formatPoints(standing?.fantasyPoints ?? 0), styles.fantasy)}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  table: { borderRadius: Radius.medium, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    gap: Spacing.one,
  },
  cell: { fontVariant: ['tabular-nums'] },
  pos: { width: 20, textAlign: 'center' },
  team: { flex: 1 },
  num: { width: 22, textAlign: 'center' },
  fantasy: { width: 56, textAlign: 'right' },
  cutoff: { height: 2 },
});
