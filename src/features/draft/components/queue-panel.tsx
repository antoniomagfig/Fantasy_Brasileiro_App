import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ClubBadge } from '@/components/club-badge';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { PressableScale } from '@/components/pressable-scale';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import {
  FORMATIONS,
  POSITION_LABELS,
  POSITIONS,
  countPositions,
  type Position,
  type PositionCounts,
} from '../rules';
import type { DraftQueue } from '../use-draft-queue';

/**
 * Minha fila de favoritos, na ordem de preferência. É o que a escolha
 * automática usa quando chega a minha vez sem eu escolher.
 */
type QueuePanelProps = {
  queue: DraftQueue;
  started: boolean;
  /** Dá para escolher agora (é a minha vez e o draft está correndo). */
  canPickNow?: boolean;
  picking?: boolean;
  pickError?: string | null;
  /** Posições que o meu time ainda pode escolher. */
  allowed?: readonly Position[];
  /** Quantos jogadores de cada posição o meu time já tem. */
  teamCounts?: PositionCounts;
  onPick?(playerId: string): void;
};

const PLURAL: Record<Position, string> = {
  GOL: 'goleiros',
  LAT: 'laterais',
  ZAG: 'zagueiros',
  MEI: 'meias',
  ATA: 'atacantes',
};

/** Quantos titulares da posição as formações pedem (menor e maior). */
const STARTERS: Record<Position, { min: number; max: number }> = Object.fromEntries(
  POSITIONS.map((p) => {
    const counts = Object.values(FORMATIONS).map((f) => f[p]);
    return [p, { min: Math.min(...counts), max: Math.max(...counts) }];
  }),
) as Record<Position, { min: number; max: number }>;

function startersText(p: Position): string {
  const { min, max } = STARTERS[p];
  if (max === 0) return '';
  return min === max ? `a formação pede ${min}` : `as formações pedem de ${min} a ${max}`;
}

export function QueuePanel({
  queue,
  started,
  canPickNow = false,
  picking = false,
  pickError,
  allowed,
  teamCounts,
  onPick,
}: QueuePanelProps) {
  const theme = useTheme();
  const { items } = queue;
  const [filter, setFilter] = useState<Position | null>(null);
  const fits = (position: string) => !allowed || (allowed as readonly string[]).includes(position);
  const favCounts = countPositions(items.map((i) => i.position));
  const team = teamCounts ?? countPositions([]);
  const inFilter = (item: { position: string }) => filter === null || item.position === filter;
  // Número na fila inteira: é a ordem que a escolha automática segue.
  const shown = items
    .map((item, i) => ({ item, rank: i + 1 }))
    .filter(({ item }) => inFilter(item));

  return (
    <View style={styles.container}>
      <ThemedText type="small" themeColor="textSecondary">
        {started
          ? 'Se a escolha for automática, o primeiro desta lista que ainda estiver livre e couber na sua formação é escolhido. Quem já foi escolhido sai da lista sozinho.'
          : 'Marque com a estrela os jogadores que você quer e ponha na ordem de preferência. Se o seu tempo acabar no draft, ou se você ligar a escolha automática, o primeiro desta lista que ainda estiver livre e couber na sua formação é escolhido.'}
      </ThemedText>

      {queue.loading ? <Loading rows={3} /> : null}
      {queue.error ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {queue.error}
        </ThemedText>
      ) : null}
      {canPickNow && items.length > 0 ? (
        <ThemedText type="smallBold" themeColor="primary">
          Sua vez: escolha direto daqui.
        </ThemedText>
      ) : null}
      {pickError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {pickError}
        </ThemedText>
      ) : null}

      {!queue.loading && items.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          Nenhum favorito ainda. Toque na estrela ao lado de um jogador na aba Jogadores.
        </ThemedText>
      ) : null}

      {items.length > 0 ? (
        <View style={styles.tabs} accessibilityRole="tablist">
          <PositionTab
            label="Todos"
            favorites={items.length}
            selected={filter === null}
            onPress={() => setFilter(null)}
          />
          {POSITIONS.map((p) => (
            <PositionTab
              key={p}
              label={p}
              a11y={POSITION_LABELS[p]}
              favorites={favCounts[p]}
              team={team[p]}
              blocked={started && !fits(p)}
              selected={filter === p}
              onPress={() => setFilter(p)}
            />
          ))}
        </View>
      ) : null}

      {filter && items.length > 0 ? (
        <ThemedView type="backgroundElement" style={styles.summary}>
          <ThemedText type="smallBold">
            {POSITION_LABELS[filter]}: {team[filter]} no seu time · {favCounts[filter]} nos
            favoritos
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {[
              startersText(filter) && `Entre os titulares, ${startersText(filter)}.`,
              started && !fits(filter)
                ? `Sua formação não aceita mais ${PLURAL[filter]}: eles serão pulados na escolha automática.`
                : null,
              'As setas trocam a ordem só entre os jogadores desta posição.',
            ]
              .filter(Boolean)
              .join(' ')}
          </ThemedText>
        </ThemedView>
      ) : null}

      {filter && items.length > 0 && shown.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          Nenhum {POSITION_LABELS[filter].toLowerCase()} nos favoritos.
        </ThemedText>
      ) : null}

      {shown.map(({ item, rank }, i) => (
        <ThemedView key={item.playerId} type="backgroundElement" style={styles.row}>
          <ThemedText type="code" themeColor="textSecondary" style={styles.rank}>
            {rank}
          </ThemedText>
          <ClubBadge shortName={item.clubShortName} size={24} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">{item.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {item.position} · {item.clubShortName ?? 'Sem clube'}
              {canPickNow && !fits(item.position) ? ' · não cabe na formação' : ''}
            </ThemedText>
          </View>
          {canPickNow && onPick ? (
            <Button
              title="Escolher"
              size="small"
              disabled={picking || !fits(item.position)}
              onPress={() => onPick(item.playerId)}
            />
          ) : null}
          {canPickNow ? null : (
            <>
              <IconButton
                icon="chevronUp"
                a11y={`Subir ${item.name}`}
                disabled={i === 0}
                onPress={() => queue.move(item.playerId, -1, inFilter)}
              />
              <IconButton
                icon="chevronDown"
                a11y={`Descer ${item.name}`}
                disabled={i === shown.length - 1}
                onPress={() => queue.move(item.playerId, 1, inFilter)}
              />
            </>
          )}
          <IconButton
            icon="close"
            a11y={`Tirar ${item.name} dos favoritos`}
            danger
            onPress={() => queue.remove(item.playerId)}
          />
        </ThemedView>
      ))}
      {queue.saving ? (
        <ThemedText type="small" themeColor="textSecondary">
          Salvando…
        </ThemedText>
      ) : null}
    </View>
  );
}

