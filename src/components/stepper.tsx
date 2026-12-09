import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { ThemedText } from './themed-text';

type StepperProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Texto no lugar do número (ex.: "30 s"). */
  format?: (value: number) => string;
  hint?: string;
  disabled?: boolean;
  onChange(value: number): void;
};

/** Campo numérico com botões de menos e mais, bom de usar no celular. */
export function Stepper({
  label,
  value,
  min,
  max,
  step = 1,
  format,
  hint,
  disabled,
  onChange,
}: StepperProps) {
  const theme = useTheme();
  const canDec = !disabled && value - step >= min;
  const canInc = !disabled && value + step <= max;

  const button = (sign: -1 | 1, enabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sign < 0 ? 'Diminuir' : 'Aumentar'} ${label.toLowerCase()}`}
      disabled={!enabled}
      hitSlop={6}
      onPress={() => onChange(Math.min(max, Math.max(min, value + sign * step)))}
      style={({ pressed }) => [
        styles.button,
        { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        (!enabled || pressed) && styles.dimmed,
      ]}>
      <ThemedText type="subtitle" style={{ color: enabled ? theme.primary : theme.textSecondary }}>
        {sign < 0 ? '−' : '+'}
      </ThemedText>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <ThemedText type="smallBold">{label}</ThemedText>
          {hint ? (
            <ThemedText type="small" themeColor="textSecondary">
              {hint}
            </ThemedText>
          ) : null}
        </View>
        <View style={styles.controls}>
          {button(-1, canDec)}
          <ThemedText
            type="link"
            accessibilityLabel={`${label}: ${format ? format(value) : value}`}
            style={[styles.value, { color: theme.text }]}>
            {format ? format(value) : value}
          </ThemedText>
          {button(1, canInc)}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  flex: { flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  button: {
    width: 40,
    height: 40,
    borderRadius: Radius.medium,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: { opacity: 0.5 },
  value: { minWidth: 56, textAlign: 'center', fontVariant: ['tabular-nums'] },
});
