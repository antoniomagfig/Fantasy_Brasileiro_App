import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { PlayerDtoStatus } from '@/api/generated';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { StatusTag } from '@/features/league/components/player-badge';
import { useTheme } from '@/hooks/use-theme';

import { ClubBadge } from '@/components/club-badge';

export type PlayerRowData = {
  name: string;
  position: string;
  clubShortName: string | null;
  clubBadgeUrl?: string | null;
  status?: PlayerDtoStatus;
};

/** Linha de jogador: posição, escudo, nome, detalhe e uma ação à direita. */
export function PlayerRow({
  player,
  detail,
  selected,
  dimmed,
  onPress,
  right,
}: {
  player: PlayerRowData;
  detail?: string;
  selected?: boolean;
  dimmed?: boolean;
  onPress?: () => void;
  right?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { selected } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: theme.border },
        selected && { backgroundColor: theme.backgroundSelected },
        pressed && styles.pressed,
      ]}>
      <ThemedView type="backgroundElement" style={styles.pos}>
        <ThemedText type="smallBold">{player.position}</ThemedText>
      </ThemedView>
      <ClubBadge url={player.clubBadgeUrl} shortName={player.clubShortName} size={26} />
      <View style={styles.flex}>
        <ThemedText numberOfLines={1} style={dimmed && { color: theme.textSecondary }}>
          {player.name}
        </ThemedText>
        <View style={styles.sub}>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {player.clubShortName ?? 'Sem clube'}
            {detail ? ` · ${detail}` : ''}
          </ThemedText>
          {player.status ? <StatusTag status={player.status} /> : null}
        </View>
      </View>
      {right}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.small,
  },
  pos: {
    width: 44,
    paddingVertical: Spacing.one,
    borderRadius: Radius.small,
    alignItems: 'center',
  },
  flex: { flex: 1, minWidth: 0 },
  sub: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  pressed: { opacity: 0.7 },
});