/** Subaba de posição: quantos favoritos e quantos o time já tem. */
function PositionTab({
  label,
  a11y,
  favorites,
  team,
  blocked,
  selected,
  onPress,
}: {
  label: string;
  a11y?: string;
  favorites: number;
  team?: number;
  blocked?: boolean;
  selected: boolean;
  onPress(): void;
}) {
  const theme = useTheme();
  const muted = selected ? theme.primary : theme.textSecondary;
  return (
    <PressableScale
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={
        team === undefined
          ? `${label}, ${favorites} favoritos`
          : `${a11y ?? label}: ${favorites} favoritos, ${team} no seu time${blocked ? ', não cabe mais na formação' : ''}`
      }
      hitSlop={2}
      onPress={onPress}
      style={[
        styles.tab,
        {
          backgroundColor: selected ? theme.backgroundSelected : theme.backgroundElement,
          borderColor: selected ? theme.primary : theme.outline,
        },
      ]}>
      <View style={[styles.tabInner, blocked && !selected && styles.blocked]}>
        <ThemedText type="label" style={{ color: selected ? theme.primary : theme.text }}>
          {label}
        </ThemedText>
        <ThemedText type="code" style={{ color: selected ? theme.primary : theme.text }}>
          {favorites}
        </ThemedText>
        <ThemedText type="small" style={[styles.tabTeam, { color: muted }]} numberOfLines={1}>
          {team === undefined ? 'fav.' : `time ${team}`}
        </ThemedText>
      </View>
    </PressableScale>
  );
}

function IconButton({
  icon,
  a11y,
  onPress,
  disabled,
  danger,
}: {
  icon: IconName;
  a11y: string;
  onPress(): void;
  disabled?: boolean;
  danger?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.icon,
        { borderColor: theme.border },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}>
      <Icon name={icon} size={18} color={danger ? theme.danger : theme.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  tabs: { flexDirection: 'row', gap: Spacing.one },
  tab: {
    flex: 1,
    minHeight: 44,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  tabInner: { alignItems: 'center' },
  tabTeam: { fontSize: 11, lineHeight: 14 },
  blocked: { opacity: 0.4 },
  summary: { padding: Spacing.two, borderRadius: Radius.medium, gap: Spacing.half },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.medium,
  },
  rank: { width: 28, textAlign: 'center' },
  flex: { flex: 1 },
  icon: {
    width: 36,
    height: 36,
    borderRadius: Radius.small,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.3 },
  pressed: { opacity: 0.6 },
});
