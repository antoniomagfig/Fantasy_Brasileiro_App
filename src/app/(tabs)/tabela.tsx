import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function TabelaScreen() {
  return (
    <Screen>
      <EmptyState
        title="Tabela"
        description="Classificação da fase de liga e chaveamento do mata-mata."
      />
    </Screen>
  );
}
