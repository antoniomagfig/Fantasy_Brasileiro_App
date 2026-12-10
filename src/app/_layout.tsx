import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Colors } from '@/constants/theme';
import { usePendingInvite } from '@/features/leagues/pending-invite';
import { useUnreadPolling } from '@/features/notifications/unread-store';
import { usePushNotifications } from '@/features/notifications/use-push-notifications';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/providers/auth-provider';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = Colors[scheme];
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <AuthProvider>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="auto" />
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

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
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
      </Stack.Protected>
      <Stack.Protected guard={!signedIn && !recovering}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      {/* Fora dos guardas: o link do email precisa abrir logado ou não. */}
      <Stack.Screen name="redefinir-senha" />
    </Stack>
  );
}
