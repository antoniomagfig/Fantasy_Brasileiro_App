import { Stack } from 'expo-router';

import { Screen } from '@/components/screen';
import { AdminPanel } from '@/features/admin/admin-panel';

/** Só as contas de ADMIN_USER_IDS veem o atalho no Perfil; a tela confere de novo. */
export default function AdminScreen() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Administração' }} />
      <AdminPanel />
    </Screen>
  );
}
