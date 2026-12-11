import { Pressable, StyleSheet, View } from 'react-native';

import { api } from '@/api/client';
import type { LineupPlayerDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Skeleton } from '@/components/loading';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { POSITION_LABELS } from '@/features/draft/rules';
import { openPlayer } from '@/features/league/components/team-round-view';
import { useApi } from '@/features/league/use-api';
import { useTheme } from '@/hooks/use-theme';

import { positionStats, summaryStats } from './player-stats';
import { StatStrip } from './stat-strip';

/**
 * Resumo do jogador tocado na escalação: pontos, média, jogos e os números
 * da posição (só rodadas já disputadas), com atalho para a ficha completa.
 * Fica junto do jogador (embaixo do campo ou da linha do banco).
 */
export function PlayerPeek({
  player,
  leagueId,
  hint,
  onClose,
}: {
  player: Pick<LineupPlayerDto, 'playerId' | 'name' | 'position' | 'clubShortName'>;
  leagueId: string;
  /** Linha de ajuda (por exemplo, como trocar). */
  hint?: string;
  onClose(): void;
}) {
  const theme = useTheme();
  const result = useApi(
    () => api.sportsPlayer(player.playerId, { league: leagueId }),
    `${player.playerId}:${leagueId}`,
  );
  const data = result.data;

  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.card, { borderLeftColor: theme.primary }]}
      accessibilityLabel={`Resumo de ${player.name}`}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {player.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {POSITION_LABELS[player.position as keyof typeof POSITION_LABELS] ?? player.position} ·{' '}
            {player.clubShortName ?? 'sem clube'} · rodadas já disputadas
          </ThemedText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar resumo"
          hitSlop={12}
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
          <Icon name="close" size={18} color={theme.textSecondary} />
        </Pressable>
      </View>

      {data ? (
        <>
          <StatStrip items={summaryStats(data)} highlight compact />
          <View style={[styles.rule, { backgroundColor: theme.border }]} />
          <StatStrip items={positionStats(player.position, data.scoutTotals)} compact />
        </>
      ) : result.error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          Não deu para carregar os números. {result.error.message}
        </ThemedText>
      ) : (
        <View style={styles.skeleton}>
          <Skeleton height={44} style={{ backgroundColor: theme.backgroundSelected }} />
          <Skeleton height={44} style={{ backgroundColor: theme.backgroundSelected }} />
        </View>
      )}

      {hint ? (
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      ) : null}
      <Button
        title="Ver ficha completa"
        variant="secondary"
        size="small"
        onPress={() => openPlayer(player.playerId, leagueId)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Radius.medium,
    borderLeftWidth: 3,
    gap: Spacing.two,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flex: { flex: 1, minWidth: 0 },
  close: { padding: Spacing.one },
  pressed: { opacity: 0.6 },
  rule: { height: StyleSheet.hairlineWidth },
  skeleton: { gap: Spacing.two },
});
