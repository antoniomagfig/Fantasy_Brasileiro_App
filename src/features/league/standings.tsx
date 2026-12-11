import { StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { StandingDto } from '@/api/generated';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { Loading } from '@/components/loading';
import { Spacing } from '@/constants/theme';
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
      <View style={[styles.table, { borderTopColor: theme.border }]}>
        <Row header />
        {rows.map((r, i) => (
          <View key={r.teamId}>
            <Row standing={r} mine={r.teamId === myTeamId} qualified={i < cutoff} />
            {cutoff > 0 && i === cutoff - 1 ? (
              <View style={[styles.cutoff, { borderColor: theme.primary }]} />
            ) : null}
          </View>
        ))}
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Vitória vale 3; empate e derrota, 0. Desempate: pontos fantasy, confronto direto e sorteio
        da liga. {cutoff > 0 ? 'Acima da linha dourada: vaga no mata-mata.' : ''}
      </ThemedText>
    </View>
  );
}

function Row({
  standing,
  mine,
  header,
  qualified,
}: {
  standing?: StandingDto;
  mine?: boolean;
  header?: boolean;
  /** Dentro da zona do mata-mata. */
  qualified?: boolean;
}) {
  const theme = useTheme();
  const leader = standing?.position === 1;
  // Filete à esquerda: ouro cheio para o líder, ouro apagado para quem está
  // na zona do mata-mata.
  const bar = leader ? theme.primary : qualified ? theme.border : 'transparent';
  const cell = (text: string | number, style: object, bold = false) => (
    <ThemedText
      type={header ? 'label' : bold ? 'smallBold' : 'small'}
      themeColor={header ? 'textSecondary' : undefined}
      numberOfLines={2}
      style={[styles.cell, style]}>
      {text}
    </ThemedText>
  );

  return (
    <View
      style={[
        styles.row,
        { borderBottomColor: theme.border, borderLeftColor: header ? 'transparent' : bar },
        mine && { backgroundColor: theme.backgroundElement },
      ]}>
      <ThemedText
        type="label"
        themeColor={header ? 'textSecondary' : undefined}
        style={[styles.cell, styles.pos, leader && { color: theme.primary }]}>
        {header ? '#' : (standing?.position ?? '')}
      </ThemedText>
      {cell(header ? 'Time' : (standing?.teamName ?? ''), styles.team, Boolean(mine))}
      {cell(header ? 'J' : (standing?.played ?? 0), styles.num)}
      {cell(header ? 'V' : (standing?.wins ?? 0), styles.num)}
      {cell(header ? 'E' : (standing?.draws ?? 0), styles.num)}
      {cell(header ? 'D' : (standing?.losses ?? 0), styles.num)}
      <ThemedText
        type="label"
        themeColor={header ? 'textSecondary' : undefined}
        style={[styles.cell, styles.pts, leader && { color: theme.primary }]}>
        {header ? 'Pts' : (standing?.tablePoints ?? 0)}
      </ThemedText>
      {cell(header ? 'Fantasy' : formatPoints(standing?.fantasyPoints ?? 0), styles.fantasy)}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  table: { borderTopWidth: StyleSheet.hairlineWidth },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingVertical: Spacing.two,
    paddingRight: Spacing.two,
    paddingLeft: Spacing.one,
    gap: Spacing.one,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 3,
  },
  cell: { fontVariant: ['tabular-nums'] },
  pos: { width: 24, textAlign: 'center', fontSize: 17 },
  team: { flex: 1 },
  num: { width: 22, textAlign: 'center' },
  pts: { width: 28, textAlign: 'center', fontSize: 18 },
  fantasy: { width: 56, textAlign: 'right' },
  cutoff: { borderTopWidth: 1, borderStyle: 'dashed' },
});
