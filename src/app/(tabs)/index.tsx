import { ApiStatus } from '@/components/api-status';
import { Screen } from '@/components/screen';
import { MyLeagues } from '@/features/leagues/my-leagues';

export default function LigasScreen() {
  return (
    <Screen>
      <MyLeagues />
      {/* Diagnóstico da conexão com a API: só em desenvolvimento. */}
      {__DEV__ ? <ApiStatus /> : null}
    </Screen>
  );
}
