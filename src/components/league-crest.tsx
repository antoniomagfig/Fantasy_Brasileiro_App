import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { fontFamilyFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Iniciais da liga para o escudo: "Liga dos Amigos" vira "LA", "família fc" vira "FF". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const capitalized = words.filter((w) => /^[\p{Lu}\d]/u.test(w));
  const picked = (capitalized.length ? capitalized : words).slice(0, 2);
  return picked.map((w) => w[0]!.toLocaleUpperCase('pt-BR')).join('') || '?';
}

// Escudo clássico de clube (viewBox 40x46): topo reto, laterais que afinam
// até a ponta embaixo, com uma faixa dourada interna.
const SHIELD = 'M3 3 H37 V20 C37 32 29 40 20 44 C11 40 3 32 3 20 Z';
const INNER = 'M6.5 6.5 H33.5 V20 C33.5 30 27 37 20 40.4 C13 37 6.5 30 6.5 20 Z';

/** Escudo da liga com as iniciais. */
export function LeagueCrest({ name, size = 44 }: { name: string; size?: number }) {
  const theme = useTheme();
  const height = (size * 46) / 40;
  return (
    <View style={{ width: size, height }} accessible={false}>
      <Svg width={size} height={height} viewBox="0 0 40 46">
        <Path d={SHIELD} fill={theme.backgroundSelected} stroke={theme.primary} strokeWidth={2} />
        <Path d={INNER} fill="none" stroke={theme.primary} strokeOpacity={0.35} strokeWidth={1} />
      </Svg>
      <View style={styles.label} pointerEvents="none">
        <Text style={[styles.text, { color: theme.primary, fontSize: size * 0.4 }]}>
          {initials(name)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: '14%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontFamily: fontFamilyFor('display', 700), letterSpacing: 0.5 },
});
