import { useId } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';

import { clubColors, kitInk, type Kit } from '@/constants/club-colors';
import { fontFamilyFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type JerseyProps = {
  /** O que vai estampado: posição (ATA) ou pontos (7,4). */
  label: string;
  /** Sigla do clube (Cartola): pinta a camisa com as cores dele. */
  clubShortName?: string | null;
  size?: number;
  /** Selecionada para troca: contorno dourado grosso. */
  selected?: boolean;
  /** Pode receber a troca: contorno branco tracejado. */
  target?: boolean;
  /** Lugar sem jogador: só o contorno tracejado. */
  empty?: boolean;
};

// Camisa vista de frente, com mangas curtas e gola em V (viewBox 48x44).
const BODY =
  'M16 2 L9 4 L1 11 L6 19 L10 16 L10 42 L38 42 L38 16 L42 19 L47 11 L39 4 L32 2 Q24 9 16 2 Z';
const COLLAR = 'M16 2 Q24 9 32 2 L29 2 Q24 6 19 2 Z';
// Punhos: faixa na ponta de cada manga, paralela à barra.
// Número/posição estampado no peito, desenhado no próprio SVG para ganhar contorno.
const LABEL_BASELINE = 32;
const LABEL_FONT = fontFamilyFor('display', 700);
const CUFFS = ['1,11 3.4,9.2 8.4,17.2 6,19', '47,11 44.6,9.2 39.6,17.2 42,19'];

/**
 * Camisa de time desenhada, usada no campo da escalação, na pontuação e no
 * banco. Com a sigla do clube sai nas cores e no desenho da camisa 1 dele
 * (sem escudo, fornecedor ou patrocinador); sem clube conhecido, nas cores do app.
 */
export function Jersey({ label, clubShortName, size = 46, selected, target, empty }: JerseyProps) {
  const theme = useTheme();
  const clipId = `kit-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const height = (size * 44) / 48;
  const kit: Kit = clubColors(clubShortName)?.kit ?? {
    body: theme.shirt,
    pattern: 'solid',
    trim: [],
    collar: theme.shirtTrim,
    cuffs: theme.shirt,
  };
  const { ink, halo } = kitInk(kit);
  // Encolhe a fonte para o texto caber no peito (cerca de 26 unidades de largura).
  const fontSize = Math.min(15, 26 / (Math.max(label.length, 1) * 0.5));
  const stroke = empty
    ? theme.pitchLine
    : selected
      ? theme.shirtTrim
      : target
        ? '#FFFFFF'
        : 'rgba(0,0,0,0.35)';

  return (
    <View style={{ width: size, height }}>
      <Svg width={size} height={height} viewBox="0 0 48 44">
        {empty ? null : (
          <>
            <Defs>
              <ClipPath id={clipId}>
                <Path d={BODY} />
              </ClipPath>
            </Defs>
            <G clipPath={`url(#${clipId})`}>
              <Rect x={0} y={0} width={48} height={44} fill={kit.body} />
              <KitShapes kit={kit} />
              {CUFFS.map((points) => (
                <Polygon key={points} points={points} fill={kit.cuffs} />
              ))}
            </G>
            <Path d={COLLAR} fill={kit.collar} />
          </>
        )}
        <Path
          d={BODY}
          fill="none"
          stroke={stroke}
          strokeWidth={selected ? 2.6 : target || empty ? 1.6 : 1}
          strokeDasharray={empty || (target && !selected) ? '3 2' : undefined}
          strokeLinejoin="round"
        />
        {(['halo', 'ink'] as const).map((layer) =>
          layer === 'halo' && (empty || !halo) ? null : (
            <SvgText
              key={layer}
              x={24}
              y={LABEL_BASELINE}
              textAnchor="middle"
              fontFamily={LABEL_FONT}
              fontSize={fontSize}
              fill={empty ? 'rgba(255,255,255,0.8)' : layer === 'halo' ? halo! : ink}
              stroke={layer === 'halo' ? halo! : undefined}
              strokeWidth={layer === 'halo' ? 2.4 : undefined}
              strokeLinejoin="round">
              {label}
            </SvgText>
          ),
        )}
      </Svg>
    </View>
  );
}

/** Desenho da camisa por cima do fundo; o recorte do corpo apara o que sobra. */
function KitShapes({ kit }: { kit: Kit }) {
  const sequence = [kit.body, ...kit.trim];
  switch (kit.pattern) {
    case 'stripes': {
      // Listras de largura igual, com a do meio na cor do fundo.
      const w = kit.width ?? (sequence.length > 2 ? 3 : 4);
      const bars = [];
      for (let k = -8; k <= 8; k++) {
        const color = sequence[((k % sequence.length) + sequence.length) % sequence.length];
        if (color === kit.body) continue;
        bars.push(<Rect key={k} x={24 - w / 2 + k * w} y={0} width={w} height={44} fill={color} />);
      }
      return <>{bars}</>;
    }
    case 'hoops': {
      const h = kit.width ?? 4;
      const bars = [];
      for (let k = 0; k * h < 44; k++) {
        const color = sequence[k % sequence.length];
        if (color === kit.body) continue;
        bars.push(<Rect key={k} x={0} y={k * h} width={48} height={h} fill={color} />);
      }
      return <>{bars}</>;
    }
    case 'chest':
      return (
        <>
          {kit.trim.map((color, i) => (
            <Rect key={i} x={0} y={13 + i * 4.4} width={48} height={3} fill={color} />
          ))}
        </>
      );
    case 'sides':
      // Faixas nas laterais do corpo, da axila até a barra.
      return (
        <>
          <Rect x={10} y={14} width={3} height={30} fill={kit.trim[0]} />
          <Rect x={35} y={14} width={3} height={30} fill={kit.trim[0]} />
        </>
      );
    case 'half':
      return <Rect x={24} y={0} width={24} height={44} fill={kit.trim[0]} />;
    case 'sash':
      return <Polygon points="12,0 19,0 44,44 37,44" fill={kit.trim[0]} />;
    default:
      return null;
  }
}
