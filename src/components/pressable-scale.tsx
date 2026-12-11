import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
};

/**
 * Pressable que encolhe um pouco ao tocar (0,97 em 120 ms), com a resposta no
 * toque e não no soltar. Com "Reduzir movimento" ligado, só escurece. Use em
 * botões e chips; linhas de lista inteiras usam só o fundo.
 */
export function PressableScale({ style, onPressIn, onPressOut, ...rest }: PressableScaleProps) {
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  return (
    <AnimatedPressable
      pressRetentionOffset={12}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      style={[
        style,
        {
          transitionProperty: ['transform', 'opacity'],
          transitionDuration: 120,
          transitionTimingFunction: 'ease-out',
          transform: [{ scale: pressed && !reduced ? 0.97 : 1 }],
          opacity: pressed ? 0.85 : 1,
        },
      ]}
      {...rest}
    />
  );
}
