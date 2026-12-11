import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import type { LineupDto, LineupPlayerDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { EmptyState } from '@/components/empty-state';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Loading } from '@/components/loading';
import { Radius, Spacing } from '@/constants/theme';
import { POSITION_LABELS, POSITIONS } from '@/features/draft/rules';
import { PlayerPeek } from '@/features/player/player-peek';
import { useTheme } from '@/hooks/use-theme';

import { BenchJersey } from './components/bench-jersey';
import { FieldSlot } from './components/field-slot';
import { Pitch } from './components/pitch';
import { StatusTag } from './components/player-badge';
import { formatKickoff, formatRemaining } from './format';
import { FORMATION_CODES, lineupWarnings } from './lineup-rules';
import type { RealtimeStatus } from './use-league-events';
import { useLineup } from './use-lineup';
import { useNow } from './use-now';

const LOCKED_TEXT: Record<NonNullable<LineupDto['lockedReason']>, string> = {
  ROUND_LOCKED: 'Escalação travada: a rodada já começou. Dá para mexer de novo quando ela fechar.',
  LEAGUE_NOT_ACTIVE: 'A liga não está em andamento, então a escalação não muda.',
  TEAM_FROZEN: 'Time eliminado: a escalação está congelada.',
};

export const REALTIME_TEXT: Record<RealtimeStatus, string> = {
  off: 'Atualiza a cada 20 s',
  connecting: 'Conectando ao tempo real…',
  on: 'Ao vivo',
  error: 'Tempo real caiu, atualiza a cada 20 s',
};

/** Largura (do espaço da escalação) a partir da qual o campo e o banco ficam lado a lado. */
const WIDE = 760;

type Selected = { kind: 'starter' | 'bench'; player: LineupPlayerDto } | null;

/**
 * Escalação do meu time: formação, 11 titulares no campo e o banco. Tocar
 * num jogador mostra o resumo dele (pontos, jogos, scouts da posição) junto
 * dele; com a escalação aberta, tocar depois num jogador da mesma posição
 * do outro lado (titular/reserva) troca os dois. Edita até a trava da
 * próxima rodada (início do primeiro jogo).
 */
