import { StyleSheet } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

type EmptyStateProps = {
  title: string;
  description: string;
};

/** Cartão de "ainda não tem nada aqui", usado pelas telas que ainda não foram construídas. */
export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <ThemedText type="subtitle">{title}</ThemedText>
      <ThemedText themeColor="textSecondary">{description}</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.four,
    borderRadius: Radius.large,
    gap: Spacing.two,
  },
});
