import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/**
 * Ícones desenhados (SF Symbols no iOS, Material Symbols no Android e na web).
 * Use estes no lugar de emoji ou caracteres como ★ ✓ ✕, que mudam de cara
 * em cada aparelho.
 */
export const Icons = {
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  add: { ios: 'plus', android: 'add', web: 'add' },
  star: { ios: 'star.fill', android: 'star', web: 'star' },
  starOutline: { ios: 'star', android: 'star', web: 'star' },
  trophy: { ios: 'trophy.fill', android: 'trophy', web: 'trophy' },
  medal: { ios: 'medal.fill', android: 'military_tech', web: 'military_tech' },
  ball: { ios: 'soccerball', android: 'sports_soccer', web: 'sports_soccer' },
  swap: { ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' },
  clock: { ios: 'clock', android: 'schedule', web: 'schedule' },
  lock: { ios: 'lock.fill', android: 'lock', web: 'lock' },
  settings: { ios: 'gearshape.fill', android: 'settings', web: 'settings' },
  groups: { ios: 'person.3.fill', android: 'groups', web: 'groups' },
  chevronLeft: { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' },
  chevronRight: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  chevronUp: { ios: 'chevron.up', android: 'keyboard_arrow_up', web: 'keyboard_arrow_up' },
  chevronDown: { ios: 'chevron.down', android: 'keyboard_arrow_down', web: 'keyboard_arrow_down' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof Icons;

type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  weight?: SymbolViewProps['weight'];
};

export function Icon({ name, size = 20, color, weight = 'semibold' }: IconProps) {
  const theme = useTheme();
  return (
    <SymbolView name={Icons[name]} size={size} tintColor={color ?? theme.text} weight={weight} />
  );
}
