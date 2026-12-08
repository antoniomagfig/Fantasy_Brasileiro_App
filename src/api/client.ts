/**
 * Ponto de entrada da API. As funções e os tipos vêm de ./generated.ts,
 * gerado do Swagger do backend com `npm run api:generate` (orval + axios).
 * Todas usam a instância de ./http.ts: baseURL do .env, token do Supabase,
 * renovação no 401 e erros como ApiError.
 *
 * Exemplo:
 *   const partidas = await api.dataMatches(38);   // Match[]
 *
 * Para um endpoint que ainda não está no Swagger, use `http` direto:
 *   const { data } = await http.get<Algo>('/rota');
 */
export * as api from './generated';
export type { Club, HealthDto, Match, Player, PlayerRoundStats, RoundStatus } from './generated';
export { ApiError, http, toApiError } from './http';
