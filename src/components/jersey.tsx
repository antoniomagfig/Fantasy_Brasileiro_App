import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { fontFamilyFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type JerseyProps = {
  /** O que vai estampado: posição (ATA) ou pontos (7,4). */
  label: string;
  size?: number;
  /** Selecionada para troca: vira dourada. */
  selected?: boolean;
  /** Pode receber a troca: contorno branco. */
  target?: boolean;
  /** Lugar sem jogador: só o contorno tracejado. */
  empty?: boolean;
};

// Camisa vista de frente, com mangas curtas e gola em V (viewBox 48x44).
const BODY =
  'M16 2 L9 4 L1 11 L6 19 L10 16 L10 42 L38 42 L38 16 L42 19 L47 11 L39 4 L32 2 Q24 9 16 2 Z';
const COLLAR = 'M16 2 Q24 9 32 2 L29 2 Q24 6 19 2 Z';

/** Camisa de time desenhada, usada no campo da escalação e na pontuação. */
export function Jersey({ label, size = 46, selected, target, empty }: JerseyProps) {
  const theme = useTheme();
  const height = (size * 44) / 48;
  const fill = empty ? 'transparent' : selected ? theme.shirtTrim : theme.shirt;
  const stroke = empty
    ? theme.pitchLine
    : selected
      ? theme.shirtTrim
      : target
        ? '#FFFFFF'
        : 'rgba(255,255,255,0.18)';
  const ink = empty ? 'rgba(255,255,255,0.8)' : selected ? theme.shirt : theme.onShirt;

  return (
    <View style={{ width: size, height }}>
      <Svg width={size} height={height} viewBox="0 0 48 44">
        <Path
          d={BODY}
          fill={fill}
          stroke={stroke}
          strokeWidth={target || empty ? 1.6 : 1}
          strokeDasharray={empty || (target && !selected) ? '3 2' : undefined}
          strokeLinejoin="round"
        />
        {empty ? null : <Path d={COLLAR} fill={selected ? theme.shirt : theme.shirtTrim} />}
      </Svg>
      <View style={styles.labelBox} pointerEvents="none">
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[styles.label, { color: ink, fontSize: size * 0.33 }]}>
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labelBox: {
    position: 'absolute',
    bottom: 0,
    top: '22%',
    left: '22%',
    right: '22%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamilyFor('display', 700),
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
});
