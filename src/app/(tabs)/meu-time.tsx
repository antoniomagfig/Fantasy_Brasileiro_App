import { Screen } from '@/components/screen';
import { MaxContentWidth } from '@/constants/theme';
import { LeaguePicker } from '@/features/league/league-picker';
import { LineupEditor } from '@/features/league/lineup-editor';

export default function MeuTimeScreen() {
  return (
    <Screen maxWidth={MaxContentWidth * 1.75}>
      <LeaguePicker emptyTitle="Meu time">
        {(league) => (league.teamId ? <LineupEditor teamId={league.teamId} /> : null)}
      </LeaguePicker>
    </Screen>
  );
}
