# Fantasy Brasileirão (app)

App do fantasy com draft do Brasileirão, em Expo (React Native) com Expo Router e TypeScript. Roda em iOS, Android e navegador.

Por enquanto tem: login com Supabase Auth, a lista de ligas do usuário, criar liga (`/liga/nova`), entrar por convite (`/liga/entrar?codigo=X`, também pelo link compartilhado), a página da liga antes do draft (convite, times, regras, marcar ou começar o draft), a sala do draft ao vivo (`/liga/[id]/draft`) e o cliente tipado da API. Meu time, Free agency e Tabela ainda são telas vazias.

A sala do draft escuta o canal privado `draft:{league_id}` do Supabase Realtime. Sem Supabase configurado (modo dev), ou se o canal cair, ela refaz o GET do draft a cada 3 s.

## Rodando

Precisa de Node 22 ou mais novo.

```bash
npm install
cp .env.example .env   # e preencha
npm run web            # navegador
npm start              # QR code para o Expo Go no celular
```

Sem as variáveis do Supabase, o app abre, avisa no login e oferece **Entrar sem conta (modo dev)**, que só existe em desenvolvimento.

## Esqueci minha senha

O login tem o link **Esqueci minha senha** (`/esqueci-senha`), que chama `resetPasswordForEmail` do Supabase. O email traz um link que volta para `/redefinir-senha`: na web é a rota do site, no celular é o deep link `fantasybrasileirao://redefinir-senha` (no Expo Go, `exp://IP:8081/--/redefinir-senha`). Ao abrir o link, o app entra numa sessão de recuperação e só mostra a tela de nova senha até ela ser trocada.

Para funcionar, no painel do Supabase (Authentication > URL Configuration > Redirect URLs) libere:

- `http://localhost:8081/redefinir-senha` (web local) e a URL do site em produção com `/redefinir-senha`;
- `fantasybrasileirao://**` (build do app);
- `exp://**` (Expo Go, só em desenvolvimento).

O SMTP padrão do Supabase só manda email para membros do projeto e tem limite baixo por hora. Para uso real, configure um SMTP próprio (por exemplo Resend) em Authentication > Emails > SMTP Settings.

## Testando no celular (Expo Go)

