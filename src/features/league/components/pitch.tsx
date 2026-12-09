import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { FORMATIONS, type Position } from '@/features/draft/rules';

type Slotted = { playerId: string; position: string };

type PitchProps<T extends Slotted> = {
  formation: string;
  starters: readonly T[];
  /** Desenha um lugar do campo; player null = buraco (elenco sem gente da posição). */
  renderSlot(player: T | null, position: Position, key: string): ReactNode;
};

const GRASS = '#1F7A3E';
const GRASS_DARK = '#1A6B36';
const LINE = 'rgba(255,255,255,0.35)';

/**
 * Campo com os titulares na formação: ataque em cima, goleiro embaixo.
 * Na defesa, os laterais ficam nas pontas e os zagueiros no meio.
 */
export function Pitch<T extends Slotted>({ formation, starters, renderSlot }: PitchProps<T>) {
  const need = FORMATIONS[formation] ?? FORMATIONS['4-3-3'];

  const slots = (position: Position): (T | null)[] => {
    const players = starters.filter((p) => p.position === position);
    return Array.from({ length: Math.max(need[position], players.length) }, (_, i) => {
      return players[i] ?? null;
    });
  };

  const lat = slots('LAT');
  const defense: { player: T | null; position: Position }[] = [
    ...lat.slice(0, 1).map((player) => ({ player, position: 'LAT' as const })),
    ...slots('ZAG').map((player) => ({ player, position: 'ZAG' as const })),
    ...lat.slice(1).map((player) => ({ player, position: 'LAT' as const })),
  ];
  const rows: { player: T | null; position: Position }[][] = [
    slots('ATA').map((player) => ({ player, position: 'ATA' })),
    slots('MEI').map((player) => ({ player, position: 'MEI' })),
    defense,
    slots('GOL').map((player) => ({ player, position: 'GOL' })),
  ];

  return (
    <View style={styles.pitch}>
      <View style={[styles.stripe, styles.stripeTop]} />
      <View style={[styles.stripe, styles.stripeBottom]} />
      <View style={styles.midLine} />
      <View style={styles.circle} />
      <View style={styles.box} />
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map(({ player, position }, i) =>
            renderSlot(player, position, `${r}-${i}-${player?.playerId ?? 'vazio'}`),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pitch: {
    backgroundColor: GRASS,
    borderRadius: Radius.medium,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.one,
    gap: Spacing.three,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: LINE,
  },
  stripe: { position: 'absolute', left: 0, right: 0, height: '25%', backgroundColor: GRASS_DARK },
  stripeTop: { top: '12.5%' },
  stripeBottom: { top: '62.5%' },
  midLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 2,
    backgroundColor: LINE,
  },
  circle: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 96,
    height: 96,
    marginLeft: -48,
    marginTop: -48,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: LINE,
  },
  box: {
    position: 'absolute',
    bottom: 0,
    left: '25%',
    right: '25%',
    height: '14%',
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: LINE,
  },
  row: { flexDirection: 'row', justifyContent: 'space-evenly', gap: Spacing.one },
});
