/**
 * Variáveis de ambiente do app. Só as que começam com EXPO_PUBLIC_ chegam
 * ao bundle, e precisam ser lidas com process.env.NOME literal (o Metro
 * substitui na hora do build). Veja .env.example.
 */

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export const env = {
  /** URL base da API NestJS, sem barra no final. */
  apiUrl: (clean(process.env.EXPO_PUBLIC_API_URL) ?? 'http://localhost:3000').replace(/\/+$/, ''),
  supabaseUrl: clean(process.env.EXPO_PUBLIC_SUPABASE_URL),
  /** Chave publishable (ou a anon key antiga) do projeto Supabase. Nunca a service role. */
  supabaseKey: clean(process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
} as const;

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseKey);
