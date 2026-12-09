import { StyleSheet, Switch, View } from 'react-native';

import type { DraftStateDto, TeamDto } from '@/api/generated';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { pickLabel } from '../rules';
import { formatSeconds, useCountdown } from '../use-countdown';
import type { RealtimeStatus } from '../use-draft-room';

type ClockHeaderProps = {
  draft: DraftStateDto;
  teams: TeamDto[];
  myTeamId: string | null;
  clockOffsetMs: number;
  realtime: RealtimeStatus;
  isCommissioner: boolean;
  busy: boolean;
  onStart(): void;
  onPause(): void;
  onResume(): void;
  onToggleAuto(enabled: boolean): void;
};

const STATUS_TEXT: Record<DraftStateDto['status'], string> = {
  not_scheduled: 'Draft ainda não marcado',
  scheduled: 'Draft marcado',
  live: 'Draft ao vivo',
  paused: 'Draft pausado',
  done: 'Draft encerrado',
};

const REALTIME_TEXT: Record<RealtimeStatus, string> = {
  off: 'Atualiza a cada 3 s',
  connecting: 'Conectando ao tempo real…',
  on: 'Ao vivo',
  error: 'Tempo real caiu, atualiza a cada 3 s',
};

/** Topo da sala: quem está na vez, cronômetro, avisos e controles. */
export function ClockHeader({
  draft,
  teams,
  myTeamId,
  clockOffsetMs,
  realtime,
  isCommissioner,
  busy,
  onStart,
  onPause,
  onResume,
  onToggleAuto,
}: ClockHeaderProps) {
  const theme = useTheme();
  const current = draft.currentPick;
  const remaining = useCountdown(current?.deadline, clockOffsetMs);
  const teamCount = draft.order.length;
  const onClock = current ? draft.order.find((o) => o.teamId === current.teamId) : undefined;
  const myTurn = Boolean(current && myTeamId && current.teamId === myTeamId);
  const myOrder = draft.order.find((o) => o.teamId === myTeamId);

  const shownMs =
    draft.status === 'paused' ? (draft.pausedRemainingMs ?? null) : (remaining ?? null);
  const urgent = shownMs !== null && shownMs <= 10_000 && draft.status === 'live';

  return (
    <ThemedView
      type={myTurn ? 'backgroundSelected' : 'backgroundElement'}
      style={[styles.card, myTurn && { borderColor: theme.primary, borderWidth: 2 }]}>
      <View style={styles.row}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {STATUS_TEXT[draft.status]}
          {current && teamCount > 0
            ? ` · escolha ${pickLabel(current.pickNo, teamCount)} (${current.pickNo}/${draft.totalPicks})`
            : ''}
        </ThemedText>
        {draft.status === 'done' ? null : (
          <View style={styles.live}>
            <View
              style={[
                styles.dot,
                {
                  backgroundColor:
                    realtime === 'on'
                      ? theme.primary
                      : realtime === 'connecting'
                        ? theme.accent
                        : theme.textSecondary,
                },
              ]}
            />
            <ThemedText type="small" themeColor="textSecondary">
              {REALTIME_TEXT[realtime]}
            </ThemedText>
          </View>
        )}
      </View>

      {draft.status === 'live' || draft.status === 'paused' ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <ThemedText type="subtitle" style={myTurn && { color: theme.primary }}>
              {myTurn ? 'Sua vez!' : (onClock?.teamName ?? '…')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {myTurn ? 'Escolha um jogador na lista.' : 'está escolhendo'}
              {onClock?.autoDraft ? ' · escolha automática' : ''}
            </ThemedText>
          </View>
          <ThemedText
            type="title"
            accessibilityLabel="Tempo restante"
            style={[styles.clock, urgent && { color: theme.danger }]}>
            {shownMs === null
              ? '–'
              : shownMs === 0 && draft.status === 'live'
                ? '…'
                : formatSeconds(shownMs)}
          </ThemedText>
        </View>
      ) : null}

      {draft.status === 'scheduled' && draft.scheduledAt ? (
        <ThemedText>
          Começa em {new Date(draft.scheduledAt).toLocaleString('pt-BR')}. A ordem é sorteada na
          hora.
        </ThemedText>
      ) : null}
      {draft.status === 'not_scheduled' ? (
        <ThemedText themeColor="textSecondary">
          {isCommissioner
            ? 'Você é o comissário: comece o draft quando todos os times tiverem entrado.'
            : 'Espere o comissário marcar ou começar o draft.'}{' '}
          {teams.length} times na liga.
        </ThemedText>
      ) : null}
      {draft.status === 'done' ? (
        <ThemedText themeColor="textSecondary">
          Todos os elencos estão completos. A escalação inicial já foi montada.
        </ThemedText>
      ) : null}

      {(myOrder || isCommissioner) && draft.status !== 'done' ? (
        <View style={styles.row}>
          {myOrder ? (
            <View style={[styles.auto, styles.flex]}>
              <Switch
                value={myOrder.autoDraft}
                disabled={busy}
                onValueChange={onToggleAuto}
                accessibilityLabel="Escolha automática"
                accessibilityHint="Ligada, o servidor escolhe por você assim que chegar sua vez"
                trackColor={{ true: theme.primary, false: theme.border }}
                thumbColor={theme.background}
              />
              <ThemedText type="small">Escolha automática</ThemedText>
            </View>
          ) : (
            <View style={styles.flex} />
          )}
          {isCommissioner ? (
            draft.status === 'live' ? (
              <Button title="Pausar" variant="secondary" loading={busy} onPress={onPause} />
            ) : draft.status === 'paused' ? (
              <Button title="Retomar" loading={busy} onPress={onResume} />
            ) : (
              <Button title="Começar o draft agora" loading={busy} onPress={onStart} />
            )
          ) : null}
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  flex: { flex: 1, minWidth: 140 },
  live: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  dot: { width: 8, height: 8, borderRadius: 4 },
  clock: { fontVariant: ['tabular-nums'], minWidth: 80, textAlign: 'right' },
  auto: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
