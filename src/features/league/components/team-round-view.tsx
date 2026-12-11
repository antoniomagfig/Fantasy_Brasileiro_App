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
import { SubArrow } from './sub-arrow';

/**
 * Pontuação de um time numa rodada: total, titulares no campo com os
 * pontos e o banco. Na substituição automática o reserva que entrou aparece
 * no campo com seta verde e o titular que saiu fica no banco com seta vermelha.
 */
export function TeamRoundView({ round, leagueId }: { round: TeamRoundDto; leagueId?: string }) {
  const theme = useTheme();
  // Toque no jogador abre a ficha dele (com a pontuação da liga).
  const open = leagueId ? (playerId: string) => openPlayer(playerId, leagueId) : undefined;
  const byId = new Map(round.players.map((p) => [p.playerId, p]));
  // Substituição automática: o reserva que entrou vai para o campo no lugar
  // do titular, e o titular desce para o banco marcado como substituído.
  const inFor = new Map(round.subs.map((s) => [s.out, s.in]));
  const cameIn = new Set(round.subs.map((s) => s.in));
  const starters = round.players
    .filter((p) => p.role === 'starter')
    .map((p) => {
      const sub = inFor.get(p.playerId);
      return (sub && byId.get(sub)) || p;
    });
  const bench = round.players
    .filter((p) => (p.role === 'bench' ? !cameIn.has(p.playerId) : inFor.has(p.playerId)))
    .sort(
      (a, b) =>
        Number(!inFor.has(a.playerId)) - Number(!inFor.has(b.playerId)) ||
        POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position),
    );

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
                ? cameIn.has(player.playerId)
                  ? 'veio do banco'
                  : !player.played
                    ? round.status === 'final'
                      ? 'não jogou'
                      : 'sem jogar ainda'
                    : (player.clubShortName ?? '')
                : undefined
            }
            faded={Boolean(player && !player.counts)}
            subbedIn={Boolean(player && cameIn.has(player.playerId))}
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
              replacedBy={(() => {
                const id = inFor.get(p.playerId);
                return id ? (byId.get(id)?.name ?? '') : undefined;
              })()}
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
  replacedBy,
  onPress,
}: {
  player: RoundPlayerDto;
  /** Titular substituído: nome do reserva que entrou no lugar dele. */
  replacedBy?: string;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const subbedOut = replacedBy !== undefined;
  const note = subbedOut
    ? replacedBy
      ? `saiu para ${replacedBy} entrar`
      : null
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
        style={[
          styles.line,
          !player.counts && !subbedOut && styles.faded,
          subbedOut && { borderLeftWidth: 3, borderLeftColor: theme.danger },
        ]}
        accessibilityLabel={`${player.name}, ${formatPoints(player.points)} pontos`}>
        <ThemedText type="smallBold" style={styles.pos}>
          {player.position}
        </ThemedText>
        <ClubBadge shortName={player.clubShortName} size={22} />
        <View style={styles.flex}>
          <View style={styles.nameRow}>
            {subbedOut ? <SubArrow direction="out" size={14} /> : null}
            <ThemedText type="smallBold" numberOfLines={1} style={styles.shrink}>
              {player.name}
            </ThemedText>
            {subbedOut ? (
              <ThemedText type="small" style={{ color: theme.danger }}>
                Substituído
              </ThemedText>
            ) : null}
          </View>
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
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  shrink: { flexShrink: 1 },
  faded: { opacity: 0.6 },
});
