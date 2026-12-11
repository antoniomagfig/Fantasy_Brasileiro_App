import { Pressable, StyleSheet, View } from 'react-native';

import type { DraftStateDto } from '@/api/generated';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type RoundBreakProps = {
  draft: DraftStateDto;
  myTeamId: string | null;
  isCommissioner: boolean;
  busy: boolean;
  onReady(ready: boolean): void;
  onStartRound(): void;
  onDisableBreaks(): void;
};

/**
 * Intervalo entre rodadas do draft: quem já está pronto, o "Estou pronto" e,
 * para o comissário, o botão que começa a próxima rodada. Quando todos os
 * times (fora do automático) ficam prontos, o servidor começa sozinho.
 */
export function RoundBreak({
  draft,
  myTeamId,
  isCommissioner,
  busy,
  onReady,
  onStartRound,
  onDisableBreaks,
}: RoundBreakProps) {
  const theme = useTheme();
  const nextRound = draft.currentPick?.round ?? 0;
  const ready = new Map(draft.teams.map((t) => [t.teamId, t.ready]));
  // Quem conta para "todos prontos": time com dono, fora do modo automático.
  const people = draft.order.filter((o) => o.ownerId && !o.autoDraft);
  const readyCount = people.filter((o) => ready.get(o.teamId)).length;
  const mine = draft.order.find((o) => o.teamId === myTeamId);
  const iAmReady = Boolean(myTeamId && ready.get(myTeamId));
  const counts = Boolean(mine && mine.ownerId && !mine.autoDraft);

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.headRow}>
        <View style={styles.flex}>
          <ThemedText type="subtitle">Intervalo</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            A rodada {nextRound} começa quando o comissário mandar ou quando todos estiverem
            prontos.
          </ThemedText>
        </View>
        <ThemedText type="title" style={styles.count} accessibilityLabel="Times prontos">
          {readyCount}/{people.length}
        </ThemedText>
      </View>

      <View style={styles.teams}>
        {draft.order.map((o) => {
          const isReady = ready.get(o.teamId) ?? false;
          const label =
            o.autoDraft || !o.ownerId ? 'automático' : isReady ? 'pronto' : 'aguardando';
          const on = isReady || o.autoDraft || !o.ownerId;
          return (
            <View
              key={o.teamId}
              style={[
                styles.team,
                {
                  borderColor: on ? theme.primary : theme.border,
                  backgroundColor: isReady ? theme.backgroundSelected : 'transparent',
                },
              ]}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {o.teamId === myTeamId ? `${o.teamName} (você)` : o.teamName}
              </ThemedText>
              <ThemedText type="small" style={{ color: on ? theme.primary : theme.textSecondary }}>
                {label}
              </ThemedText>
            </View>
          );
        })}
      </View>

      <View style={styles.actions}>
        {counts ? (
          <Button
            title={iAmReady ? 'Não estou pronto' : 'Estou pronto'}
            variant={iAmReady ? 'secondary' : 'primary'}
            loading={busy}
            onPress={() => onReady(!iAmReady)}
          />
        ) : null}
        {isCommissioner ? (
          <Button
            title={`Começar rodada ${nextRound}`}
            variant={counts && !iAmReady ? 'secondary' : 'primary'}
            loading={busy}
            onPress={onStartRound}
          />
        ) : null}
      </View>
      {isCommissioner ? (
        <Pressable accessibilityRole="button" hitSlop={8} disabled={busy} onPress={onDisableBreaks}>
          <ThemedText type="small" themeColor="primary" style={styles.underline}>
            Seguir sem pausas até o fim do draft
          </ThemedText>
        </Pressable>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, borderRadius: Radius.large, gap: Spacing.three },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  flex: { flex: 1 },
  count: { fontVariant: ['tabular-nums'] },
  teams: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  team: {
    borderWidth: 1,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    minWidth: 120,
    flexGrow: 1,
    flexBasis: 120,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  underline: { textDecorationLine: 'underline' },
});
