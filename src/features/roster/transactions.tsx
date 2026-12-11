import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { api, toApiError } from '@/api/client';
import type { TransactionDto } from '@/api/generated';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { formatKickoff } from '@/features/league/format';
import { useApi } from '@/features/league/use-api';
import { useLeagueLive } from '@/features/league/use-league-events';
import { useTheme } from '@/hooks/use-theme';

const PAGE = 50;

type Line = { verb: string; player: TransactionDto['player'] };

export type TransactionGroup =
  | { kind: 'move'; key: string; teamId: string; teamName: string; at: string; lines: Line[] }
  | {
      kind: 'trade';
      key: string;
      at: string;
      /** Cada time com o que recebeu. */
      sides: { teamId: string; teamName: string; received: TransactionDto['player'][] }[];
    }
  | { kind: 'draft'; key: string; at: string };

const VERB: Record<TransactionDto['type'], string> = {
  add: 'contratou',
  drop: 'dispensou',
  commissioner: 'ajuste do comissário:',
  draft: 'escolheu no draft',
  trade_in: 'recebeu',
  trade_out: 'mandou',
};

/**
 * Junta as linhas do backend em movimentos: dispensa + contratação do mesmo
 * time no mesmo instante viram um card; as linhas de uma troca viram um card
 * com o que cada time recebeu; o draft inteiro vira uma linha só.
 */
export function groupTransactions(rows: readonly TransactionDto[]): TransactionGroup[] {
  const groups: TransactionGroup[] = [];
  const trades = new Map<string, Extract<TransactionGroup, { kind: 'trade' }>>();
  let sawDraft = false;

  for (const row of rows) {
    if (row.type === 'draft') {
      if (!sawDraft) groups.push({ kind: 'draft', key: `draft:${row.id}`, at: row.createdAt });
      sawDraft = true;
      continue;
    }
    if (row.tradeId) {
      let trade = trades.get(row.tradeId);
      if (!trade) {
        trade = { kind: 'trade', key: `trade:${row.tradeId}`, at: row.createdAt, sides: [] };
        trades.set(row.tradeId, trade);
        groups.push(trade);
      }
      let side = trade.sides.find((s) => s.teamId === row.teamId);
      if (!side) {
        side = { teamId: row.teamId, teamName: row.teamName, received: [] };
        trade.sides.push(side);
      }
      if (row.type === 'trade_in') side.received.push(row.player);
      continue;
    }
    const last = groups[groups.length - 1];
    if (last?.kind === 'move' && last.teamId === row.teamId && last.at === row.createdAt) {
      last.lines.push({ verb: VERB[row.type], player: row.player });
    } else {
      groups.push({
        kind: 'move',
        key: row.id,
        teamId: row.teamId,
        teamName: row.teamName,
        at: row.createdAt,
        lines: [{ verb: VERB[row.type], player: row.player }],
      });
    }
  }
  // Contratação antes da dispensa fica mais natural de ler.
  for (const g of groups) {
    if (g.kind === 'move')
      g.lines.sort((a, b) => Number(a.verb !== 'contratou') - Number(b.verb !== 'contratou'));
  }
  return groups;
}

function playerText(p: TransactionDto['player']): string {
  return `${p.name} (${p.position}${p.clubShortName ? `, ${p.clubShortName}` : ''})`;
}

/** Histórico da liga: contratações, dispensas e trocas, do mais recente ao mais antigo. */
export function Transactions({ leagueId, teamId }: { leagueId: string; teamId: string | null }) {
  const theme = useTheme();
  const { roundTick } = useLeagueLive();
  const first = useApi(
    () => api.freeAgencyTransactions(leagueId, { limit: PAGE }),
    leagueId,
    roundTick,
  );
  const [older, setOlder] = useState<TransactionDto[]>([]);
  const [olderFor, setOlderFor] = useState<TransactionDto[] | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [exhausted, setExhausted] = useState(false);

  if (!first.data) {
    if (first.error) {
      return <EmptyState title="Movimentações" description={first.error.message} />;
    }
    return <Loading rows={5} avatar={false} />;
  }

  // A primeira página mudou (evento novo): as páginas antigas são refeitas a partir dela.
  const extra = olderFor === first.data ? older : [];
  const rows = [...first.data, ...extra];
  const groups = groupTransactions(rows);
  const reachedDraft = rows.some((r) => r.type === 'draft');
  const canLoadMore =
    !reachedDraft && !(olderFor === first.data && exhausted) && first.data.length === PAGE;

  async function loadMore() {
    const last = rows[rows.length - 1];
    if (!last || !first.data) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await api.freeAgencyTransactions(leagueId, {
        limit: PAGE,
        before: last.createdAt,
      });
      setOlder([...extra, ...page]);
      setOlderFor(first.data);
      setExhausted(page.length < PAGE);
    } catch (err) {
      setMoreError(toApiError(err).message);
    } finally {
      setLoadingMore(false);
    }
  }

  if (groups.length === 0) {
    return (
      <EmptyState
        title="Movimentações"
        description="Nenhuma contratação, dispensa ou troca ainda. Elas aparecem aqui assim que acontecerem."
      />
    );
  }

  return (
    <View style={styles.gap}>
      {groups.map((g) => {
        const mine =
          g.kind === 'move'
            ? g.teamId === teamId
            : g.kind === 'trade'
              ? g.sides.some((s) => s.teamId === teamId)
              : false;
        return (
          <ThemedView
            key={g.key}
            type={mine ? 'backgroundSelected' : 'backgroundElement'}
            style={styles.card}>
            <View style={styles.header}>
              <ThemedText type="smallBold" style={styles.flex}>
                {g.kind === 'move'
                  ? g.teamName
                  : g.kind === 'trade'
                    ? `Troca: ${g.sides.map((s) => s.teamName).join(' x ')}`
                    : 'Draft'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {formatKickoff(g.at)}
              </ThemedText>
            </View>
            {g.kind === 'move'
              ? g.lines.map((l, i) => (
                  <ThemedText key={i} type="small">
                    <ThemedText
                      type="smallBold"
                      style={{ color: l.verb === 'dispensou' ? theme.danger : theme.primary }}>
                      {l.verb}
                    </ThemedText>{' '}
                    {playerText(l.player)}
                  </ThemedText>
                ))
              : null}
            {g.kind === 'trade'
              ? g.sides.map((s) => (
                  <ThemedText key={s.teamId} type="small">
                    <ThemedText type="smallBold">{s.teamName}</ThemedText> recebeu{' '}
                    {s.received.length ? s.received.map(playerText).join(', ') : 'nada'}
                  </ThemedText>
                ))
              : null}
            {g.kind === 'draft' ? (
              <ThemedText type="small" themeColor="textSecondary">
                Os elencos foram montados no draft. Tudo acima aconteceu depois.
              </ThemedText>
            ) : null}
          </ThemedView>
        );
      })}
      {moreError ? <ThemedText style={{ color: theme.danger }}>{moreError}</ThemedText> : null}
      {canLoadMore ? (
        <Button
          title="Ver mais antigas"
          variant="secondary"
          loading={loadingMore}
          onPress={() => void loadMore()}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.two },
  card: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.one },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flex: { flex: 1 },
});
