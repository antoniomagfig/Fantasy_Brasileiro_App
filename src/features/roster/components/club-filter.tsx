import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { ClubDto } from '@/api/generated';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ClubBadge } from '@/components/club-badge';

/** Filtro por clube: uma fileira rolável de escudos com a sigla. */
export function ClubFilter({
  clubs,
  value,
  onChange,
}: {
  clubs: ClubDto[];
  value: string | null;
  onChange(clubId: string | null): void;
}) {
  const theme = useTheme();
  const sorted = [...clubs].sort((a, b) => a.shortName.localeCompare(b.shortName));
  const item = (id: string | null, label: string, club?: ClubDto) => {
    const selected = value === id;
    return (
      <Pressable
        key={id ?? 'all'}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={club?.name ?? label}
        onPress={() => onChange(selected && id ? null : id)}
        style={({ pressed }) => [
          styles.club,
          {
            backgroundColor: selected ? theme.backgroundSelected : theme.backgroundElement,
            borderColor: selected ? theme.primary : theme.border,
          },
          pressed && styles.pressed,
        ]}>
        {club ? <ClubBadge url={club.badgeUrl} shortName={club.shortName} size={20} /> : null}
        <ThemedText type="smallBold">{label}</ThemedText>
      </Pressable>
    );
  };
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.row}>
        {item(null, 'Todos os clubes')}
        {sorted.map((c) => item(c.id, c.shortName, c))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two },
  club: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: Radius.large,
    borderWidth: 1,
  },
  pressed: { opacity: 0.7 },
});
