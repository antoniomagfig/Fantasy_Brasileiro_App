import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

type SubArrowProps = {
  /** in: veio do banco (verde, para cima); out: foi substituído (vermelha, para baixo). */
  direction: 'in' | 'out';
  size?: number;
};

/** Setinha de substituição, como no gráfico da transmissão. */
export function SubArrow({ direction, size = 16 }: SubArrowProps) {
  const theme = useTheme();
  const isIn = direction === 'in';
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      accessibilityLabel={isIn ? 'Entrou do banco' : 'Substituído'}>
      <Circle cx={8} cy={8} r={7.5} fill={isIn ? theme.success : theme.danger} />
      <Path
        d={isIn ? 'M8 12 V4.5 M4.5 7.5 L8 4 L11.5 7.5' : 'M8 4 V11.5 M4.5 8.5 L8 12 L11.5 8.5'}
        stroke="#FFFFFF"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
