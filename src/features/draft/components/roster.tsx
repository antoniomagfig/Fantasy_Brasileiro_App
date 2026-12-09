import { StyleSheet, View } from 'react-native';

import type { DraftPickDto } from '@/api/generated';
import { ClubBadge } from '@/components/club-badge';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import {
  POSITION_LABELS,
  POSITIONS,
  countPositions,
  pickLabel,
  possibleFormations,
  type Position,
} from '../rules';

type RosterProps = {
  title: string;
  picks: DraftPickDto[];
  rosterSize: number;
  teamCount: number;
  /** Posições liberadas na próxima escolha (só para o meu time). */
  allowed?: readonly Position[];
};

/** Elenco de um time no draft, por posição, com as formações que ainda fecham. */
export function Roster({ title, picks, rosterSize, teamCount, allowed }: RosterProps) {
  const theme = useTheme();
  const counts = countPositions(picks.map((p) => p.position));
  const left = rosterSize - picks.length;
  const formations = possibleFormations(counts, left);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="subtitle">{title}</ThemedText>
        <ThemedText type="smallBold" themeColor="textSecondary">
          {picks.length}/{rosterSize}
        </ThemedText>
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {left > 0
          ? `Formações ainda possíveis: ${formations.join(', ') || 'nenhuma'}`
          : 'Elenco completo.'}
      </ThemedText>
      {allowed && left > 0 && allowed.length < POSITIONS.length ? (
        <ThemedText type="small" style={{ color: theme.accent }}>
          Próxima escolha só pode ser: {allowed.map((p) => POSITION_LABELS[p]).join(', ')}.
        </ThemedText>
      ) : null}

      {POSITIONS.map((pos) => {
        const mine = picks.filter((p) => p.position === pos);
        return (
          <ThemedView key={pos} type="backgroundElement" style={styles.group}>
            <ThemedText type="smallBold">
              {POSITION_LABELS[pos]} ({counts[pos]})
            </ThemedText>
            {mine.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                Ninguém ainda.
              </ThemedText>
            ) : (
              mine.map((p) => (
                <View key={p.pickNo} style={styles.player}>
                  <ClubBadge url={p.clubBadgeUrl} shortName={p.clubShortName} size={20} />
                  <ThemedText style={styles.flex}>{p.playerName}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {p.clubShortName ?? ''} · {pickLabel(p.pickNo, teamCount)}
                    {p.madeBy === 'auto' ? ' · auto' : ''}
                  </ThemedText>
                </View>
              ))
            )}
          </ThemedView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  group: { padding: Spacing.three, borderRadius: Radius.medium, gap: Spacing.one },
  player: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  flex: { flex: 1 },
});
