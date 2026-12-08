import createClient, { type Middleware } from 'openapi-fetch';

import { env } from '@/lib/env';
import { supabase } from '@/lib/supabase';

import type { components, paths } from './schema';

/** Coloca o token do Supabase em toda chamada, quando houver sessão. */
const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (!supabase) return request;
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  },
};

/**
 * Cliente tipado da API. Os tipos vêm de ./schema.d.ts, gerado do Swagger
 * do backend com `npm run api:generate`.
 *
 * Exemplo: const { data, error } = await api.GET('/data/clubs');
 */
export const api = createClient<paths>({ baseUrl: env.apiUrl });
api.use(authMiddleware);

export type Schemas = components['schemas'];
export type Club = Schemas['Club'];
export type Player = Schemas['Player'];
export type Match = Schemas['Match'];
export type RoundStatus = Schemas['RoundStatus'];
export type PlayerRoundStats = Schemas['PlayerRoundStats'];
