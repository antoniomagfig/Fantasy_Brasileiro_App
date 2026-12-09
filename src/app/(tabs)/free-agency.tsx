import { Screen } from '@/components/screen';
import { MaxContentWidth } from '@/constants/theme';
import { LeaguePicker } from '@/features/league/league-picker';
import { Market } from '@/features/roster/market';

export default function FreeAgencyScreen() {
  return (
    <Screen maxWidth={MaxContentWidth * 1.4}>
      <LeaguePicker emptyTitle="Free agency">{(league) => <Market league={league} />}</LeaguePicker>
    </Screen>
  );
}
