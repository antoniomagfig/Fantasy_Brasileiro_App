import { StyleSheet, View } from 'react-native';

import type { DraftStateDto } from '@/api/generated';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { draftRound, nextPicksForSlot, pickLabel, slotForPick } from '../rules';

type OrderBoardProps = {
  draft: DraftStateDto;
  myTeamId: string | null;
  /** Só para o comissário, antes do início: sorteia (ou sorteia de novo). */
  onDrawOrder?: () => void;
  drawing?: boolean;
};

/**
 * Ordem snake da rodada atual (ímpar vai, par volta), com quem está na vez e
 * quando cada time escolhe de novo.
 */
export function OrderBoard({ draft, myTeamId, onDrawOrder, drawing }: OrderBoardProps) {
  const theme = useTheme();
  const teams = draft.order.length;
  const started = draft.status !== 'not_scheduled' && draft.status !== 'scheduled';
  const drawButton = onDrawOrder ? (
    <Button
      title={teams === 0 ? 'Sortear a ordem agora' : 'Sortear de novo'}
      variant={teams === 0 ? 'primary' : 'secondary'}
      loading={drawing}
      onPress={onDrawOrder}
    />
  ) : null;

  if (teams === 0) {
    return (
      <View style={styles.container}>
        <ThemedText themeColor="textSecondary">
          A ordem ainda não foi sorteada. O comissário pode sortear antes do draft; se não sortear,
          ela é sorteada quando o draft começar.
        </ThemedText>
        {drawButton}
      </View>
    );
  }

  if (!started) {
    const sorted = [...draft.order].sort((a, b) => a.slot - b.slot);
    return (
      <View style={styles.container}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          Ordem sorteada · cobrinha: na 2ª rodada a ordem volta (o último escolhe de novo).
        </ThemedText>
        {sorted.map((o) => {
          const mine = o.teamId === myTeamId;
          return (
            <ThemedView
              key={o.teamId}
              type={mine ? 'backgroundSelected' : 'backgroundElement'}
              style={[styles.row, mine && { borderColor: theme.primary, borderWidth: 2 }]}>
              <ThemedText type="code" themeColor="textSecondary" style={styles.label}>
                {o.slot}º
              </ThemedText>
              <View style={styles.flex}>
                <ThemedText type={mine ? 'smallBold' : 'small'}>
                  {o.teamName}
                  {mine ? ' (você)' : ''}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Escolhas {o.slot} e {2 * teams - o.slot + 1}
                  {o.autoDraft ? ' · automático' : ''}
                </ThemedText>
              </View>
            </ThemedView>
          );
        })}
        {drawButton}
      </View>
    );
  }

  const currentNo = draft.currentPick?.pickNo ?? draft.totalPicks + 1;
  const round = Math.min(
    draftRound(Math.min(currentNo, draft.totalPicks), teams),
    draft.rosterSize,
  );
  const first = (round - 1) * teams + 1;
  const bySlot = new Map(draft.order.map((o) => [o.slot, o]));
  const counts = new Map<string, number>();
  for (const p of draft.picks) counts.set(p.teamId, (counts.get(p.teamId) ?? 0) + 1);

  const rows = Array.from({ length: teams }, (_, i) => {
    const pickNo = first + i;
    return { pickNo, team: bySlot.get(slotForPick(pickNo, teams)) };
  });

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        Rodada {round} de {draft.rosterSize} · {round % 2 === 1 ? 'ida' : 'volta'} da cobrinha
      </ThemedText>
      {rows.map(({ pickNo, team }) => {
        if (!team) return null;
        const done = pickNo < currentNo;
        const now = pickNo === currentNo;
        const mine = team.teamId === myTeamId;
        const next = nextPicksForSlot(team.slot, teams, currentNo, draft.totalPicks, 1)[0];
        return (
          <ThemedView
            key={pickNo}
            type={now ? 'backgroundSelected' : 'backgroundElement'}
            style={[
              styles.row,
              now && { borderColor: theme.primary, borderWidth: 2 },
              done && styles.done,
            ]}>
            <ThemedText type="code" themeColor="textSecondary" style={styles.label}>
              {pickLabel(pickNo, teams)}
            </ThemedText>
            <View style={styles.flex}>
              <ThemedText type={mine ? 'smallBold' : 'small'}>
                {team.teamName}
                {mine ? ' (você)' : ''}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {plural(counts.get(team.teamId) ?? 0, 'jogador', 'jogadores')}
                {team.autoDraft ? ' · automático' : ''}
                {done && next ? ` · próxima: ${pickLabel(next, teams)}` : ''}
              </ThemedText>
            </View>
            {now ? (
              <ThemedText type="smallBold" themeColor="primary">
                na vez
              </ThemedText>
            ) : null}
          </ThemedView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.two,
    borderRadius: Radius.medium,
  },
  done: { opacity: 0.5 },
  label: { width: 48 },
  flex: { flex: 1 },
});

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}
