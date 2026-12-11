import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import type { DraftPickDto } from '@/api/generated';
import { ClubBadge } from '@/components/club-badge';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { POSITION_LABELS, isPosition, pickLabel } from '../rules';

type PickAnnouncementProps = {
  /** Escolha a anunciar; null esconde (com animação de saída). */
  pick: DraftPickDto | null;
  teamName: string | null;
  isMine: boolean;
  teamCount: number;
};

/**
 * Cartão que aparece por cima da sala por alguns segundos depois de cada
 * escolha: quem escolheu, o jogador, posição e clube. Entra e sai devagar.
 */
export function PickAnnouncement({ pick, teamName, isMine, teamCount }: PickAnnouncementProps) {
  const theme = useTheme();
  const [progress] = useState(() => new Animated.Value(0));
  // Guarda a última escolha para a animação de saída ainda mostrar o conteúdo.
  const [shown, setShown] = useState<{
    pick: DraftPickDto;
    teamName: string | null;
    isMine: boolean;
  } | null>(null);

  // Escolha nova: passa a mostrar já no render (estado derivado da prop).
  if (pick && pick !== shown?.pick) {
    setShown({ pick, teamName, isMine });
  }

  useEffect(() => {
    if (pick) {
      progress.setValue(0);
      Animated.spring(progress, {
        toValue: 1,
        useNativeDriver: true,
        friction: 9,
        tension: 50,
      }).start();
    } else {
      Animated.timing(progress, { toValue: 0, duration: 400, useNativeDriver: true }).start(
        ({ finished }) => finished && setShown(null),
      );
    }
  }, [pick, progress]);

  if (!shown) return null;
  const { pick: p } = shown;
  const position = isPosition(p.position) ? POSITION_LABELS[p.position] : p.position;

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        styles.wrap,
        {
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-16, 0] }) },
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
          ],
        },
      ]}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.backgroundElement,
            borderColor: shown.isMine ? theme.primary : theme.border,
            shadowColor: theme.text,
          },
        ]}>
        <ThemedText type="smallBold" themeColor="textSecondary">
          Escolha {pickLabel(p.pickNo, teamCount)}
          {p.madeBy === 'auto' ? ' · automática' : ''}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {shown.isMine ? 'Você escolheu' : `${shown.teamName ?? 'Um time'} escolheu`}
        </ThemedText>
        <View style={styles.player}>
          <ClubBadge url={p.clubBadgeUrl} shortName={p.clubShortName} size={36} />
          <View style={styles.flex}>
            <ThemedText type="subtitle" numberOfLines={1}>
              {p.playerName}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {position} · {p.clubShortName ?? 'Sem clube'}
            </ThemedText>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: Spacing.three,
    left: Spacing.three,
    right: Spacing.three,
    alignItems: 'center',
    zIndex: 10,
    pointerEvents: 'none',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    padding: Spacing.three,
    borderRadius: Radius.large,
    borderWidth: 2,
    gap: Spacing.one,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  player: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.one },
  flex: { flex: 1 },
});
