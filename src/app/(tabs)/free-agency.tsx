import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function FreeAgencyScreen() {
  return (
    <Screen>
      <EmptyState
        title="Free agency"
        description="Jogadores livres na liga, para dispensar e contratar."
      />
    </Screen>
  );
}
