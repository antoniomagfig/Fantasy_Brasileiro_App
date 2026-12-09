import { StyleSheet, View } from 'react-native';

import type { DraftOrderItemDto, DraftPickDto } from '@/api/generated';
import { ClubBadge } from '@/components/club-badge';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { pickLabel } from '../rules';

type PickFeedProps = {
  picks: DraftPickDto[];
  order: DraftOrderItemDto[];
  myTeamId: string | null;
};

/** Escolhas feitas, da mais nova para a mais antiga. */
export function PickFeed({ picks, order, myTeamId }: PickFeedProps) {
  const theme = useTheme();
  const names = new Map(order.map((o) => [o.teamId, o.teamName]));
  const recent = [...picks].reverse();

  if (recent.length === 0) {
    return (
      <ThemedText themeColor="textSecondary">Nenhuma escolha ainda. Elas aparecem aqui.</ThemedText>
    );
  }

  return (
    <View style={styles.container}>
      {recent.map((p) => (
        <View key={p.pickNo} style={[styles.row, { borderColor: theme.border }]}>
          <ThemedText type="code" themeColor="textSecondary" style={styles.label}>
            {pickLabel(p.pickNo, order.length || 1)}
          </ThemedText>
          <ClubBadge url={p.clubBadgeUrl} shortName={p.clubShortName} size={24} />
          <View style={styles.flex}>
            <ThemedText>
              {p.playerName}{' '}
              <ThemedText type="small" themeColor="textSecondary">
                {p.position} · {p.clubShortName ?? 'Sem clube'}
              </ThemedText>
            </ThemedText>
            <ThemedText
              type="small"
              themeColor={p.teamId === myTeamId ? 'primary' : 'textSecondary'}>
              {names.get(p.teamId) ?? 'Time'}
              {p.madeBy === 'auto' ? ' · escolha automática' : ''}
            </ThemedText>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  row: {
    flexDirection: 'row',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  label: { width: 48 },
  flex: { flex: 1 },
});
