/**
 * Tema do app: cores claras e escuras, espaçamentos e raios.
 * Verde de gramado como cor principal, amarelo como destaque.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#11181C',
    textSecondary: '#5B6470',
    background: '#FFFFFF',
    backgroundElement: '#F1F4F2',
    backgroundSelected: '#DDE7E0',
    border: '#D5DCD7',
    primary: '#0B8A43',
    onPrimary: '#FFFFFF',
    accent: '#F5C400',
    danger: '#C62828',
  },
  dark: {
    text: '#ECEDEE',
    textSecondary: '#A3ABB5',
    background: '#0E1211',
    backgroundElement: '#1A201E',
    backgroundSelected: '#25302B',
    border: '#2E3833',
    primary: '#2FBF6B',
    onPrimary: '#06140C',
    accent: '#F5C400',
    danger: '#EF5350',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  web: {
    sans: 'var(--font-display)',
    mono: 'var(--font-mono)',
  },
  default: {
    sans: undefined,
    mono: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 8,
  medium: 12,
  large: 20,
} as const;

export const MaxContentWidth = 720;
