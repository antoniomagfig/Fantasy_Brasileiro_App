import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Carregamento leve do app: blocos cinza-claros no formato do conteúdo (skeleton), pulsando
 * devagar, no lugar do spinner. Só aparecem depois de um instante, para respostas rápidas
 * não piscarem na tela.
 *
 * - `<Loading />`: lista de linhas (padrão), cartão ou bloco de texto, dentro de uma tela.
 * - `<LoadingScreen />`: tela inteira enquanto o primeiro dado não chega.
 * - `<LoadingMore />`: indicador pequeno no fim de uma lista que carrega mais.
 */

const APPEAR_DELAY_MS = 250;
const PULSE_MS = 900;
const useNativeDriver = Platform.OS !== 'web';

/** Valor da pulsação compartilhado, para todos os blocos de um grupo pulsarem juntos. */
const PulseContext = createContext<Animated.Value | null>(null);

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => alive && setReduce(value))
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

/** Espera um instante e depois mostra o conteúdo com um fade curto. */
function SkeletonGroup({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const [visible, setVisible] = useState(false);
  const [fade] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), APPEAR_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!visible) return;
    Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver }).start();
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: PULSE_MS,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: PULSE_MS,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, reduce, fade, pulse]);

  return (
    <PulseContext.Provider value={pulse}>
      <Animated.View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Carregando"
        style={[style, { opacity: visible ? fade : 0 }]}>
        {children}
      </Animated.View>
    </PulseContext.Provider>
  );
}

type SkeletonProps = {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

/** Um bloco do skeleton. Use dentro de `Loading`/`LoadingScreen` ou sozinho. */
export function Skeleton({
  width = '100%',
  height = 14,
  radius = Radius.small,
  style,
}: SkeletonProps) {
  const theme = useTheme();
  const pulse = useContext(PulseContext);
  const opacity = pulse ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.45] }) : 1;

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: radius, backgroundColor: theme.backgroundElement, opacity },
        style,
      ]}
    />
  );
}

/** Larguras variadas para as linhas não parecerem uma grade. */
const LINE_WIDTHS: DimensionValue[] = ['72%', '54%', '64%', '46%', '60%'];

function Row({ index, avatar }: { index: number; avatar: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.row, { borderColor: theme.backgroundElement }]}>
      {avatar ? <Skeleton width={28} height={28} radius={14} /> : null}
      <View style={styles.rowText}>
        <Skeleton width={LINE_WIDTHS[index % LINE_WIDTHS.length]} height={12} />
        <Skeleton width="32%" height={10} />
      </View>
      <Skeleton width={36} height={12} />
    </View>
  );
}

type LoadingProps = {
  /** `list`: linhas de lista. `card`: um cartão com título e texto. `text`: duas linhas soltas. */
  variant?: 'list' | 'card' | 'text';
  /** Número de linhas da lista. */
  rows?: number;
  /** Mostra um círculo à esquerda de cada linha (escudo, avatar). */
  avatar?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Carregamento leve dentro de uma tela ou seção. */
export function Loading({ variant = 'list', rows = 4, avatar = true, style }: LoadingProps) {
  if (variant === 'text') {
    return (
      <SkeletonGroup style={[styles.text, style]}>
        <Skeleton width="80%" height={12} />
        <Skeleton width="55%" height={12} />
      </SkeletonGroup>
    );
  }
  if (variant === 'card') {
    return (
      <SkeletonGroup style={[styles.stack, style]}>
        <Skeleton width="45%" height={20} />
        <Skeleton height={96} radius={Radius.large} />
        <Skeleton width="70%" height={12} />
        <Skeleton width="50%" height={12} />
      </SkeletonGroup>
    );
  }
  return (
    <SkeletonGroup style={style}>
      {Array.from({ length: rows }, (_, i) => (
        <Row key={i} index={i} avatar={avatar} />
      ))}
    </SkeletonGroup>
  );
}

/** Tela inteira carregando: título, abas e algumas linhas, no lugar do spinner centralizado. */
export function LoadingScreen() {
  const theme = useTheme();
  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <SkeletonGroup style={styles.screenContent}>
        <Skeleton width="50%" height={24} />
        <View style={styles.tabs}>
          <Skeleton width={72} height={14} />
          <Skeleton width={56} height={14} />
          <Skeleton width={64} height={14} />
        </View>
        <Skeleton height={88} radius={Radius.large} />
        {Array.from({ length: 4 }, (_, i) => (
          <Row key={i} index={i} avatar />
        ))}
      </SkeletonGroup>
    </View>
  );
}

/** Indicador pequeno e discreto para "carregando mais" no fim de uma lista. */
export function LoadingMore({ style }: { style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <View style={[styles.more, style]}>
      <ActivityIndicator size="small" color={theme.textSecondary} accessibilityLabel="Carregando" />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, gap: Spacing.two },
  stack: { gap: Spacing.three },
  text: { gap: Spacing.two, paddingVertical: Spacing.one },
  screen: { flex: 1, alignSelf: 'stretch', width: '100%' },
  screenContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.three,
  },
  tabs: { flexDirection: 'row', gap: Spacing.four },
  more: { paddingVertical: Spacing.three, alignItems: 'center' },
});
