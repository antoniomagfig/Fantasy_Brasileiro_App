import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { LineupPlayerDto } from '@/api/generated';
import { ClubBadge } from '@/components/club-badge';
import { Jersey } from '@/components/jersey';
import { fontFamilyFor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { STATUS_LABELS } from './player-badge';
import { SubArrow } from './sub-arrow';

type FieldSlotProps = {
  player: Pick<LineupPlayerDto, 'name' | 'clubShortName' | 'status'> | null;
  position: string;
  /** Segunda linha (clube, pontos...). */
  caption?: string;
  /** Destaque de valor (pontos), no lugar da posição dentro da camisa. */
  badge?: string;
  selected?: boolean;
  /** Pode receber a troca do jogador selecionado. */
  target?: boolean;
  /** Não conta (titular substituído, por exemplo). */
  faded?: boolean;
  /** Reserva que entrou na substituição automática: seta verde de quem veio do banco. */
  subbedIn?: boolean;
  /** Mostra o status atual (dúvida, contundido...). Desligado na pontuação de rodada passada. */
  showStatus?: boolean;
  onPress?: () => void;
};

/** Um lugar no campo: camisa com a posição (ou os pontos) e o nome embaixo. */
export function FieldSlot({
  player,
  position,
  caption,
  badge,
  selected,
  target,
  faded,
  subbedIn,
  showStatus = true,
  onPress,
}: FieldSlotProps) {
  const theme = useTheme();
  const status = player && showStatus ? STATUS_LABELS[player.status] : null;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={player ? `${player.name}, ${position}` : `${position} vazio`}
      accessibilityState={{ selected }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.slot, (pressed || faded) && styles.dim]}>
      <View>
        <Jersey
          label={badge ?? position}
          clubShortName={player?.clubShortName}
          selected={selected}
          target={target}
          empty={!player}
        />
        {player ? (
          <View style={styles.crest}>
            <ClubBadge shortName={player.clubShortName} size={18} />
          </View>
        ) : null}
        {subbedIn ? (
          <View style={styles.subArrow}>
            <SubArrow direction="in" size={16} />
          </View>
        ) : null}
        {status ? (
          <View
            style={[
              styles.dot,
              {
                backgroundColor: player?.status === 'doubtful' ? theme.accent : theme.danger,
                borderColor: theme.pitch,
              },
            ]}
          />
        ) : null}
      </View>
      {/* Plaquinha do nome, como no gráfico de escalação da transmissão. */}
      <View style={[styles.plate, selected && { backgroundColor: theme.shirtTrim }]}>
        <Text
          numberOfLines={1}
          style={[styles.name, { color: selected ? theme.shirt : '#FFFFFF' }]}>
          {player ? player.name : 'Vazio'}
        </Text>
      </View>
      <Text numberOfLines={1} style={styles.caption}>
        {status ?? caption ?? (player ? (player.clubShortName ?? '') : 'sem jogador')}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: 'center', flex: 1, minWidth: 0, maxWidth: 88, gap: 3 },
  dim: { opacity: 0.55 },
  crest: { position: 'absolute', bottom: -4, left: -6 },
  subArrow: { position: 'absolute', top: -4, right: -6 },
  dot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  plate: {
    maxWidth: '100%',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 2,
    backgroundColor: 'rgba(4, 6, 26, 0.72)',
  },
  name: {
    fontFamily: fontFamilyFor('body', 600),
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  caption: {
    fontFamily: fontFamilyFor('body', 500),
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
    maxWidth: '100%',
  },
});
