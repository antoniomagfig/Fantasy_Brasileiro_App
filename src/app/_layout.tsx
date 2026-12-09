import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { Colors } from '@/constants/theme';
import { usePendingInvite } from '@/features/leagues/pending-invite';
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

/** Quem não está logado só vê o grupo (auth); quem está, só vê as abas. */
function RootNavigator() {
  const { signedIn, loading, session } = useAuth();
  usePendingInvite(signedIn);
  usePushNotifications(loading ? null : (session?.user.id ?? null));

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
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
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
