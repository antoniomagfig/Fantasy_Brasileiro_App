import { Stack } from 'expo-router';

import { NotificationInbox } from '@/features/notifications/inbox';

export default function NotificationsScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Notificações' }} />
      <NotificationInbox />
    </>
  );
}
