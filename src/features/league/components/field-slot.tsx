import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { LineupPlayerDto } from '@/api/generated';
import { ClubBadge } from '@/components/club-badge';
import { fontFamilyFor, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { STATUS_LABELS } from './player-badge';

type FieldSlotProps = {
  player:
    | (Pick<LineupPlayerDto, 'name' | 'clubShortName' | 'status'> & {
        clubBadgeUrl?: string | null;
      })
    | null;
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
  showStatus = true,
  onPress,
}: FieldSlotProps) {
  const theme = useTheme();
  const status = player && showStatus ? STATUS_LABELS[player.status] : null;
  const ring = selected ? theme.primary : target ? theme.text : 'transparent';

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={player ? `${player.name}, ${position}` : `${position} vazio`}
      accessibilityState={{ selected }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.slot, (pressed || faded) && styles.dim]}>
      <View
        style={[
          styles.shirt,
          {
            backgroundColor: player ? theme.shirt : 'transparent',
            borderColor: player ? ring : selected ? ring : theme.pitchLine,
          },
          !player && styles.dashed,
          target && !selected && styles.dashed,
        ]}>
        <Text style={[styles.shirtText, { color: player ? theme.onShirt : theme.textSecondary }]}>
          {badge ?? position}
        </Text>
        {player ? (
          <View style={styles.crest}>
            <ClubBadge url={player.clubBadgeUrl} shortName={player.clubShortName} size={18} />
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
      <Text numberOfLines={1} style={[styles.name, { color: theme.text }]}>
        {player ? player.name : 'Vazio'}
      </Text>
      <Text numberOfLines={1} style={[styles.caption, { color: theme.textSecondary }]}>
        {status ?? caption ?? (player ? (player.clubShortName ?? '') : 'sem jogador')}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: 'center', flex: 1, minWidth: 0, maxWidth: 84, gap: Spacing.half },
  dim: { opacity: 0.55 },
  // Placa de número de camisa: retângulo de canto curto, não bolinha.
  shirt: {
    width: 46,
    height: 40,
    borderRadius: Radius.small,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  dashed: { borderStyle: 'dashed', borderWidth: 1 },
  shirtText: {
    fontFamily: fontFamilyFor('display', 700),
    fontSize: 17,
    lineHeight: 20,
    letterSpacing: 0.3,
    fontVariant: ['tabular-nums'],
  },
  crest: { position: 'absolute', bottom: -6, left: -8 },
  dot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  name: {
    fontFamily: fontFamilyFor('body', 600),
    fontSize: 12,
    textAlign: 'center',
    maxWidth: '100%',
  },
  caption: {
    fontFamily: fontFamilyFor('body', 400),
    fontSize: 11,
    textAlign: 'center',
    maxWidth: '100%',
  },
});
