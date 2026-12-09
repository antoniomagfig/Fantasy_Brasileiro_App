import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Aviso em caixa: erro (vermelho), atenção (amarelo) ou sucesso (verde). */
export function Notice({
  kind,
  title,
  text,
}: {
  kind: 'error' | 'warning' | 'success' | 'info';
  title?: string;
  text: string;
}) {
  const theme = useTheme();
  const color = {
    error: theme.danger,
    warning: theme.accent,
    success: theme.primary,
    info: theme.border,
  }[kind];
  return (
    <ThemedView
      type="backgroundElement"
      accessibilityRole={kind === 'error' ? 'alert' : undefined}
      style={[styles.box, { borderLeftColor: color }]}>
      {title ? <ThemedText type="smallBold">{title}</ThemedText> : null}
      <ThemedText type="small">{text}</ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  box: {
    padding: Spacing.three,
    borderRadius: Radius.medium,
    borderLeftWidth: 4,
    gap: Spacing.one,
  },
});