export function LineupEditor({ teamId }: { teamId: string }) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const wide = width >= WIDE;
  const lineup = useLineup(teamId);
  const { server, draft } = lineup;
  const [selected, setSelected] = useState<Selected>(null);

  if (lineup.loading && !server) return <Loading variant="card" />;
  if (!server || !draft) {
    return (
      <View style={styles.gap}>
        <EmptyState
          title="Não deu para abrir a escalação"
          description={lineup.error?.message ?? 'Tente de novo.'}
        />
        <Button title="Tentar de novo" onPress={() => void lineup.refresh()} />
      </View>
    );
  }

  const editable = server.editable && !lineup.lockedByClock && !lineup.outdated;

  function press(kind: 'starter' | 'bench', player: LineupPlayerDto) {
    // Travada: o toque só abre o resumo do jogador.
    if (!editable || !selected || selected.kind === kind) {
      setSelected(selected?.player.playerId === player.playerId ? null : { kind, player });
      return;
    }
    if (selected.player.position !== player.position) {
      setSelected({ kind, player });
      return;
    }
    const starter = kind === 'starter' ? player : selected.player;
    const reserve = kind === 'bench' ? player : selected.player;
    lineup.swap(starter.playerId, reserve.playerId);
    setSelected(null);
  }

  const isTarget = (kind: 'starter' | 'bench', p: LineupPlayerDto) =>
    Boolean(
      editable && selected && selected.kind !== kind && selected.player.position === p.position,
    );

  const peek = (kind: 'starter' | 'bench') =>
    selected?.kind === kind ? (
      <PlayerPeek
        player={selected.player}
        leagueId={server.leagueId}
        hint={
          editable
            ? `Para trocar, toque num ${kind === 'starter' ? 'reserva' : 'titular'} (${POSITION_LABELS[selected.player.position]}).`
            : undefined
        }
        onClose={() => setSelected(null)}
      />
    ) : null;

  const warnings = lineupWarnings(draft);

  const header = (
    <RoundHeader lineup={server} lockedByClock={lineup.lockedByClock} realtime={lineup.realtime} />
  );

  const field = (
    <View style={styles.gap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        {FORMATION_CODES.map((code) => (
          <Chip
            key={code}
            label={code}
            selected={draft.formation === code}
            onPress={
              editable
                ? () => {
                    setSelected(null);
                    lineup.setFormation(code);
                  }
                : undefined
            }
          />
        ))}
      </ScrollView>
      <ThemedText type="small" themeColor="textSecondary">
        {selected
          ? editable
            ? `Agora toque num ${selected.kind === 'starter' ? 'reserva' : 'titular'} (${POSITION_LABELS[selected.player.position]}) para trocar com ${selected.player.name}.`
            : `Resumo de ${selected.player.name} ${selected.kind === 'starter' ? 'embaixo do campo' : 'no banco'}.`
          : editable
            ? 'Toque num jogador para ver os números dele. Para trocar, toque num titular e depois num reserva da mesma posição.'
            : 'Toque num jogador para ver os números dele.'}
      </ThemedText>
      <Pitch
        formation={draft.formation}
        starters={draft.starters}
        renderSlot={(player, position, key) => (
          <FieldSlot
            key={key}
            player={player}
            position={position}
            selected={Boolean(player && selected?.player.playerId === player.playerId)}
            target={Boolean(player && isTarget('starter', player))}
            onPress={player ? () => press('starter', player) : undefined}
          />
        )}
      />
      {peek('starter')}
      {warnings.length > 0 ? (
        <View style={styles.warnings}>
          {warnings.map((w) => (
            <ThemedText key={w} type="small" style={{ color: theme.danger }}>
              {w}
            </ThemedText>
          ))}
        </View>
      ) : null}
    </View>
  );

  const bench = (
    <View style={styles.gap}>
      <ThemedText type="subtitle">Banco ({draft.bench.length})</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Titular que não entrar em campo é trocado pelo reserva da mesma posição que fizer mais
        pontos na rodada. Reserva com 0 ou pontos negativos não entra: o titular fica com 0.
      </ThemedText>
      {draft.bench.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          Ninguém no banco.
        </ThemedText>
      ) : (
        [...draft.bench]
          .sort((a, b) => POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position))
          .map((p) => (
            <View key={p.playerId} style={styles.benchItem}>
              <BenchRow
                player={p}
                selected={selected?.player.playerId === p.playerId}
                target={isTarget('bench', p)}
                onPress={() => press('bench', p)}
              />
              {selected?.player.playerId === p.playerId ? peek('bench') : null}
            </View>
          ))
      )}
    </View>
  );

  const outdatedBanner = (
    <ThemedView
      type="backgroundSelected"
      style={[styles.banner, { borderColor: theme.accent }]}
      accessibilityRole="alert">
      <ThemedText type="smallBold">Escalação desatualizada</ThemedText>
      <ThemedText type="small">
        Ela foi salva em outro aparelho depois que você começou a mexer aqui. Recarregue para ver a
        versão atual (as mudanças desta tela serão descartadas).
      </ThemedText>
      <Button
        title="Recarregar"
        onPress={() => {
          setSelected(null);
          lineup.reload();
        }}
      />
    </ThemedView>
  );

  const actions = lineup.outdated ? (
    outdatedBanner
  ) : editable ? (
    <View style={styles.actions}>
      {lineup.saveError ? (
        <ThemedText type="small" style={{ color: theme.danger }}>
          {lineup.saveError}
        </ThemedText>
      ) : null}
      <View style={styles.row}>
        <Button
          title="Desfazer"
          variant="secondary"
          disabled={!lineup.dirty || lineup.saving}
          onPress={() => {
            setSelected(null);
            lineup.reload();
          }}
          style={styles.flex}
        />
        <Button
          title={lineup.dirty ? 'Salvar escalação' : 'Escalação salva'}
          disabled={!lineup.dirty}
          loading={lineup.saving}
          onPress={() => void lineup.save()}
          style={styles.flex}
        />
      </View>
    </View>
  ) : lineup.saveError ? (
    <ThemedText type="small" style={{ color: theme.danger }}>
      {lineup.saveError}
    </ThemedText>
  ) : null;

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  if (wide) {
    return (
      <View style={styles.gap} onLayout={onLayout}>
        {header}
        <View style={styles.columns}>
          <View style={[styles.flex, styles.gap]}>
            {field}
            {actions}
          </View>
          <View style={styles.flex}>{bench}</View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.gap} onLayout={onLayout}>
      {header}
      {field}
      {actions}
      {bench}
    </View>
  );
}

