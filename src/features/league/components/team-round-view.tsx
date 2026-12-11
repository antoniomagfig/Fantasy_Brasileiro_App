import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { RoundPlayerDto, TeamRoundDto } from '@/api/generated';
import { ClubBadge } from '@/components/club-badge';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { POSITIONS } from '@/features/draft/rules';
import { useTheme } from '@/hooks/use-theme';

import { FieldSlot } from './field-slot';
import { Pitch } from './pitch';
import { formatPoints } from './player-badge';

/**
 * Pontuação de um time numa rodada: total, titulares no campo com os
 * pontos e o banco. Quem entrou e quem saiu nas substituições automáticas
 * aparece marcado.
 */
export function TeamRoundView({ round, leagueId }: { round: TeamRoundDto; leagueId?: string }) {
  const theme = useTheme();
  // Toque no jogador abre a ficha dele (com a pontuação da liga).
  const open = leagueId ? (playerId: string) => openPlayer(playerId, leagueId) : undefined;
  const starters = round.players.filter((p) => p.role === 'starter');
  const bench = round.players
    .filter((p) => p.role === 'bench')
    .sort((a, b) => POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position));
  const byId = new Map(round.players.map((p) => [p.playerId, p]));
  const subbedOut = new Set(round.subs.map((s) => s.out));

  return (
    <View style={styles.gap}>
      <ThemedView type="backgroundElement" style={styles.total}>
        <View style={styles.flex}>
          <ThemedText type="smallBold">{round.teamName}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Rodada {round.round} · {round.formation} ·{' '}
            {round.status === 'final' ? 'final' : 'parcial'}
          </ThemedText>
        </View>
        <ThemedText type="display" style={{ color: theme.primary }}>
          {formatPoints(round.points)}
        </ThemedText>
      </ThemedView>

      <Pitch
        formation={round.formation}
        starters={starters}
        renderSlot={(player, position, key) => (
          <FieldSlot
            key={key}
            player={player}
            position={position}
            badge={player ? formatPoints(player.points) : undefined}
            caption={
              player
                ? subbedOut.has(player.playerId)
                  ? 'substituído'
                  : !player.played
                    ? round.status === 'final'
                      ? 'não jogou'
                      : 'sem jogar ainda'
                    : (player.clubShortName ?? '')
                : undefined
            }
            faded={Boolean(player && !player.counts)}
            showStatus={false}
            onPress={player && open ? () => open(player.playerId) : undefined}
          />
        )}
      />

      <View style={styles.list}>
        <ThemedText type="smallBold" themeColor="textSecondary" style={styles.benchTitle}>
          Banco
        </ThemedText>
        {bench.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">
            Ninguém no banco.
          </ThemedText>
        ) : (
          bench.map((p) => (
            <PlayerLine
              key={p.playerId}
              player={p}
              replaced={p.subbedInFor ? byId.get(p.subbedInFor)?.name : undefined}
              onPress={open ? () => open(p.playerId) : undefined}
            />
          ))
        )}
      </View>
    </View>
  );
}

/** Abre a ficha do jogador. */
export function openPlayer(playerId: string, leagueId?: string) {
  router.push({
    pathname: '/jogador/[id]',
    params: leagueId ? { id: playerId, liga: leagueId } : { id: playerId },
  });
}

function PlayerLine({
  player,
  replaced,
  onPress,
}: {
  player: RoundPlayerDto;
  replaced?: string;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const note = replaced
    ? `entrou no lugar de ${replaced}`
    : player.played
      ? null
      : 'não entrou em campo';

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.faded}>
      <ThemedView
        type="backgroundElement"
        style={[styles.line, !player.counts && styles.faded]}
        accessibilityLabel={`${player.name}, ${formatPoints(player.points)} pontos`}>
        <ThemedText type="smallBold" style={styles.pos}>
          {player.position}
        </ThemedText>
        <ClubBadge url={player.clubBadgeUrl} shortName={player.clubShortName} size={22} />
        <View style={styles.flex}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {player.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {player.clubShortName ?? ''}
            {note ? ` · ${note}` : ''}
          </ThemedText>
        </View>
        <ThemedText
          type="label"
          style={{ fontSize: 18, color: player.counts ? theme.text : theme.textSecondary }}>
          {formatPoints(player.points)}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  flex: { flex: 1 },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.medium,
  },
  list: { gap: Spacing.one },
  benchTitle: { marginTop: Spacing.two },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.medium,
  },
  pos: { width: 32 },
  faded: { opacity: 0.6 },
});
