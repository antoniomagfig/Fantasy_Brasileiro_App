import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { notificationUrl, registerForPush } from './push';
import { refreshUnread } from './unread-store';

const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

/**
 * Liga as notificações push depois do login: registra o token (pedindo
 * permissão na primeira vez) e abre a tela certa quando o usuário toca numa
 * notificação. Falha em silêncio: sem push, o app funciona igual.
 *
 * @param userId usuário logado de verdade (null deslogado ou em modo dev).
 */
export function usePushNotifications(userId: string | null) {
  useEffect(() => {
    if (!userId || !isNative) return;
    const register = () =>
      registerForPush()
        .then((r) => {
          if (__DEV__ && 'unavailable' in r) console.info(`Push desligado: ${r.unavailable}`);
        })
        .catch((err: unknown) => {
          if (__DEV__) console.warn('Push: registro falhou', err);
        });
    void register();
    // O token do aparelho pode mudar (reinstalação, FCM renovou): registra de novo.
    const sub = Notifications.addPushTokenListener(() => void register());
    // Push com o app aberto: a central ganhou uma notificação.
    const received = Notifications.addNotificationReceivedListener(() => void refreshUnread());
    return () => {
      sub.remove();
      received.remove();
    };
  }, [userId]);

  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!userId || !response) return;
    const id = response.notification.request.identifier;
    if (handled.current === id) return;
    handled.current = id;
    const url = notificationUrl(response);
    if (url) router.push(url as Href);
    void Notifications.clearLastNotificationResponseAsync();
  }, [userId, response]);
}