function RoundHeader({
  lineup,
  lockedByClock,
  realtime,
}: {
  lineup: LineupDto;
  lockedByClock: boolean;
  realtime: RealtimeStatus;
}) {
  const theme = useTheme();
  const now = useNow(1_000);
  const round = lineup.nextRound;
  const locksAt = round?.locksAt ? Date.parse(round.locksAt) : NaN;
  const remaining = Number.isNaN(locksAt) ? null : locksAt - now;
  const editable = lineup.editable && !lockedByClock;
  const urgent = editable && remaining !== null && remaining <= 3_600_000;

  let status: string;
  if (!editable) {
    status = lineup.lockedReason
      ? LOCKED_TEXT[lineup.lockedReason]
      : 'Escalação travada: a rodada já começou.';
  } else if (round?.locksAt && remaining !== null) {
    status = `Dá para mexer até ${formatKickoff(round.locksAt)} (faltam ${formatRemaining(remaining)}).`;
  } else {
    status = 'Ainda sem horário do primeiro jogo da rodada.';
  }

  return (
    <ThemedView
      type="backgroundElement"
      style={[styles.card, urgent && { borderColor: theme.accent, borderWidth: 2 }]}>
      <View style={styles.row}>
        <ThemedText type="smallBold" style={styles.flex}>
          {round ? `Escalação da rodada ${round.number}` : 'Escalação'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {REALTIME_TEXT[realtime]}
        </ThemedText>
      </View>
      <ThemedText type="small" style={!editable ? { color: theme.danger } : undefined}>
        {status}
      </ThemedText>
    </ThemedView>
  );
}

function BenchRow({
  player,
  selected,
  target,
  onPress,
}: {
  player: LineupPlayerDto;
  selected: boolean;
  target: boolean;
  onPress?: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ selected }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.benchRow,
        {
          backgroundColor: selected ? theme.backgroundSelected : 'transparent',
          borderColor: target ? theme.primary : 'transparent',
          borderBottomColor: target ? theme.primary : theme.border,
          borderLeftColor: selected || target ? theme.primary : 'transparent',
        },
        target && !selected && styles.dashed,
        pressed && styles.pressed,
      ]}>
      <BenchJersey position={player.position} clubShortName={player.clubShortName} />
      <View style={styles.flex}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {player.name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {player.clubShortName ?? 'Sem clube'}
        </ThemedText>
      </View>
      <StatusTag status={player.status} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.three },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  columns: { flexDirection: 'row', gap: Spacing.four, alignItems: 'flex-start' },
  chips: { flexDirection: 'row', gap: Spacing.two },
  card: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.one },
  banner: {
    padding: Spacing.three,
    borderRadius: Radius.medium,
    gap: Spacing.two,
    borderWidth: 2,
  },
  warnings: { gap: Spacing.half },
  actions: { gap: Spacing.two },
  benchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two + Spacing.one,
    paddingHorizontal: Spacing.two,
    borderWidth: 1,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: 3,
  },
  benchItem: { gap: Spacing.two },
  dashed: { borderStyle: 'dashed' },
  pressed: { opacity: 0.7 },
});
