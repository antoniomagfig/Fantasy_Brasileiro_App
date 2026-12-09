import { Screen } from '@/components/screen';
import { LeaguePicker } from '@/features/league/league-picker';
import { Standings } from '@/features/league/standings';

export default function TabelaScreen() {
  return (
    <Screen>
      <LeaguePicker emptyTitle="Tabela">
        {(league) => <Standings leagueId={league.id} myTeamId={league.teamId} />}
      </LeaguePicker>
    </Screen>
  );
}
