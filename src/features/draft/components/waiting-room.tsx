import { StyleSheet, View } from 'react-native';

import type { DraftStateDto } from '@/api/generated';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type WaitingRoomProps = {
  draft: DraftStateDto;
  myTeamId: string | null;
  isCommissioner: boolean;
  /** Times com a sala aberta agora; null = sem tempo real, não dá para saber. */
  onlineTeamIds: ReadonlySet<string> | null;
  busy: boolean;
  onReady(ready: boolean): void;
  /** Topar (ou desistir de) simular o draft: liga ou desliga a escolha automática. */
  onSimulate(enabled: boolean): void;
  onStart(): void;
};

/** Ritmo do draft simulado no servidor: uma escolha a cada 1 a 2 s. */
const SIMULATED_PICK_S = 1.5;

/**
 * Antes do draft: quem já está pronto, quem está com a sala aberta e o botão
 * "Estou pronto". O comissário inicia quando quiser, mesmo sem todos prontos.
 * Se todo mundo topar simular (escolha automática ligada), o draft roda
 * sozinho pelos favoritos de cada um.
 */
export function WaitingRoom({
  draft,
  myTeamId,
  isCommissioner,
  onlineTeamIds,
  busy,
  onReady,
  onSimulate,
  onStart,
}: WaitingRoomProps) {
  const theme = useTheme();
  const teams = [...draft.teams].sort(
    (a, b) => (a.draftSlot ?? 99) - (b.draftSlot ?? 99) || a.teamName.localeCompare(b.teamName),
  );
  const readyCount = teams.filter((t) => t.ready).length;
  const mine = teams.find((t) => t.teamId === myTeamId);
  const allReady = teams.length > 0 && readyCount === teams.length;
  const orderDrawn = Boolean(draft.orderDrawnAt);
  const agreed = teams.filter((t) => t.autoDraft).length;
  const simulated = draft.simulated;
  const simMinutes = Math.max(
    1,
    Math.round((teams.length * draft.rosterSize * SIMULATED_PICK_S) / 60),
  );

  let status: string;
  if (draft.waitingForCommissioner) {
    status = isCommissioner
      ? 'Passou do horário marcado. Comece o draft quando quiser.'
      : 'Passou do horário marcado, aguardando o comissário iniciar.';
  } else if (draft.scheduledAt) {
    status = `Marcado para ${new Date(draft.scheduledAt).toLocaleString('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })}. O draft só começa quando o comissário iniciar.`;
  } else {
    status = 'Sem horário marcado. O draft começa quando o comissário iniciar.';
  }

  return (
    <View style={styles.container}>
      <ThemedText
        type={draft.waitingForCommissioner ? 'smallBold' : 'small'}
        style={draft.waitingForCommissioner ? { color: theme.accent } : undefined}>
        {status}
      </ThemedText>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {readyCount} de {teams.length} prontos
        {onlineTeamIds ? ` · ${onlineTeamIds.size} na sala` : ''}
      </ThemedText>

      {teams.map((t) => {
        const isMine = t.teamId === myTeamId;
        const online = onlineTeamIds?.has(t.teamId) ?? null;
        return (
          <ThemedView
            key={t.teamId}
            type={isMine ? 'backgroundSelected' : 'backgroundElement'}
            style={styles.row}>
            {online === null ? null : (
              <View
                accessibilityLabel={online ? 'Na sala' : 'Fora da sala'}
                style={[styles.dot, { backgroundColor: online ? theme.primary : theme.border }]}
              />
            )}
            <View style={styles.flex}>
              <ThemedText type={isMine ? 'smallBold' : 'small'}>
                {t.draftSlot ? `${t.draftSlot}º · ` : ''}
                {t.teamName}
                {isMine ? ' (você)' : ''}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.ownerName ?? 'sem dono'}
                {t.isCommissioner ? ' · comissário' : ''}
                {online === null ? '' : online ? ' · na sala' : ' · fora da sala'}
                {t.autoDraft ? ' · topou simular' : ''}
              </ThemedText>
            </View>
            <View style={styles.readyState}>
              {t.ready ? <Icon name="check" size={16} color={theme.primary} /> : null}
              <ThemedText
                type="smallBold"
                style={{ color: t.ready ? theme.primary : theme.textSecondary }}>
                {t.ready ? 'Pronto' : 'Aguardando'}
              </ThemedText>
            </View>
          </ThemedView>
        );
      })}

      <View
        style={[styles.simulate, { borderLeftColor: simulated ? theme.primary : theme.border }]}>
        <ThemedText type="smallBold">Simular o draft</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Se todo mundo topar, o draft roda sozinho: cada time leva os seus favoritos, na ordem, e
          depois o melhor jogador livre. Uma escolha a cada 1 ou 2 segundos, cerca de {simMinutes}{' '}
          min nesta liga. Quem desistir, antes ou durante, volta a escolher no tempo normal.
        </ThemedText>
        <ThemedText
          type="smallBold"
          style={{ color: simulated ? theme.primary : theme.textSecondary }}>
          {simulated ? 'Todos toparam simular.' : `${agreed} de ${teams.length} toparam simular`}
        </ThemedText>
        {mine ? (
          <View style={styles.actions}>
            <Button
              title={mine.autoDraft ? 'Desistir de simular' : 'Topar simular o draft'}
              variant={mine.autoDraft ? 'ghost' : 'secondary'}
              size="small"
              loading={busy}
              onPress={() => onSimulate(!mine.autoDraft)}
            />
          </View>
        ) : null}
        {mine && !mine.autoDraft ? (
          <ThemedText type="small" themeColor="textSecondary">
            Antes de topar, monte seus favoritos na aba Favoritos.
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.actions}>
        {mine ? (
          <Button
            title={mine.ready ? 'Não estou pronto' : 'Estou pronto'}
            variant={mine.ready ? 'secondary' : 'primary'}
            loading={busy}
            onPress={() => onReady(!mine.ready)}
          />
        ) : null}
        {isCommissioner ? (
          <Button
            title={
              simulated
                ? 'Simular o draft agora'
                : allReady
                  ? 'Todos prontos: começar o draft'
                  : 'Começar o draft agora'
            }
            variant={
              simulated || allReady || draft.waitingForCommissioner ? 'primary' : 'secondary'
            }
            loading={busy}
            disabled={!orderDrawn}
            onPress={onStart}
          />
        ) : null}
      </View>
      {isCommissioner && !orderDrawn ? (
        <ThemedText type="small" themeColor="textSecondary">
          Sorteie a ordem primeiro, na aba Ordem.
        </ThemedText>
      ) : isCommissioner && simulated ? (
        <ThemedText type="small" themeColor="textSecondary">
          Todos toparam: ao começar, as escolhas saem sozinhas, sem pausa entre rodadas.
        </ThemedText>
      ) : isCommissioner && !allReady ? (
        <ThemedText type="small" themeColor="textSecondary">
          Você pode começar mesmo sem todos prontos. Quem não estiver na sala tem a vez escolhida
          automaticamente quando o tempo acabar.
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  readyState: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  container: { gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radius.medium,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  simulate: { gap: Spacing.one, borderLeftWidth: 3, paddingLeft: Spacing.two },
  flex: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
