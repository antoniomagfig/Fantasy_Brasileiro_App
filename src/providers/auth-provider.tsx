import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';

import { unregisterPush } from '@/features/notifications/push';
import { isSupabaseConfigured } from '@/lib/env';
import { supabase } from '@/lib/supabase';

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
  signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }>;
  signOut(): Promise<void>;
  enterDevMode(): void;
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

  useEffect(() => {
    if (!supabase) return;

    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      devMode,
      signedIn: Boolean(session) || devMode,
      async signIn(email, password) {
        const { error } = await requireSupabase().auth.signInWithPassword({ email, password });
        if (error) throw error;
      },
      async signUp(email, password) {
        const { data, error } = await requireSupabase().auth.signUp({ email, password });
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
    }),
    [session, loading, devMode],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthState {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return ctx;
}
