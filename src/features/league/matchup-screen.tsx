import { ScrollView, StyleSheet } from 'react-native';

import { api } from '@/api/client';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { MatchupDetail } from './matchup-detail';
import { useApi } from './use-api';
import { LeagueLiveProvider } from './use-league-events';

/** Tela do confronto: precisa da liga para saber qual é o meu time e ouvir o placar. */
export function MatchupScreen({ leagueId, matchupId }: { leagueId: string; matchupId: string }) {
  const theme = useTheme();
  const league = useApi(() => api.leaguesGet(leagueId), leagueId);
  const myTeamId = league.data?.teams.find((t) => t.isMine)?.id ?? null;

  return (
    <LeagueLiveProvider leagueId={leagueId}>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic">
        <MatchupDetail leagueId={leagueId} matchupId={matchupId} myTeamId={myTeamId} />
      </ScrollView>
    </LeagueLiveProvider>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MaxContentWidth * 1.75,
    alignSelf: 'center',
    padding: Spacing.three,
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
});
