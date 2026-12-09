import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { parseAuthCallback, type AuthCallback } from './auth-callback';
import { env } from './env';

/**
 * Na web, o cliente do Supabase consome e apaga o #access_token da URL ao ser
 * criado. Guardamos os parâmetros antes, para saber se a página abriu por um
 * link de redefinir senha (ou por um link que falhou).
 */
export const initialWebAuthCallback: AuthCallback | null =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? parseAuthCallback(window.location.href)
    : null;

/**
 * Cliente do Supabase, ou null quando as variáveis não foram definidas
 * (ainda não existe projeto de desenvolvimento). O resto do app trata o null.
 */
export const supabase: SupabaseClient | null =
  env.supabaseUrl && env.supabaseKey
    ? createClient(env.supabaseUrl, env.supabaseKey, {
        auth: {
          // No navegador o padrão (localStorage) já serve.
          ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: Platform.OS === 'web',
          lock: processLock,
        },
      })
    : null;

// No celular, só renova o token com o app em primeiro plano.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
