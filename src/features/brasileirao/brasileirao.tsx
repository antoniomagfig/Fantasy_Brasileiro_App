import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { BrasileiraoMatchDto, ClubStandingDto, TopPlayerDto } from '@/api/generated';
import { Button } from '@/components/button';
import { SegmentedControl } from '@/components/segmented-control';
import { ClubBadge } from '@/components/club-badge';
import { EmptyState } from '@/components/empty-state';
import { ChevronIcons, IconButton } from '@/components/icon-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { formatPoints } from '@/features/league/components/player-badge';
import { formatKickoff } from '@/features/league/format';
import { useApi } from '@/features/league/use-api';
import { useTheme } from '@/hooks/use-theme';

type Section = 'rodada' | 'classificacao';

/** Aba Tabela: o Brasileirão de verdade (rodada com jogos e destaques, e a classificação). */
export function Brasileirao() {
  const [view, setView] = useState<Section>('rodada');
  return (
    <View style={styles.gap}>
      <SegmentedControl
        options={[
          { value: 'rodada', label: 'Rodada' },
          { value: 'classificacao', label: 'Classificação' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'rodada' ? <RoundView /> : <ClubTable />}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Rodada
// ---------------------------------------------------------------------------

function RoundView() {
  // null = rodada padrão do servidor (a última que já começou).
  const [number, setNumber] = useState<number | null>(null);
  const round = useApi(
    () => api.brasileiraoRound(number === null ? {} : { number }),
    String(number ?? 'atual'),
  );

  if (!round.data) {
    return round.error ? (
      <View style={styles.gap}>
        <EmptyState title="Rodada" description={round.error.message} />
        <Button title="Tentar de novo" onPress={() => void round.refresh()} />
      </View>
    ) : (
      <Loading rows={5} />
    );
  }

  const r = round.data;
  return (
    <View style={styles.gap}>
      <View style={styles.roundNav}>
        <IconButton
          icon={ChevronIcons.left}
          accessibilityLabel="Rodada anterior"
          disabled={r.number <= 1}
          onPress={() => setNumber(r.number - 1)}
        />
        <View style={styles.roundTitle}>
          <ThemedText type="title">Rodada {r.number}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {ROUND_STATUS[r.status] ?? r.status}
          </ThemedText>
        </View>
        <IconButton
          icon={ChevronIcons.right}
          accessibilityLabel="Próxima rodada"
          disabled={r.number >= r.lastRound}
          onPress={() => setNumber(r.number + 1)}
        />
      </View>

      <ThemedText type="subtitle">Jogos</ThemedText>
      {r.matches.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Os jogos desta rodada ainda não foram importados.
        </ThemedText>
      ) : (
        <ThemedView type="backgroundElement" style={styles.card}>
          {r.matches.map((m, i) => (
            <MatchRow key={m.id} match={m} first={i === 0} />
          ))}
        </ThemedView>
      )}

      <ThemedText type="subtitle">Quem mais pontuou</ThemedText>
      {r.topPlayers.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Ninguém pontuou ainda nesta rodada.
        </ThemedText>
      ) : (
        <ThemedView type="backgroundElement" style={styles.card}>
          {r.topPlayers.map((p, i) => (
            <TopPlayerRow key={p.playerId} player={p} rank={i + 1} first={i === 0} />
          ))}
        </ThemedView>
      )}
      <ThemedText type="small" themeColor="textSecondary">
        Pontos pela tabela padrão. Nas suas ligas, vale a tabela que o comissário definiu.
      </ThemedText>
    </View>
  );
}

const ROUND_STATUS: Record<string, string> = {
  scheduled: 'Ainda não começou',
  locked: 'Em andamento',
  live: 'Em andamento',
  closed: 'Encerrada',
  settled: 'Encerrada',
};

function MatchRow({ match: m, first }: { match: BrasileiraoMatchDto; first: boolean }) {
  const theme = useTheme();
  const hasScore = m.homeScore !== null && m.awayScore !== null;
  let info: string;
  if (m.status === 'postponed') info = 'Adiado';
  else if (m.status === 'live') info = 'Ao vivo';
  else if (m.status === 'finished') info = 'Encerrado';
  else info = m.kickoffAt ? formatKickoff(m.kickoffAt) : 'Data a definir';

  return (
    <View style={[styles.matchRow, !first && { borderTopColor: theme.border, borderTopWidth: 1 }]}>
      <View style={styles.matchLine}>
        <View style={[styles.side, styles.sideHome]}>
          <ThemedText type="label">{m.homeShortName}</ThemedText>
          <ClubBadge url={m.homeBadgeUrl} shortName={m.homeShortName} size={24} />
        </View>
        <View
          style={[
            styles.scoreBox,
            hasScore && { backgroundColor: theme.scoreboard, borderColor: theme.border },
          ]}>
          <ThemedText
            type="subtitle"
            style={[styles.score, !hasScore && { color: theme.textSecondary }]}>
            {hasScore ? `${m.homeScore}  ${m.awayScore}` : 'x'}
          </ThemedText>
        </View>
        <View style={styles.side}>
          <ClubBadge url={m.awayBadgeUrl} shortName={m.awayShortName} size={24} />
          <ThemedText type="label">{m.awayShortName}</ThemedText>
        </View>
      </View>
      <ThemedText
        type="small"
        themeColor={m.status === 'live' ? 'primary' : 'textSecondary'}
        style={styles.center}>
        {info}
      </ThemedText>
    </View>
  );
}

function TopPlayerRow({
  player: p,
  rank,
  first,
}: {
  player: TopPlayerDto;
  rank: number;
  first: boolean;
}) {
  const theme = useTheme();
  const scouts = p.scouts.map((s) => (s.qty > 1 ? `${s.qty}${s.shortCode}` : s.shortCode));
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/jogador/[id]', params: { id: p.playerId } })}
      style={({ pressed }) => [
        styles.playerRow,
        !first && { borderTopColor: theme.border, borderTopWidth: 1 },
        pressed && styles.pressed,
      ]}>
      <ThemedText type="label" themeColor="textSecondary" style={styles.rank}>
        {rank}
      </ThemedText>
      <ClubBadge url={p.clubBadgeUrl} shortName={p.clubShortName} size={24} />
      <View style={styles.flex}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {p.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {p.position} · {p.clubShortName ?? 'sem clube'}
          {scouts.length > 0 ? ` · ${scouts.join(' ')}` : ''}
        </ThemedText>
      </View>
      <ThemedText type="subtitle" style={[styles.points, { color: theme.primary }]}>
        {formatPoints(p.points)}
      </ThemedText>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Classificação
// ---------------------------------------------------------------------------

/** Zonas do Brasileirão: Libertadores (1 a 6) e rebaixamento (17 a 20). */
const LIBERTADORES = 6;
const RELEGATION = 4;

function ClubTable() {
  const theme = useTheme();
  const result = useApi(() => api.brasileiraoStandings(), 'brasileirao');

  if (!result.data) {
    return result.error ? (
      <View style={styles.gap}>
        <EmptyState title="Classificação" description={result.error.message} />
        <Button title="Tentar de novo" onPress={() => void result.refresh()} />
      </View>
    ) : (
      <Loading rows={8} />
    );
  }
  const rows = result.data.table;
  const relegationFrom = rows.length - RELEGATION;

  return (
    <View style={styles.gap}>
      <ThemedView type="backgroundElement" style={styles.table}>
        <ClubRow header />
        {rows.map((r, i) => (
          <View key={r.clubId}>
            <ClubRow row={r} />
            {i === LIBERTADORES - 1 || i === relegationFrom - 1 ? (
              <View
                style={[
                  styles.cutoff,
                  { backgroundColor: i === LIBERTADORES - 1 ? theme.primary : theme.danger },
                ]}
              />
            ) : null}
          </View>
        ))}
      </ThemedView>
      <ThemedText type="small" themeColor="textSecondary">
        Brasileirão {result.data.year}. Desempate por vitórias, saldo e gols marcados. Acima da
        linha dourada: zona de Libertadores; abaixo da vermelha: rebaixamento.
      </ThemedText>
    </View>
  );
}

function ClubRow({ row, header }: { row?: ClubStandingDto; header?: boolean }) {
  const theme = useTheme();
  const type = header ? 'smallBold' : 'small';
  const muted = header ? 'textSecondary' : undefined;
  const cell = (text: string | number, style: object, bold = false) => (
    <ThemedText
      type={bold ? 'smallBold' : type}
      themeColor={muted}
      numberOfLines={1}
      style={[styles.cell, style]}>
      {text}
    </ThemedText>
  );

  return (
    <View style={[styles.row, header && { borderBottomColor: theme.border, borderBottomWidth: 1 }]}>
      {cell(header ? '#' : (row?.position ?? ''), styles.pos, !header)}
      <View style={[styles.club, styles.clubCell]}>
        {header ? null : <ClubBadge url={row?.badgeUrl} shortName={row?.shortName} size={20} />}
        {cell(header ? 'Clube' : (row?.shortName ?? ''), styles.flex, !header)}
      </View>
      {cell(header ? 'Pts' : (row?.points ?? 0), styles.num, !header)}
      {cell(header ? 'J' : (row?.played ?? 0), styles.num)}
      {cell(header ? 'V' : (row?.wins ?? 0), styles.num)}
      {cell(header ? 'E' : (row?.draws ?? 0), styles.num)}
      {cell(header ? 'D' : (row?.losses ?? 0), styles.num)}
      {cell(header ? 'SG' : (row?.goalDiff ?? 0), styles.numWide)}
      {header ? (
        cell('Últimos', styles.form)
      ) : (
        <View style={[styles.form, styles.formDots]}>
          {(row?.lastResults ?? []).map((res, i) => (
            <View
              key={i}
              accessibilityLabel={res}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    res === 'V' ? theme.primary : res === 'D' ? theme.danger : theme.textSecondary,
                },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  card: { borderRadius: Radius.small, overflow: 'hidden' },
  roundNav: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  roundTitle: { flex: 1, alignItems: 'center' },
  matchRow: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, gap: 2 },
  matchLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  side: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  sideHome: { justifyContent: 'flex-end' },
  scoreBox: {
    minWidth: 60,
    height: 34,
    borderRadius: Radius.small,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  score: { textAlign: 'center', fontVariant: ['tabular-nums'] },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  pressed: { opacity: 0.6 },
  rank: { width: 20, textAlign: 'center' },
  points: { fontVariant: ['tabular-nums'] },
  table: { borderRadius: Radius.small, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    gap: Spacing.one,
  },
  cell: { fontVariant: ['tabular-nums'] },
  pos: { width: 22, textAlign: 'center' },
  club: { flex: 1 },
  clubCell: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  num: { width: 24, textAlign: 'center' },
  numWide: { width: 30, textAlign: 'center' },
  form: { width: 58 },
  formDots: { flexDirection: 'row', gap: 3, justifyContent: 'flex-end' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  cutoff: { height: 2 },
});
