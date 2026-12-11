import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconButtonProps = {
  icon: SymbolViewProps['name'];
  /** Lido pelo leitor de tela, já que o botão não tem texto. */
  accessibilityLabel: string;
  disabled?: boolean;
  onPress(): void;
};

/** Botão quadrado só com ícone (setas de navegar entre rodadas, por exemplo). */
export function IconButton({ icon, accessibilityLabel, disabled, onPress }: IconButtonProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { borderColor: theme.outline, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <SymbolView
        name={icon}
        size={22}
        tintColor={disabled ? theme.textSecondary : theme.primary}
        weight="semibold"
      />
    </Pressable>
  );
}

/** Setas no formato que o SymbolView pede em cada plataforma. */
export const ChevronIcons = {
  left: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  right: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
} as const satisfies Record<string, SymbolViewProps['name']>;

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    borderRadius: Radius.small,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});
