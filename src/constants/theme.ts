/**
 * Identidade visual: "noite de final". Azul-marinho fundo como um estádio à
 * noite e dourado de taça só onde tem valor (ação principal, líder, pontos,
 * aba ativa). Um tema só, escuro, no celular e na web: a marca é noturna.
 *
 * Use sempre as cores de useTheme(); não escreva hex soltos nas telas.
 */

import '@/global.css';

import { Platform } from 'react-native';

const Night = {
  /** Texto principal: branco puxado para o azul, cansa menos que #FFF. */
  text: '#E8EBFA',
  textSecondary: '#98A1C8',
  /** Fundo da tela. */
  background: '#070A24',
  /** Superfície de cartões, linhas de lista e campos. */
  backgroundElement: '#0F1540',
  /** Superfície selecionada ou em destaque. */
  backgroundSelected: '#18205A',
  /** Divisórias e bordas decorativas. */
  border: '#26306E',
  /** Contorno de controle (chip, campo, botão secundário): contraste 3:1 (WCAG AA). */
  outline: '#5866B0',
  /** Ouro: ação principal, aba ativa, pontos, líder. */
  primary: '#F2C230',
  onPrimary: '#0A0E33',
  /** Ouro mais claro, para avisos e o que está pendente. */
  accent: '#FFD866',
  danger: '#FF5C6C',
  /** Seta verde de quem entrou na substituição (a de quem saiu usa danger). */
  success: '#2FD27A',
  onDanger: '#1A0509',
  /** Pódio do mata-mata e da tabela. */
  gold: '#F2C230',
  silver: '#C3CAE3',
  bronze: '#D08A55',
  /** Gramado da escalação: faixas de corte, como no estádio. */
  pitch: '#1D6B3B',
  pitchStripe: '#196034',
  pitchLine: 'rgba(255, 255, 255, 0.55)',
  /** Camisa de quem está no campo: marinho com gola dourada. */
  shirt: '#121C5E',
  shirtTrim: '#F2C230',
  onShirt: '#FFFFFF',
  /** Fundo do placar (caixa dos números), mais escuro que a superfície. */
  scoreboard: '#04061A',
} as const;

export const Colors = {
  light: Night,
  dark: Night,
} as const;

export type ThemeColor = keyof typeof Night;

/**
 * Famílias carregadas em src/app/_layout.tsx. No Android cada peso é uma
 * família diferente, por isso o ThemedText escolhe a família pelo fontWeight.
 * display: Saira Condensed (placar, títulos, números); body: Archivo.
 */
export const FontFamilies = {
  display: {
    '400': 'SairaCondensed_500Medium',
    '500': 'SairaCondensed_500Medium',
    '600': 'SairaCondensed_600SemiBold',
    '700': 'SairaCondensed_700Bold',
    '800': 'SairaCondensed_700Bold',
  },
  body: {
    '400': 'Archivo_400Regular',
    '500': 'Archivo_500Medium',
    '600': 'Archivo_600SemiBold',
    '700': 'Archivo_700Bold',
    '800': 'Archivo_700Bold',
  },
} as const;

export type FontRole = keyof typeof FontFamilies;

/** Família certa para o papel e o peso (fontWeight de 100 a 900, ou bold). */
export function fontFamilyFor(role: FontRole, weight?: string | number) {
  const w = weight === 'bold' ? 700 : Number(weight ?? 400) || 400;
  const key = w >= 750 ? '800' : w >= 650 ? '700' : w >= 550 ? '600' : w >= 450 ? '500' : '400';
  return FontFamilies[role][key];
}

export const Fonts = {
  sans: FontFamilies.body['400'],
  display: FontFamilies.display['700'],
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
};

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Cantos retos, como uma placa de troféu; nada de pílula em tudo. */
export const Radius = {
  small: 4,
  medium: 6,
  large: 8,
} as const;

export const MaxContentWidth = 720;
