import { StyleSheet } from 'react-native';

import { PressableScale } from '@/components/pressable-scale';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { selection } from '@/lib/haptics';

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** Ocupa a parte que sobra da linha (abas). */
  grow?: boolean;
};

/** Botão pequeno de filtro ou aba. */
export function Chip({ label, selected, onPress, grow }: ChipProps) {
  const theme = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !onPress }}
      disabled={!onPress}
      onPress={
        onPress
          ? () => {
              if (!selected) selection();
              onPress();
            }
          : undefined
      }
      hitSlop={4}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? theme.backgroundSelected : theme.backgroundElement,
          borderColor: selected ? theme.primary : theme.outline,
        },
        grow && styles.grow,
      ]}>
      <ThemedText type="smallBold" style={{ color: selected ? theme.primary : theme.text }}>
        {label}
      </ThemedText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two + Spacing.one,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  grow: { flex: 1, alignItems: 'center', paddingHorizontal: Spacing.one },
});
