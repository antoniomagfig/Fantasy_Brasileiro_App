import { ApiStatus } from '@/components/api-status';
import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function LigasScreen() {
  return (
    <Screen>
      <EmptyState
        title="Suas ligas"
        description="Aqui vão aparecer as ligas em que você joga, com atalho para criar uma liga ou entrar por convite."
      />
      <ApiStatus />
    </Screen>
  );
}
