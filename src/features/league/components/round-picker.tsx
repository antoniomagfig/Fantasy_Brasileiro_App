import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/chip';
import { Spacing } from '@/constants/theme';

import type { RoundOption } from '../rounds';

/** Fileira rolável de rodadas ("R12 · ao vivo"). */
export function RoundPicker({
  options,
  value,
  onChange,
}: {
  options: readonly RoundOption[];
  value: number | null;
  onChange(round: number): void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.chips}>
        {options.map((o) => (
          <Chip
            key={o.number}
            label={o.status === 'live' ? `R${o.number} · ao vivo` : `R${o.number}`}
            selected={o.number === value}
            onPress={() => onChange(o.number)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: Spacing.two },
});
