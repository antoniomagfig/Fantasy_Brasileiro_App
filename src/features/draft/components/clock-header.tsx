import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import type { DraftStateDto } from '@/api/generated';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { pickLabel } from '../rules';
import { FadeIn } from './fade-in';
import { formatSeconds, useCountdown } from '../use-countdown';
import type { RealtimeStatus } from '../use-draft-room';

type ClockHeaderProps = {
  draft: DraftStateDto;
  myTeamId: string | null;
  clockOffsetMs: number;
  realtime: RealtimeStatus;
  isCommissioner: boolean;
  busy: boolean;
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
  myTeamId,
  clockOffsetMs,
  realtime,
  isCommissioner,
  busy,
  onPause,
  onResume,
  onToggleAuto,
}: ClockHeaderProps) {
  const theme = useTheme();
  const current = draft.currentPick;
  const remaining = useCountdown(current?.deadline, clockOffsetMs);
  // Até clockStartsAt a sala anuncia a escolha anterior; o relógio fica parado no tempo cheio.
  const untilStart = useCountdown(current?.clockStartsAt, clockOffsetMs);
  const announcing = draft.status === 'live' && untilStart !== null && untilStart > 0;
  const roundBreak = draft.status === 'paused' && draft.pauseReason === 'round_break';
  const teamCount = draft.order.length;
  const onClock = current ? draft.order.find((o) => o.teamId === current.teamId) : undefined;
  const myTurn = Boolean(current && myTeamId && current.teamId === myTeamId);
  const myOrder = draft.order.find((o) => o.teamId === myTeamId);
  const [showAutoHelp, setShowAutoHelp] = useState(false);
  const orderNote =
    draft.order.length > 0
      ? myOrder
        ? `Ordem sorteada: você escolhe em ${myOrder.slot}º.`
        : 'Ordem sorteada.'
      : 'A ordem ainda não foi sorteada.';

  const fullMs =
    current?.deadline && current.clockStartsAt
      ? Date.parse(current.deadline) - Date.parse(current.clockStartsAt)
      : null;
  const shownMs =
    draft.status === 'paused'
      ? (draft.pausedRemainingMs ?? null)
      : announcing && fullMs !== null
        ? fullMs
        : (remaining ?? null);
  // No draft simulado o relógio fica sempre perto de zero: sem alarme vermelho.
  const urgent =
    shownMs !== null && shownMs <= 10_000 && draft.status === 'live' && !draft.simulated;

  return (
    <ThemedView
      type={myTurn ? 'backgroundSelected' : 'backgroundElement'}
      style={[styles.card, myTurn && { borderColor: theme.primary, borderWidth: 2 }]}>
      <View style={styles.row}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {roundBreak
            ? 'Intervalo do draft'
            : STATUS_TEXT[
                draft.status === 'scheduled' && !draft.scheduledAt ? 'not_scheduled' : draft.status
              ]}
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
          <FadeIn key={`${current?.pickNo ?? 0}-${roundBreak}`} style={styles.flex}>
            {roundBreak ? (
              <>
                <ThemedText type="subtitle">Fim da rodada {(current?.round ?? 1) - 1}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {myTurn ? 'Você' : (onClock?.teamName ?? 'O próximo time')} abre a rodada{' '}
                  {current?.round ?? ''}.
                </ThemedText>
              </>
            ) : (
              <>
                <ThemedText type="subtitle" style={myTurn && { color: theme.primary }}>
                  {myTurn ? 'Sua vez!' : (onClock?.teamName ?? '…')}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {myTurn
                    ? announcing
                      ? 'Prepare-se: o relógio já vai começar.'
                      : 'Escolha um jogador na lista ou nos favoritos.'
                    : announcing
                      ? 'é o próximo'
                      : 'está escolhendo'}
                  {onClock?.autoDraft ? ' · escolha automática' : ''}
                </ThemedText>
              </>
            )}
          </FadeIn>
          <ThemedText
            type="title"
            accessibilityLabel="Tempo restante"
            style={[
              styles.clock,
              urgent && { color: theme.danger },
              (announcing || draft.status === 'paused') && { color: theme.textSecondary },
            ]}>
            {shownMs === null
              ? '–'
              : shownMs === 0 && draft.status === 'live'
                ? '…'
                : formatSeconds(shownMs)}
          </ThemedText>
        </View>
      ) : null}

      {draft.simulated && draft.status === 'live' ? (
        <View style={[styles.simulated, { borderLeftColor: theme.primary }]}>
          <ThemedText type="smallBold">Draft simulado</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Todos estão na escolha automática: as escolhas saem sozinhas, pelos favoritos de cada
            um.
            {myOrder
              ? ' Para voltar a escolher, desligue a sua escolha automática. Na sua vez você ganha o tempo inteiro.'
              : ''}
          </ThemedText>
        </View>
      ) : null}

      {draft.status === 'scheduled' || draft.status === 'not_scheduled' ? (
        <ThemedText themeColor="textSecondary">
          {draft.waitingForCommissioner
            ? 'Passou do horário marcado, aguardando o comissário iniciar.'
            : 'Sala de espera.'}{' '}
          {orderNote}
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
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="O que é a escolha automática?"
                hitSlop={8}
                onPress={() => setShowAutoHelp((v) => !v)}>
                <ThemedText type="small" themeColor="primary" style={styles.underline}>
                  {showAutoHelp ? 'fechar' : 'o que é?'}
                </ThemedText>
              </Pressable>
            </View>
          ) : (
            <View style={styles.flex} />
          )}
          {isCommissioner ? (
            draft.status === 'live' ? (
              <Button title="Pausar" variant="secondary" loading={busy} onPress={onPause} />
            ) : draft.status === 'paused' && !roundBreak ? (
              <Button title="Retomar" loading={busy} onPress={onResume} />
            ) : null
          ) : null}
        </View>
      ) : null}
      {showAutoHelp ? <AutoDraftHelp pickSeconds={draft.pickSeconds} /> : null}
    </ThemedView>
  );
}

/** Explica a escolha automática e o que acontece quando o tempo acaba. */
export function AutoDraftHelp({ pickSeconds }: { pickSeconds?: number }) {
  const time = pickSeconds ? `${pickSeconds} s` : 'o tempo da liga';
  return (
    <View style={styles.help}>
      <ThemedText type="small">
        <ThemedText type="smallBold">Ligada:</ThemedText> o servidor escolhe por você assim que
        chega a sua vez, sem esperar o relógio. Bom para quando você precisa sair.
      </ThemedText>
      <ThemedText type="small">
        <ThemedText type="smallBold">Desligada:</ThemedText> você tem {time} para escolher. Se o
        tempo acabar, o servidor escolhe por você do mesmo jeito, e o draft segue. Depois de 2
        escolhas seguidas por tempo esgotado, a escolha automática liga sozinha; ela desliga quando
        você escolher alguém.
      </ThemedText>
      <ThemedText type="small">
        <ThemedText type="smallBold">Quem é escolhido:</ThemedText> o primeiro dos seus favoritos
        que ainda estiver livre e couber na sua formação. Sem favoritos, o jogador livre que mais
        pontuou na temporada passada (lesionados e suspensos ficam por último).
      </ThemedText>
      <ThemedText type="small">
        <ThemedText type="smallBold">Todos ligados:</ThemedText> o draft é simulado. As escolhas
        saem a cada 1 ou 2 segundos, sem pausa entre rodadas, até alguém desligar a sua.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  help: { gap: Spacing.one },
  simulated: { gap: Spacing.one, borderLeftWidth: 3, paddingLeft: Spacing.two },
  underline: { textDecorationLine: 'underline' },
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
