import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

type ButtonProps = Omit<PressableProps, 'children'> & {
  title: string;
  /**
   * primary: ação principal; secondary: contorno; danger: ação que apaga ou
   * tira algo (sair, excluir); dangerOutline: contorno vermelho, para abrir
   * a confirmação; ghost: só o texto, para ação de apoio.
   */
  variant?: 'primary' | 'secondary' | 'danger' | 'dangerOutline' | 'ghost';
  /** small: dentro de cartões e listas. */
  size?: 'regular' | 'small';
  loading?: boolean;
};

export function Button({
  title,
  variant = 'primary',
  size = 'regular',
  loading,
  disabled,
  style,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const inactive = Boolean(disabled || loading);
  const filled = variant === 'primary' || variant === 'danger';
  const tint = variant === 'danger' || variant === 'dangerOutline' ? theme.danger : theme.primary;
  // Desativado fica apagado, para não parecer um botão apertável. O contorno
  // (secondary) é neutro: o ouro fica só para a ação principal da tela.
  const textColor = disabled
    ? theme.textSecondary
    : variant === 'danger'
      ? theme.onDanger
      : filled
        ? theme.onPrimary
        : variant === 'secondary'
          ? theme.text
          : tint;
  const look = filled
    ? { backgroundColor: disabled ? theme.backgroundSelected : tint }
    : variant === 'ghost'
      ? styles.ghost
      : variant === 'secondary'
        ? {
            borderColor: theme.border,
            borderWidth: 1,
            backgroundColor: disabled ? 'transparent' : theme.backgroundElement,
          }
        : { borderColor: disabled ? theme.border : tint, borderWidth: 1 };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      style={(state) => [
        styles.base,
        size === 'small' && styles.small,
        look,
        state.pressed && styles.pressed,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <ThemedText type="smallBold" style={[styles.label, { color: textColor }]}>
          {title}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { minHeight: 36, paddingHorizontal: Spacing.three },
  ghost: { paddingHorizontal: Spacing.two },
  label: { fontSize: 15, letterSpacing: 0.2 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
});
