import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { unregisterPush } from '@/features/notifications/push';
import {
  callbackErrorMessage,
  isRecoveryCallback,
  parseAuthCallback,
  type AuthCallback,
} from '@/lib/auth-callback';
import { authErrorMessage } from '@/lib/auth-errors';
import { isSupabaseConfigured } from '@/lib/env';
import { initialWebAuthCallback, supabase } from '@/lib/supabase';

/**
 * Estado do link de redefinir senha:
 * - none: o app não abriu por um link de recuperação;
 * - ready: a sessão de recuperação está ativa e falta escolher a nova senha;
 * - error: o link veio com erro (expirado, já usado...).
 */
export type Recovery =
  { status: 'none' } | { status: 'ready' } | { status: 'error'; message: string };

/** Caminho da tela de nova senha. O link do email volta para ele. */
export const RESET_PASSWORD_PATH = 'redefinir-senha';

function initialRecovery(): Recovery {
  const cb = initialWebAuthCallback;
  if (!cb) return { status: 'none' };
  if (cb.errorCode) return { status: 'error', message: callbackErrorMessage(cb) };
  if (isRecoveryCallback(cb)) return { status: 'ready' };
  return { status: 'none' };
}

/** Para onde o link do email manda: a rota da web ou o deep link do app. */
function resetPasswordRedirectUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}/${RESET_PASSWORD_PATH}`;
  }
  // fantasybrasileirao://redefinir-senha no build; exp://IP:8081/--/redefinir-senha no Expo Go.
  return Linking.createURL(RESET_PASSWORD_PATH);
}

type AuthState = {
  /** Sessão do Supabase. Null quando deslogado ou em modo dev. */
  session: Session | null;
  /** True enquanto a sessão salva ainda está sendo lida. */
  loading: boolean;
  /** Logado de verdade ou entrou no modo dev. */
  signedIn: boolean;
  /** Entrou sem conta (só em desenvolvimento e sem Supabase configurado). */
  devMode: boolean;
  signIn(email: string, password: string): Promise<void>;
  /** profile vai para o user_metadata; o backend cria o perfil com ele. */
  signUp(
    email: string,
    password: string,
    profile: { displayName: string; teamName: string },
  ): Promise<{ needsConfirmation: boolean }>;
  signOut(): Promise<void>;
  enterDevMode(): void;
  /** Link de redefinir senha que abriu o app, se houver. */
  recovery: Recovery;
  /** True enquanto o usuário entrou pelo link e ainda não trocou a senha. */
  recovering: boolean;
  /** Manda o email com o link para redefinir a senha. */
  requestPasswordReset(email: string): Promise<void>;
  /** Troca a senha do usuário logado (inclusive na sessão de recuperação). */
  updatePassword(password: string): Promise<void>;
  /** Sai do modo de recuperação (depois de trocar a senha ou ao desistir). */
  finishRecovery(): void;
};

const AuthContext = createContext<AuthState | null>(null);

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase não configurado. Preencha as variáveis do .env (veja o README).');
  }
  return supabase;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [devMode, setDevMode] = useState(false);
  const [recovery, setRecovery] = useState<Recovery>(initialRecovery);
  // No celular, o link chega pelo Linking; segura a splash até processá-lo.
  const [linkLoading, setLinkLoading] = useState(isSupabaseConfigured && Platform.OS !== 'web');

  useEffect(() => {
    if (!supabase) return;

    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      if (event === 'PASSWORD_RECOVERY') setRecovery({ status: 'ready' });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Deep link do email no celular: a sessão vem no fragmento da URL.
  useEffect(() => {
    const client = supabase;
    if (!client || Platform.OS === 'web') return;
    let active = true;

    async function handle(cb: AuthCallback | null) {
      if (!cb || !client) return;
      if (cb.errorCode) {
        setRecovery({ status: 'error', message: callbackErrorMessage(cb) });
        return;
      }
      if (!cb.accessToken || !cb.refreshToken) return;
      const { error } = await client.auth.setSession({
        access_token: cb.accessToken,
        refresh_token: cb.refreshToken,
      });
      if (!active) return;
      if (error) {
        setRecovery({ status: 'error', message: callbackErrorMessage(cb) });
      } else if (cb.type === 'recovery') {
        setRecovery({ status: 'ready' });
      }
    }

    Linking.getInitialURL()
      .then((url) => handle(parseAuthCallback(url)))
      .catch(() => undefined)
      .finally(() => {
        if (active) setLinkLoading(false);
      });
    const sub = Linking.addEventListener('url', ({ url }) => {
      void handle(parseAuthCallback(url));
    });
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading: loading || linkLoading,
      devMode,
      signedIn: Boolean(session) || devMode,
      recovery,
      recovering: recovery.status === 'ready' && Boolean(session),
      async signIn(email, password) {
        const { error } = await requireSupabase().auth.signInWithPassword({ email, password });
        if (error) throw error;
      },
      async signUp(email, password, profile) {
        const { data, error } = await requireSupabase().auth.signUp({
          email,
          password,
          options: { data: { display_name: profile.displayName, team_name: profile.teamName } },
        });
        if (error) throw error;
        return { needsConfirmation: !data.session };
      },
      async signOut() {
        setDevMode(false);
        if (supabase) {
          // Antes do signOut: a rota precisa do login. Nunca lança.
          if (session) await unregisterPush();
          const { error } = await supabase.auth.signOut();
          if (error) throw error;
        }
      },
      enterDevMode() {
        if (__DEV__ && !isSupabaseConfigured) setDevMode(true);
      },
      async requestPasswordReset(email) {
        const { error } = await requireSupabase().auth.resetPasswordForEmail(email, {
          redirectTo: resetPasswordRedirectUrl(),
        });
        if (error) throw new Error(authErrorMessage(error));
      },
      async updatePassword(password) {
        const { error } = await requireSupabase().auth.updateUser({ password });
        if (error) throw new Error(authErrorMessage(error));
      },
      finishRecovery() {
        setRecovery({ status: 'none' });
      },
    }),
    [session, loading, linkLoading, devMode, recovery],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthState {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return ctx;
}
