import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import type { StatItem } from './player-stats';

/**
 * Números lado a lado separados por filete, como a faixa de estatísticas de
 * uma transmissão. `highlight` pinta de ouro o primeiro (pontos).
 */
export function StatStrip({
  items,
  highlight = false,
  compact = false,
}: {
  items: StatItem[];
  highlight?: boolean;
  compact?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.strip}>
      {items.map((item, i) => (
        <View
          key={item.label}
          accessible
          accessibilityLabel={`${item.label}: ${item.value}`}
          style={[
            styles.cell,
            i > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: theme.border },
          ]}>
          <ThemedText
            type={compact ? 'subtitle' : 'title'}
            themeColor={highlight && i === 0 ? 'primary' : 'text'}
            style={styles.value}>
            {item.value}
          </ThemedText>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            numberOfLines={1}
            style={styles.label}>
            {item.label}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingHorizontal: Spacing.one, minWidth: 0 },
  value: { fontVariant: ['tabular-nums'] },
  label: { fontSize: 11, lineHeight: 14, textAlign: 'center' },
});
