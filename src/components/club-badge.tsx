import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Polygon, Rect } from 'react-native-svg';

import { clubColors, type ClubColors } from '@/constants/club-colors';
import { fontFamilyFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ClubBadgeProps = {
  shortName?: string | null;
  size?: number;
};

// Escudo genérico (viewBox 40x44): topo levemente curvo, ponta embaixo.
const SHIELD = 'M3 5 Q20 0 37 5 L37 21 Q37 35 20 43 Q3 35 3 21 Z';
// Faixa do meio, onde vai a sigla, sempre na cor principal.
const BAND = { y: 15, height: 13 };

/**
 * Escudo do clube desenhado com as cores dele e a sigla. Não usa o escudo
 * oficial (marca registrada); clube fora da tabela sai nas cores do app.
 */
export function ClubBadge({ shortName, size = 20 }: ClubBadgeProps) {
  const theme = useTheme();
  const clipId = `club-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const label = shortName?.trim() || '—';
  const colors: Omit<ClubColors, 'kit'> = clubColors(shortName) ?? {
    primary: theme.backgroundSelected,
    secondary: theme.border,
    ink: theme.text,
    pattern: 'solid',
  };
  const height = (size * 44) / 40;

  return (
    <View accessibilityLabel={label} style={{ width: size, height }}>
      <Svg width={size} height={height} viewBox="0 0 40 44">
        <Defs>
          <ClipPath id={clipId}>
            <Path d={SHIELD} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${clipId})`}>
          <Rect x={0} y={0} width={40} height={44} fill={colors.primary} />
          <PatternShapes colors={colors} />
          {colors.pattern === 'solid' ? null : (
            <Rect x={0} y={BAND.y} width={40} height={BAND.height} fill={colors.primary} />
          )}
        </G>
        <Path d={SHIELD} fill="none" stroke={colors.secondary} strokeWidth={2.4} />
      </Svg>
      <View
        pointerEvents="none"
        style={[
          styles.labelBox,
          { top: (BAND.y / 44) * height, height: (BAND.height / 44) * height },
        ]}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            styles.label,
            { color: colors.ink, fontSize: size * 0.3, lineHeight: size * 0.34 },
          ]}>
          {label.slice(0, 3).toUpperCase()}
        </Text>
      </View>
    </View>
  );
}

function PatternShapes({ colors }: { colors: Omit<ClubColors, 'kit'> }) {
  const fill = colors.secondary;
  switch (colors.pattern) {
    case 'stripes':
      return (
        <>
          <Rect x={8} y={0} width={8} height={44} fill={fill} />
          <Rect x={24} y={0} width={8} height={44} fill={fill} />
        </>
      );
    case 'hoops':
      return (
        <>
          <Rect x={0} y={5} width={40} height={6} fill={fill} />
          <Rect x={0} y={32} width={40} height={6} fill={fill} />
        </>
      );
    case 'sash':
      return <Polygon points="0,4 9,0 40,34 40,44 31,44 0,13" fill={fill} />;
    case 'half':
      return <Rect x={20} y={0} width={20} height={44} fill={fill} />;
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  labelBox: {
    position: 'absolute',
    left: '8%',
    right: '8%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamilyFor('display', 700),
    textAlign: 'center',
    includeFontPadding: false,
  },
});
