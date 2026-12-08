import { defineConfig } from 'orval';

/**
 * Gera src/api/generated.ts (funções + tipos) a partir do Swagger salvo em
 * src/api/openapi.json. Todas as funções usam a instância do axios de
 * src/api/http.ts. Rode com `npm run api:generate` (que antes baixa o Swagger).
 */
export default defineConfig({
  api: {
    input: { target: './src/api/openapi.json' },
    output: {
      target: './src/api/generated.ts',
      client: 'axios-functions',
      mode: 'single',
      override: {
        mutator: { path: './src/api/http.ts', name: 'request' },
        // "DataController_clubs" com tag "data" vira dataClubs.
        operationName: (operation, route, verb) => {
          const id = operation.operationId ?? `${verb}${route}`;
          const method = id.split('_').pop() ?? id;
          const tag = operation.tags?.[0] ?? '';
          const name = `${tag}${method.charAt(0).toUpperCase()}${method.slice(1)}`;
          return name.replace(/[^A-Za-z0-9]+(.)?/g, (_, c: string | undefined) =>
            c ? c.toUpperCase() : '',
          );
        },
      },
    },
  },
});
