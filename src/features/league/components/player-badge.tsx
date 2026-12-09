import { StyleSheet, View } from 'react-native';

import type { LineupPlayerDto } from '@/api/generated';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export const STATUS_LABELS: Record<LineupPlayerDto['status'], string | null> = {
  active: null,
  doubtful: 'Dúvida',
  injured: 'Contundido',
  suspended: 'Suspenso',
  left: 'Fora do clube',
};

/** Etiqueta de status (dúvida, contundido...). Nada quando está tudo certo. */
export function StatusTag({ status }: { status: LineupPlayerDto['status'] }) {
  const theme = useTheme();
  const label = STATUS_LABELS[status];
  if (!label) return null;
  const color = status === 'doubtful' ? theme.accent : theme.danger;
  return (
    <View style={[styles.tag, { borderColor: color }]}>
      <ThemedText type="small" style={[styles.tagText, { color }]}>
        {label}
      </ThemedText>
    </View>
  );
}

/** Pontos com uma casa, vírgula decimal. */
export function formatPoints(points: number | null | undefined): string {
  if (points === null || points === undefined) return '–';
  const fixed = Number.isInteger(Math.round(points * 100) / 10)
    ? points.toFixed(1)
    : points.toFixed(2);
  return fixed.replace('.', ',');
}

const styles = StyleSheet.create({
  tag: {
    borderWidth: 1,
    borderRadius: Radius.small,
    paddingHorizontal: Spacing.one,
    alignSelf: 'flex-start',
  },
  tagText: { fontSize: 11, lineHeight: 16, fontWeight: '700' },
});