Para notificações push, veja [Notificações push](#notificações-push): elas precisam de um development build.

No celular, `localhost` é o próprio celular, não o seu computador. Para o app falar com a API que roda na sua máquina:

1. Celular e computador na **mesma rede Wi-Fi** (rede de visitante ou com "isolamento de clientes" não serve).
2. Descubra o IP do computador na rede. O jeito mais fácil: rode `npm start` e veja o endereço embaixo do QR code (`exp://192.168.0.10:8081`). Ou: `ipconfig` no Windows (Endereço IPv4), `ipconfig getifaddr en0` no macOS, `hostname -I` no Linux.
3. No `.env`, aponte a API para esse IP: `EXPO_PUBLIC_API_URL=http://192.168.0.10:3000`. Isso só vale no celular/emulador: a web (`npm run web`) ignora essa variável e usa o host da própria página na porta 3000 (abrindo `localhost:8081`, a API é `http://localhost:3000`). Dá para deixar o IP no `.env` e usar web e celular ao mesmo tempo.
4. Reinicie limpando o cache, para o valor novo entrar no bundle: `npm start -- -c`. Leia o QR code com o Expo Go.
5. Na aba **Ligas**, o cartão "API" mostra a URL usada e diz **Conectado** quando dá certo. Se der erro, a mensagem aparece ali.

O que o backend precisa para isso funcionar. O `main.ts` atual do backend já escuta em todas as interfaces e libera CORS, então hoje só o firewall pode atrapalhar:

- **Escutar em todas as interfaces** (`0.0.0.0`), não só em `localhost`/`127.0.0.1`. No NestJS, `app.listen(port)` sem host já escuta em todas; só não passe `'localhost'` ou `'127.0.0.1'`.
- **Firewall** do computador liberando a porta 3000 para a rede local (o Windows costuma perguntar na primeira vez; aceite para redes privadas).
- **CORS** só importa no navegador (`npm run web`), não no Expo Go. Se o site rodar em `http://localhost:8081`, o backend precisa liberar essa origem. Hoje ele usa `app.enableCors()`, que libera todas.
- **HTTP sem TLS:** em desenvolvimento o Expo Go aceita `http://` para IPs da rede local. Um build de produção vai precisar de `https://`.

Se a rede não deixar o celular ver o computador, use um túnel (`npx expo start --tunnel` só cobre o Metro, não a API). Para a API, algo como `ngrok http 3000` e a URL `https://...` dele no `EXPO_PUBLIC_API_URL`.

## Notificações push

O app registra o token do Expo no backend depois do login (pede a permissão na primeira vez) e tira o token ao sair da conta. Tocar numa notificação abre a tela certa: sala do draft ("sua vez"), aba Trocas da free agency (proposta recebida ou aceita) ou a escalação (lembrete antes da trava da rodada). O envio é do backend, pelo Expo Push Service. Código em `src/features/notifications`.

**No Android, push não funciona no Expo Go** (desde o SDK 53). Para testar, use um development build:

1. Uma vez: `npx eas-cli@latest login` e `npx eas-cli@latest init`. O `init` cria o projeto no EAS e grava o `extra.eas.projectId` no `app.json`; sem ele o app não pede token.
2. Credencial do FCM (uma vez): crie um projeto no Firebase com o pacote `com.antoniomagfig.fantasybrasileirao`, gere a chave da conta de serviço (Configurações do projeto → Contas de serviço) e suba com `npx eas-cli@latest credentials` → Android → Google Service Account Key for Push Notifications (FCM V1). O app não usa o SDK do Firebase.
3. `npx eas-cli@latest build --profile development --platform android` e instale o APK pelo link que o EAS mostra.
4. `npm run start:dev-client` e abra o app instalado (não o Expo Go). O resto do fluxo (IP do computador no `.env`) é igual ao Expo Go.
5. Faça login, aceite a permissão e confira no banco: `select * from push_tokens`. Para mandar um teste sem esperar um evento: a [ferramenta de push da Expo](https://expo.dev/notifications) com o token do banco.

No iPhone o Expo Go também não serve para push remoto de um projeto próprio; o caminho é o mesmo, com `--platform ios` (precisa de conta paga da Apple).

`npm start` continua abrindo no Expo Go (`--go`), porque o `expo-dev-client` instalado mudaria o padrão. Na web não há push.

## Variáveis de ambiente

| Variável                               | Para quê                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`                  | URL da API NestJS no celular/emulador (o IP do computador na rede). A web ignora. |
| `EXPO_PUBLIC_WEB_API_URL`              | Opcional. URL da API na web. Sem ela, a web usa `<host da página>:3000`.          |
| `EXPO_PUBLIC_SUPABASE_URL`             | URL do projeto Supabase.                                                          |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave publishable (ou anon). Nunca a service role.                                |

Tudo que começa com `EXPO_PUBLIC_` vai para dentro do app, então não coloque segredos.

## Cliente da API (axios)

Todas as chamadas passam pela instância do axios em `src/api/http.ts`, que:

- usa como `baseURL` a URL de `src/lib/env.ts` (no celular `EXPO_PUBLIC_API_URL`; na web `EXPO_PUBLIC_WEB_API_URL` ou `<host da página>:3000`) e timeout de 15 s;
- manda o token do Supabase no header `Authorization` quando há sessão;
- no 401, renova a sessão uma vez e repete a chamada; se não der, sai da conta e o app volta ao login;
- transforma qualquer falha em `ApiError` (`kind`: `network`, `timeout` ou `http`; `status`; `message` em português, ou a mensagem do NestJS quando vier).

As funções e os tipos de cada endpoint ficam em `src/api/generated.ts`, gerado do Swagger do backend pelo [orval](https://orval.dev) (configuração em `orval.config.ts`). Com o backend rodando:

```bash
npm run api:generate                                     # usa http://localhost:3000/docs-json
API_SPEC_URL=https://minha-api/docs-json npm run api:generate
```

Uso:

```ts
import { api, ApiError } from '@/api/client';

try {
  const partidas = await api.dataMatches(38); // Match[], já tipado
} catch (err) {
  if (err instanceof ApiError) console.warn(err.status, err.message);
}
```

Os nomes vêm do Swagger: `DataController_matches` com a tag `data` vira `dataMatches`. Para um endpoint que ainda não está no Swagger, use a instância direto: `http.get<Tipo>('/rota')`.

## Testar fora da temporada

Com a temporada do Brasileirão encerrada não há rodada aberta: a tela de criar liga mostra "Nenhuma rodada aberta" e o botão fica desligado. Para testar o fluxo inteiro (liga, draft, escalação, pontuação, mata-mata) com rodadas passadas, ligue o modo replay no backend (`SEASON_REPLAY=true`, só em desenvolvimento) e siga a seção "Testar fora da temporada" do README da API. Com ele ligado, a tela de criar liga avisa que está em modo de teste.

## Estrutura

```
src/
  app/            rotas (Expo Router)
    (auth)/       login e cadastro
    (tabs)/       abas: index (Ligas), meu-time, free-agency, tabela
  api/            axios (http.ts), funções geradas (generated.ts) e Swagger
  components/     componentes de UI
  constants/      tema (cores, espaçamentos)
  lib/            env e Supabase
  providers/      AuthProvider (sessão)
```

## Scripts

- `npm run lint`, `npm run typecheck`, `npm run format:check`: o que o CI roda.
- `npm run build:web`: exporta o site estático em `dist/` (SPA).
