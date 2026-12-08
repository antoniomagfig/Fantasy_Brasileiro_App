# Fantasy Brasileirão (app)

App do fantasy com draft do Brasileirão, em Expo (React Native) com Expo Router e TypeScript. Roda em iOS, Android e navegador.

Por enquanto é só a base: login com Supabase Auth, as abas principais (Ligas, Meu time, Free agency, Tabela) com telas vazias e o cliente tipado da API. Draft e regras do jogo ainda não estão aqui.

## Rodando

Precisa de Node 22 ou mais novo.

```bash
npm install
cp .env.example .env   # e preencha
npm run web            # navegador
npm start              # QR code para o Expo Go no celular
```

Sem as variáveis do Supabase, o app abre, avisa no login e oferece **Entrar sem conta (modo dev)**, que só existe em desenvolvimento.

## Variáveis de ambiente

| Variável                               | Para quê                                                    |
| -------------------------------------- | ----------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`                  | URL da API NestJS. No celular físico, use o IP da sua rede. |
| `EXPO_PUBLIC_SUPABASE_URL`             | URL do projeto Supabase.                                    |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave publishable (ou anon). Nunca a service role.          |

Tudo que começa com `EXPO_PUBLIC_` vai para dentro do app, então não coloque segredos.

## Cliente da API

Os tipos ficam em `src/api/schema.d.ts`, gerados do Swagger do backend. Com o backend rodando:

```bash
npm run api:generate                                     # usa http://localhost:3000/docs-json
API_SPEC_URL=https://minha-api/docs-json npm run api:generate
```

Uso:

```ts
import { api } from '@/api/client';

const { data, error } = await api.GET('/data/rounds/{round}/matches', {
  params: { path: { round: 38 } },
});
```

O token do Supabase vai no header `Authorization` automaticamente quando há sessão.

## Estrutura

```
src/
  app/            rotas (Expo Router)
    (auth)/       login e cadastro
    (tabs)/       abas: index (Ligas), meu-time, free-agency, tabela
  api/            cliente tipado e schema gerado
  components/     componentes de UI
  constants/      tema (cores, espaçamentos)
  lib/            env e Supabase
  providers/      AuthProvider (sessão)
```

## Scripts

- `npm run lint`, `npm run typecheck`, `npm run format:check`: o que o CI roda.
- `npm run build:web`: exporta o site estático em `dist/` (SPA).
