# Notas para agentes

Leia também o AGENTS.md (regras do Expo).

- Expo SDK 58, Expo Router com rotas em `src/app/`. Código que não é rota fica fora de `src/app/`.
- Instale pacotes com `npx expo install` (escolhe versões compatíveis com o SDK).
- Chamadas à API só pelo cliente de `src/api/client.ts`. Depois de mudar o backend, rode `npm run api:generate` com ele no ar e commite `schema.d.ts` e `openapi.json`.
- Textos da interface em português.
- Antes de abrir PR: `npm run format:check && npm run lint && npm run typecheck && npm run build:web`.
