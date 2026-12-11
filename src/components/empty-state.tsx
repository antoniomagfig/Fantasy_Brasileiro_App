import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { Icon, type IconName } from './icon';
import { ThemedText } from './themed-text';

type EmptyStateProps = {
  title: string;
  description: string;
  /** Ícone ao lado do título (opcional). */
  icon?: IconName;
  /** Ação que resolve o vazio, como "Criar liga". */
  action?: ReactNode;
};

/**
 * Tela ou seção sem nada ainda. Não é um cartão: um filete dourado à esquerda
 * marca o recado, e a ação (quando houver) diz o que fazer a seguir.
 */
export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View style={[styles.box, { borderLeftColor: theme.primary }]}>
      <View style={styles.heading}>
        {icon ? <Icon name={icon} size={22} color={theme.primary} /> : null}
        <ThemedText type="subtitle">{title}</ThemedText>
      </View>
      <ThemedText themeColor="textSecondary">{description}</ThemedText>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    paddingVertical: Spacing.three,
    paddingLeft: Spacing.three,
    paddingRight: Spacing.two,
    borderLeftWidth: 3,
    gap: Spacing.two,
  },
  heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  action: { alignSelf: 'flex-start', marginTop: Spacing.one },
});
