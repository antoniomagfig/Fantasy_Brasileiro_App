import {
  AxiosError,
  create,
  isAxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { Platform } from 'react-native';

import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase';

/**
 * Instância do axios usada por todo o app. As funções geradas do Swagger
 * (./generated.ts) passam por aqui, então baseURL, token e tratamento de
 * erro valem para todas.
 */
export const http = create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
});

/** Erro padronizado de qualquer chamada à API. */
export class ApiError extends Error {
  constructor(
    message: string,
    /** network: não chegou ao servidor; timeout: demorou demais; http: o servidor respondeu com erro. */
    readonly kind: 'network' | 'timeout' | 'http',
    /** Status HTTP, quando o servidor respondeu. */
    readonly status?: number,
    /** Corpo da resposta de erro, como veio do backend. */
    readonly data?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isUnauthorized() {
    return this.status === 401;
  }
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Requisição inválida.',
  401: 'Sua sessão expirou. Entre de novo.',
  403: 'Você não tem permissão para isso.',
  404: 'Não encontrado.',
  409: 'Conflito com o estado atual.',
  429: 'Muitas requisições. Tente de novo em instantes.',
};

/** Mensagem do NestJS ({ message: string | string[] }), se houver. */
function backendMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object' || !('message' in data)) return undefined;
  const { message } = data as { message: unknown };
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.filter((m) => typeof m === 'string').join('\n');
  return undefined;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!isAxiosError(error)) {
    return new ApiError(error instanceof Error ? error.message : 'Erro inesperado.', 'network');
  }
  if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
    return new ApiError('A API demorou demais para responder.', 'timeout');
  }
  const { response } = error;
  if (!response) {
    const hint =
      Platform.OS === 'web'
        ? 'Confira se o backend está rodando (npm run start:dev) nessa porta.'
        : 'No celular, EXPO_PUBLIC_API_URL tem que ser o IP do computador na rede (veja o README).';
    return new ApiError(`Não consegui falar com a API em ${env.apiUrl}. ${hint}`, 'network');
  }
  const status = response.status;
  const message =
    backendMessage(response.data) ??
    STATUS_MESSAGES[status] ??
    (status >= 500 ? 'Erro no servidor. Tente de novo.' : `Erro ${status}.`);
  return new ApiError(message, 'http', status, response.data);
}

// Coloca o token do Supabase em toda chamada, quando houver sessão.
http.interceptors.request.use(async (config) => {
  if (!supabase) return config;
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// 401: tenta renovar a sessão uma vez e repetir. Se não der, sai da conta,
// e o AuthProvider manda para o login. Todo erro vira ApiError.
http.interceptors.response.use(undefined, async (error: unknown) => {
  if (isAxiosError(error) && error.response?.status === 401 && supabase) {
    const config = error.config as RetriableConfig | undefined;
    if (config && !config._retried) {
      config._retried = true;
      const { data } = await supabase.auth.refreshSession();
      if (data.session) return http.request(config);
    }
    await supabase.auth.signOut().catch(() => undefined);
  }
  throw toApiError(error);
});

/**
 * Mutator do orval: as funções geradas chamam isto e recebem só o corpo da
 * resposta. Erros chegam como ApiError.
 */
export function request<T>(config: AxiosRequestConfig, options?: AxiosRequestConfig): Promise<T> {
  return http.request<T>({ ...config, ...options }).then((res) => res.data);
}

/** Tipo de erro das funções geradas (o orval lê este export). */
export type ErrorType<E = unknown> = ApiError & { readonly data?: E };
export type BodyType<B> = B;
