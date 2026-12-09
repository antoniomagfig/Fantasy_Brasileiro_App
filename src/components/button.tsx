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
  const filled = variant === 'primary' || variant === 'danger';
  const tint = variant === 'danger' || variant === 'dangerOutline' ? theme.danger : theme.primary;
  const textColor = variant === 'danger' ? '#FFFFFF' : filled ? theme.onPrimary : tint;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || loading), busy: Boolean(loading) }}
      disabled={disabled || loading}
      style={(state) => [
        styles.base,
        size === 'small' && styles.small,
        filled
          ? { backgroundColor: tint }
          : variant === 'secondary' || variant === 'dangerOutline'
            ? { borderColor: tint, borderWidth: 1 }
            : styles.ghost,
        disabled && !loading && styles.disabled,
        state.pressed && styles.pressed,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <ThemedText type="smallBold" style={{ color: textColor }}>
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
  small: { minHeight: 36, paddingHorizontal: Spacing.three, borderRadius: Radius.small },
  ghost: { paddingHorizontal: Spacing.two },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.7 },
});
