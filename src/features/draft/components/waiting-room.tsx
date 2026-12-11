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
  onStart(): void;
};

/**
 * Antes do draft: quem já está pronto, quem está com a sala aberta e o botão
 * "Estou pronto". O comissário inicia quando quiser, mesmo sem todos prontos.
 */
export function WaitingRoom({
  draft,
  myTeamId,
  isCommissioner,
  onlineTeamIds,
  busy,
  onReady,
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
            title={allReady ? 'Todos prontos: começar o draft' : 'Começar o draft agora'}
            variant={allReady || draft.waitingForCommissioner ? 'primary' : 'secondary'}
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
  flex: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
