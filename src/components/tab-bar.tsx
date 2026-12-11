import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { selection } from '@/lib/haptics';

type TabBarProps<T extends string> = {
  tabs: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange(tab: T): void;
  /** Encosta nas bordas da tela (padrão). Desligue quando o pai não tem padding. */
  bleed?: boolean;
};

/**
 * Abas principais de uma tela (texto condensado com sublinhado dourado). Ocupam a largura
 * toda quando cabem e rolam de lado no celular estreito. Para escolher entre
 * duas ou três vistas dentro de uma aba, use SegmentedControl; para filtros, Chip.
 * Por padrão encosta nas bordas da tela (a margem negativa desfaz o padding de
 * Spacing.three da tela), para caberem cinco abas num celular estreito.
 */
export function TabBar<T extends string>({
  tabs,
  labels,
  value,
  onChange,
  bleed = true,
}: TabBarProps<T>) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, bleed && styles.bleed, { borderBottomColor: theme.border }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        {tabs.map((t) => {
          const selected = t === value;
          return (
            <Pressable
              key={t}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => {
                if (!selected) {
                  selection();
                  onChange(t);
                }
              }}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
              <ThemedText
                type="label"
                numberOfLines={1}
                style={[styles.label, { color: selected ? theme.text : theme.textSecondary }]}>
                {labels[t]}
              </ThemedText>
              <View
                style={[
                  styles.indicator,
                  { backgroundColor: selected ? theme.primary : 'transparent' },
                ]}
              />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderBottomWidth: StyleSheet.hairlineWidth },
  bleed: { marginHorizontal: -Spacing.three },
  content: { flexGrow: 1, flexDirection: 'row', paddingHorizontal: Spacing.one },
  tab: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 44,
    paddingHorizontal: Spacing.two,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  label: { fontSize: 17, lineHeight: 20 },
  indicator: { alignSelf: 'stretch', height: 3, marginBottom: -1 },
  pressed: { opacity: 0.7 },
});
