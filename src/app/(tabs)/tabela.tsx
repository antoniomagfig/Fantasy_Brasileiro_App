import { Screen } from '@/components/screen';
import { LeaguePicker } from '@/features/league/league-picker';
import { LeagueTable } from '@/features/league/league-table';

export default function TabelaScreen() {
  return (
    <Screen>
      <LeaguePicker emptyTitle="Tabela">
        {(league) => (
          <LeagueTable leagueId={league.id} myTeamId={league.teamId} status={league.status} />
        )}
      </LeaguePicker>
    </Screen>
  );
}
