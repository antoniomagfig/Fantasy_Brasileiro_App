/**
 * Variáveis de ambiente do app. Só as que começam com EXPO_PUBLIC_ chegam
 * ao bundle, e precisam ser lidas com process.env.NOME literal (o Metro
 * substitui na hora do build). Veja .env.example.
 */

import { Platform } from 'react-native';

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function withoutTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

/**
 * URL da API.
 * - Web: EXPO_PUBLIC_WEB_API_URL, se definida. Senão, o mesmo host da página
 *   na porta 3000 (localhost:8081 → http://localhost:3000). Assim o IP da rede
 *   de EXPO_PUBLIC_API_URL, que serve para o celular, não atrapalha o navegador.
 * - Celular/emulador: EXPO_PUBLIC_API_URL (o IP do computador na rede).
 */
function resolveApiUrl(): string {
  if (Platform.OS === 'web') {
    const webUrl = clean(process.env.EXPO_PUBLIC_WEB_API_URL);
    if (webUrl) return withoutTrailingSlash(webUrl);
    const location = typeof window === 'undefined' ? undefined : window.location;
    if (location?.hostname) return `${location.protocol}//${location.hostname}:3000`;
    return 'http://localhost:3000';
  }
  return withoutTrailingSlash(clean(process.env.EXPO_PUBLIC_API_URL) ?? 'http://localhost:3000');
}

export const env = {
  /** URL base da API NestJS, sem barra no final. */
  apiUrl: resolveApiUrl(),
  supabaseUrl: clean(process.env.EXPO_PUBLIC_SUPABASE_URL),
  /** Chave publishable (ou a anon key antiga) do projeto Supabase. Nunca a service role. */
  supabaseKey: clean(process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
} as const;

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseKey);
