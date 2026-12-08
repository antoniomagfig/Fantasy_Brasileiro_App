import { EmptyState } from '@/components/empty-state';
import { Screen } from '@/components/screen';

export default function MeuTimeScreen() {
  return (
    <Screen>
      <EmptyState
        title="Meu time"
        description="Escalação, titulares e reservas da liga selecionada."
      />
    </Screen>
  );
}
