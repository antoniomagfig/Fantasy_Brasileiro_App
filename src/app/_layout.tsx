import {
  Archivo_400Regular,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
} from '@expo-google-fonts/archivo';
import {
  SairaCondensed_500Medium,
  SairaCondensed_600SemiBold,
  SairaCondensed_700Bold,
} from '@expo-google-fonts/saira-condensed';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Colors, FontFamilies } from '@/constants/theme';
import { usePendingInvite } from '@/features/leagues/pending-invite';
import { useMarketPolling } from '@/features/market/market-store';
import { useUnreadPolling } from '@/features/notifications/unread-store';
import { usePushNotifications } from '@/features/notifications/use-push-notifications';
import { AuthProvider, useAuth } from '@/providers/auth-provider';

SplashScreen.preventAutoHideAsync();

// Um tema só (escuro): a identidade do app é a noite de estádio.
const colors = Colors.dark;
const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
  },
  fonts: {
    regular: { fontFamily: FontFamilies.body['400'], fontWeight: 'normal' as const },
    medium: { fontFamily: FontFamilies.body['500'], fontWeight: 'normal' as const },
    bold: { fontFamily: FontFamilies.display['700'], fontWeight: 'normal' as const },
    heavy: { fontFamily: FontFamilies.display['700'], fontWeight: 'normal' as const },
  },
};

export default function RootLayout() {
  // Se a fonte falhar, o app segue com a do sistema em vez de travar na abertura.
  const [fontsLoaded, fontError] = useFonts({
    Archivo_400Regular,
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
    SairaCondensed_500Medium,
    SairaCondensed_600SemiBold,
    SairaCondensed_700Bold,
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <AuthProvider>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="light" />
        <RootNavigator />
      </ThemeProvider>
    </AuthProvider>
  );
}

/**
 * Quem não está logado só vê o grupo (auth); quem está, só vê as abas. Quem
 * abriu o link de redefinir senha fica preso na tela de nova senha até trocá-la.
 */
function RootNavigator() {
  const { signedIn, loading, recovering, session } = useAuth();
  usePendingInvite(signedIn);
  // Na sessão de recuperação de senha o usuário ainda não entrou de verdade.
  usePushNotifications(loading || recovering ? null : (session?.user.id ?? null));
  useUnreadPolling(signedIn && !loading && !recovering);
  useMarketPolling(signedIn && !loading && !recovering);

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: FontFamilies.display['700'], fontSize: 20 },
      }}>
      <Stack.Protected guard={signedIn && !recovering}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="liga/nova" options={{ headerShown: true, headerBackTitle: 'Ligas' }} />
        <Stack.Screen
          name="liga/entrar"
          options={{ headerShown: true, headerBackTitle: 'Ligas' }}
        />
        <Stack.Screen
          name="liga/[id]/draft"
          options={{ headerShown: true, headerBackTitle: 'Ligas' }}
        />
        <Stack.Screen
          name="liga/[id]/index"
          options={{ headerShown: true, headerBackTitle: 'Ligas' }}
        />
        <Stack.Screen
          name="liga/[id]/confronto/[matchupId]"
          options={{ headerShown: true, headerBackTitle: 'Liga' }}
        />
        <Stack.Screen
          name="jogador/[id]"
          options={{ headerShown: true, headerBackTitle: 'Voltar' }}
        />
        <Stack.Screen
          name="liga/[id]/ajustes"
          options={{ headerShown: true, headerBackTitle: 'Liga' }}
        />
        <Stack.Screen
          name="notificacoes"
          options={{ headerShown: true, headerBackTitle: 'Voltar' }}
        />
        <Stack.Screen name="admin" options={{ headerShown: true, headerBackTitle: 'Perfil' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn && !recovering}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      {/* Fora dos guardas: o link do email precisa abrir logado ou não. */}
      <Stack.Screen name="redefinir-senha" />
    </Stack>
  );
}
