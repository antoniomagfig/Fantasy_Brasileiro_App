/**
 * Lê os parâmetros que o Supabase Auth põe no link do email (fluxo implícito):
 * `...#access_token=...&refresh_token=...&type=recovery` quando deu certo, ou
 * `...#error=...&error_code=otp_expired&error_description=...` quando não.
 * Aceita os parâmetros tanto no fragmento (#) quanto na query (?).
 */
export type AuthCallback = {
  type?: string;
  accessToken?: string;
  refreshToken?: string;
  errorCode?: string;
  errorDescription?: string;
};

export function parseAuthCallback(url: string | null | undefined): AuthCallback | null {
  if (!url) return null;
  const params = new URLSearchParams();
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  if (queryIndex !== -1) {
    const end = hashIndex > queryIndex ? hashIndex : url.length;
    new URLSearchParams(url.slice(queryIndex + 1, end)).forEach((v, k) => params.set(k, v));
  }
  if (hashIndex !== -1) {
    new URLSearchParams(url.slice(hashIndex + 1)).forEach((v, k) => params.set(k, v));
  }

  const callback: AuthCallback = {
    type: params.get('type') ?? undefined,
    accessToken: params.get('access_token') ?? undefined,
    refreshToken: params.get('refresh_token') ?? undefined,
    errorCode: params.get('error_code') ?? params.get('error') ?? undefined,
    errorDescription: params.get('error_description') ?? undefined,
  };
  if (!callback.accessToken && !callback.errorCode) return null;
  return callback;
}

export function isRecoveryCallback(cb: AuthCallback | null): boolean {
  return Boolean(cb && !cb.errorCode && cb.type === 'recovery' && cb.accessToken);
}

/** Mensagem em português para um link que falhou. */
export function callbackErrorMessage(cb: AuthCallback): string {
  if (cb.errorCode === 'otp_expired') {
    return 'Este link expirou ou já foi usado. Peça um novo.';
  }
  return 'Não foi possível validar o link. Peça um novo.';
}
