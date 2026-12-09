import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from '@/api/client';

/** Canal Android. O backend manda channelId "default": os nomes precisam bater. */
export const ANDROID_CHANNEL = 'default';
const STORAGE_KEY = 'push-token';

/** Por que o aparelho não recebe push (nada disso é erro para o usuário). */
export type PushUnavailable = 'web' | 'simulator' | 'expo-go-android' | 'no-project-id' | 'denied';

export type PushRegistration = { token: string } | { unavailable: PushUnavailable };

const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

// Com o app aberto, a notificação também aparece (banner e central).
if (isNative) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** projectId do EAS (criado com `npx eas-cli@latest init`). */
function easProjectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/** Motivo para não tentar registrar, ou null se dá para tentar. */
export function pushUnavailableReason(): PushUnavailable | null {
  if (!isNative) return 'web';
  if (!Device.isDevice) return 'simulator';
  // Desde o SDK 53 o Expo Go no Android não recebe push remoto: precisa de
  // um development build.
  if (Platform.OS === 'android' && isRunningInExpoGo()) return 'expo-go-android';
  if (!easProjectId()) return 'no-project-id';
  return null;
}

/**
 * Pede permissão (só pergunta na primeira vez), pega o token do Expo e
 * registra no backend. Pode lançar erro de rede; quem chama ignora.
 */
export async function registerForPush(): Promise<PushRegistration> {
  const reason = pushUnavailableReason();
  if (reason) return { unavailable: reason };

  if (Platform.OS === 'android') {
    // Precisa existir antes de pedir o token para o Android 13+ mostrar a permissão.
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
      name: 'Avisos do jogo',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') return { unavailable: 'denied' };

  const { data: token } = await Notifications.getExpoPushTokenAsync({
    projectId: easProjectId(),
  });
  await api.meRegisterPushToken({
    token,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
  });
  await AsyncStorage.setItem(STORAGE_KEY, token);
  return { token };
}

/**
 * Tira o token deste aparelho do backend. Chamar antes do signOut (precisa
 * do login). Nunca lança: sair da conta não pode falhar por causa disso.
 */
export async function unregisterPush(): Promise<void> {
  try {
    const token = await AsyncStorage.getItem(STORAGE_KEY);
    if (!token) return;
    await api.meRemovePushToken(encodeURIComponent(token));
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sem rede: o token fica no backend até o próximo login trocar o dono
    // ou a Expo dizer que o aparelho não está mais registrado.
  }
}

/** Rota do app que a notificação abre (o backend manda em data.url). */
export function notificationUrl(response: Notifications.NotificationResponse): string | null {
  if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return null;
  const url = response.notification.request.content.data?.url;
  return typeof url === 'string' && url.startsWith('/') ? url : null;
}
