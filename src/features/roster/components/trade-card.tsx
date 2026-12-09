import { StyleSheet, View } from 'react-native';

import type { TradeDto, TradeItemDto } from '@/api/generated';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { formatKickoff } from '@/features/league/format';
import { useTheme } from '@/hooks/use-theme';

import { Notice } from './notice';

export const TRADE_STATUS_LABELS: Record<TradeDto['status'], string> = {
  pending: 'Pendente',
  accepted: 'Aceita',
  rejected: 'Recusada',
  cancelled: 'Cancelada',
  invalidated: 'Invalidada',
  expired: 'Expirada',
};

const STATUS_HINT: Partial<Record<TradeDto['status'], string>> = {
  invalidated: 'Um dos jogadores saiu do elenco antes do aceite.',
  expired: 'A rodada travou antes da resposta.',
};

type Action = 'accept' | 'reject' | 'cancel';

/** Uma proposta: o que cada lado entrega, estado e as ações do meu lado. */
export function TradeCard({
  trade,
  expiresAt,
  acceptBlocked,
  busy,
  error,
  onAction,
}: {
  trade: TradeDto;
  /** Trava da próxima rodada, quando a proposta vence. */
  expiresAt: string | null;
  /** Por que não dá para aceitar agora (rodada em andamento...). */
  acceptBlocked?: string | null;
  busy: Action | null;
  error: string | null;
  onAction(action: Action): void;
}) {
  const theme = useTheme();
  const pending = trade.status === 'pending';
  const statusColor =
    trade.status === 'accepted' ? theme.primary : pending ? theme.accent : theme.textSecondary;

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.header}>
        <ThemedText type="smallBold" style={styles.flex}>
          {trade.proposer.teamName} ⇄ {trade.receiver.teamName}
        </ThemedText>
        <View style={[styles.status, { borderColor: statusColor }]}>
          <ThemedText type="small" style={[styles.statusText, { color: statusColor }]}>
            {TRADE_STATUS_LABELS[trade.status]}
          </ThemedText>
        </View>
      </View>

      <View style={styles.sides}>
        <Side title={`${trade.proposer.teamName} entrega`} items={trade.proposer.gives} />
        <Side title={`${trade.receiver.teamName} entrega`} items={trade.receiver.gives} />
      </View>

      {trade.message ? (
        <ThemedText type="small" style={styles.message}>
          “{trade.message}”
        </ThemedText>
      ) : null}

      <ThemedText type="small" themeColor="textSecondary">
        Proposta {formatKickoff(trade.createdAt)}
        {trade.respondedAt ? ` · respondida ${formatKickoff(trade.respondedAt)}` : ''}
        {pending && expiresAt ? ` · vence ${formatKickoff(expiresAt)}` : ''}
      </ThemedText>
      {STATUS_HINT[trade.status] ? (
        <ThemedText type="small" themeColor="textSecondary">
          {STATUS_HINT[trade.status]}
        </ThemedText>
      ) : null}

      {error ? <Notice kind="error" text={error} /> : null}

      {pending && trade.myRole === 'receiver' ? (
        <View style={styles.gapSmall}>
          {acceptBlocked ? (
            <ThemedText type="small" themeColor="textSecondary">
              {acceptBlocked}
            </ThemedText>
          ) : null}
          <View style={styles.actions}>
            <Button
              title="Recusar"
              variant="secondary"
              loading={busy === 'reject'}
              disabled={busy !== null}
              onPress={() => onAction('reject')}
              style={styles.flex}
            />
            <Button
              title="Aceitar"
              loading={busy === 'accept'}
              disabled={busy !== null || Boolean(acceptBlocked)}
              onPress={() => onAction('accept')}
              style={styles.flex}
            />
          </View>
        </View>
      ) : null}
      {pending && trade.myRole === 'proposer' ? (
        <Button
          title="Cancelar proposta"
          variant="secondary"
          loading={busy === 'cancel'}
          disabled={busy !== null}
          onPress={() => onAction('cancel')}
        />
      ) : null}
    </ThemedView>
  );
}

function Side({ title, items }: { title: string; items: TradeItemDto[] }) {
  return (
    <View style={styles.side}>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {title}
      </ThemedText>
      {items.map((p) => (
        <ThemedText key={p.playerId} type="small" numberOfLines={1}>
          <ThemedText type="smallBold">{p.position}</ThemedText> {p.name}
          {p.clubShortName ? ` (${p.clubShortName})` : ''}
        </ThemedText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.two },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flex: { flex: 1 },
  status: { borderWidth: 1, borderRadius: Radius.small, paddingHorizontal: Spacing.one },
  statusText: { fontSize: 12, lineHeight: 18, fontWeight: '700' },
  sides: { flexDirection: 'row', gap: Spacing.three },
  side: { flex: 1, gap: Spacing.half, minWidth: 0 },
  message: { fontStyle: 'italic' },
  gapSmall: { gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two },
});
