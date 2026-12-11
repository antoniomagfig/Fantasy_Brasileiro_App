import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { selection } from '@/lib/haptics';

import type { RoundOption } from '../rounds';

/**
 * Régua de rodadas, como a de um app de resultados: número grande, a rodada
 * escolhida sublinhada em ouro e um ponto vermelho na que está ao vivo.
 */
export function RoundPicker({
  options,
  value,
  onChange,
}: {
  options: readonly RoundOption[];
  value: number | null;
  onChange(round: number): void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { borderBottomColor: theme.border }]}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.caption}>
        Rodada
      </ThemedText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.items}>
          {options.map((o) => {
            const selected = o.number === value;
            const live = o.status === 'live';
            return (
              <Pressable
                key={o.number}
                accessibilityRole="tab"
                accessibilityLabel={`Rodada ${o.number}${live ? ', ao vivo' : ''}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  if (!selected) {
                    selection();
                    onChange(o.number);
                  }
                }}
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <ThemedText
                  type="subtitle"
                  style={[styles.number, { color: selected ? theme.text : theme.textSecondary }]}>
                  {o.number}
                </ThemedText>
                {live ? <View style={[styles.live, { backgroundColor: theme.danger }]} /> : null}
                <View
                  style={[
                    styles.underline,
                    { backgroundColor: selected ? theme.primary : 'transparent' },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  caption: { paddingBottom: 2 },
  items: { flexDirection: 'row' },
  item: { minWidth: 44, minHeight: 44, alignItems: 'center', paddingTop: Spacing.one },
  number: { fontVariant: ['tabular-nums'], paddingHorizontal: Spacing.two },
  live: { position: 'absolute', top: 4, right: 4, width: 6, height: 6, borderRadius: 3 },
  underline: { alignSelf: 'stretch', height: 3, marginTop: Spacing.one },
  pressed: { opacity: 0.7 },
});
