import { StyleSheet, View } from 'react-native';

import type { DraftStateDto } from '@/api/generated';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { draftRound, nextPicksForSlot, pickLabel, slotForPick } from '../rules';

type OrderBoardProps = {
  draft: DraftStateDto;
  myTeamId: string | null;
};

/**
 * Ordem snake da rodada atual (ímpar vai, par volta), com quem está na vez e
 * quando cada time escolhe de novo.
 */
export function OrderBoard({ draft, myTeamId }: OrderBoardProps) {
  const theme = useTheme();
  const teams = draft.order.length;
  if (teams === 0) {
    return (
      <ThemedText themeColor="textSecondary">A ordem é sorteada quando o draft começa.</ThemedText>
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
