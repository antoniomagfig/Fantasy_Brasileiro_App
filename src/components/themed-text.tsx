import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { fontFamilyFor, type FontRole, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  /**
   * display: número grande de placar; title/subtitle: cabeçalhos (fonte
   * condensada); label: rótulo curto condensado (colunas da tabela, posição);
   * o resto usa a fonte de texto.
   */
  type?:
    | 'default'
    | 'display'
    | 'title'
    | 'subtitle'
    | 'label'
    | 'small'
    | 'smallBold'
    | 'link'
    | 'code';
  themeColor?: ThemeColor;
  /** Força a família: display (condensada) ou body (texto). */
  font?: FontRole;
};

// code: número de escolha, relógio etc. Sai na condensada com algarismos de
// largura fixa, no lugar de uma fonte monoespaçada.
const DISPLAY_TYPES = new Set(['display', 'title', 'subtitle', 'label', 'code']);

export function ThemedText({
  style,
  type = 'default',
  themeColor,
  font,
  ...rest
}: ThemedTextProps) {
  const theme = useTheme();
  const color = theme[themeColor ?? (type === 'link' ? 'primary' : 'text')];
  const flat = StyleSheet.flatten([styles[type], style]) as TextStyle;
  const role: FontRole = font ?? (DISPLAY_TYPES.has(type) ? 'display' : 'body');
  // Cada peso é uma família carregada; o fontWeight vira só a escolha da
  // família, para o navegador e o Android não engrossarem a letra de novo.
  const typeface = {
    fontFamily: fontFamilyFor(role, flat.fontWeight),
    fontWeight: 'normal' as const,
  };

  return <Text style={[{ color }, flat, typeface]} {...rest} />;
}

const styles = StyleSheet.create({
  default: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  display: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  title: { fontSize: 30, lineHeight: 34, fontWeight: '700', letterSpacing: 0.2 },
  subtitle: { fontSize: 21, lineHeight: 26, fontWeight: '600', letterSpacing: 0.2 },
  label: { fontSize: 15, lineHeight: 18, fontWeight: '600', letterSpacing: 0.4 },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  smallBold: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  link: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  code: { fontSize: 14, lineHeight: 18, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
