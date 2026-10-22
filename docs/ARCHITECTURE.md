# Arquitetura

Visão de sistema do Qinstante: como as peças se conectam, do celular do convidado ao banco de produção. As convenções de implementação ficam em [`AGENTS.md`](../AGENTS.md) e nos `CLAUDE.md` de cada app ([`apps/api`](../apps/api/CLAUDE.md), [`apps/web`](../apps/web/CLAUDE.md)); o mapa rápido está no [`CLAUDE.md`](../CLAUDE.md) raiz. Vocabulário em [`GLOSSARY.md`](GLOSSARY.md).

## Produto

O Qinstante é um SaaS mobile-first (navegador, não app nativo) para eventos sociais, com foco em casamento.

1. O **organizador** cria uma conta, cadastra o evento (nome, link/slug, datas, capa, cores) e paga o plano pelo checkout da Stripe.
2. Com o pagamento aprovado, o evento fica **publicado** e o organizador compartilha um **link ou QR code**.
3. O **convidado** abre o link no celular, **sem cadastro**, tira ou escolhe uma foto, escreve uma mensagem e envia. Cada envio é uma **memória**.
4. As memórias formam uma **galeria coletiva** que os convidados veem e que o organizador pode **apresentar ao vivo** (slideshow em tela cheia), moderar (ocultar, apagar) e baixar.
5. A galeria continua acessível até `availableUntil`, calculado a partir do fim do evento e dos dias de acesso do plano.

Monetização: um plano pago por evento (`PlanTypeEnum.EVENT_BASIC`, preço e `accessDays` em `plan`). Admin pode criar evento de teste sem cobrança (`isForTesting`).

## Públicos

| Público | Onde usa | Como entra | Prioridade |
|---------|----------|------------|------------|
| Visitante | `(home)` em `/` | — | SEO e conversão |
| Organizador | `(painel)` em `/painel` | e-mail + senha | clareza de formulário e gestão |
| Admin | `(painel)` (mesmas telas, mais poderes) | conta com `type = admin` | operação: planos, usuários, eventos de qualquer dono |
| Convidado | `(event)` em `/evento/[slug]` | link/QR com `?t=<id do acesso>` | performance, rede ruim, muita gente junta |
| Stripe | rota de webhook | `x-api-secret` | idempotência do status de pagamento |

## Topologia

```
 celular do convidado / navegador do organizador
                 │
                 ▼
 ┌──────────────────────────────┐   Vercel (Root Directory apps/web)
 │ apps/web  Next.js 16  :3000  │   (home) · (painel) · (event)
 │  proxy.ts (proteção de rota) │
 │  /api/v1/[...path] ──────────┼──┐  proxy catch-all
 │  /api/v1/webhook/process-... │  │  ◄── Stripe (webhook)
 └──────────────────────────────┘  │
                                   ▼
 ┌──────────────────────────────┐   VPS Hostinger (Docker, porta 80)
 │ apps/api  NestJS 10  :4000   │   guards → use case → domínio → repositório → Prisma
 │  /v1/*  ·  /health-check     │
 │  Swagger /docs               │
 └───┬──────────┬──────────┬────┘
     ▼          ▼          ▼
 Supabase    AWS S3     Stripe API        + New Relic (APM) · Discord (alertas) · Pino (logs)
 (Postgres)  (arquivos) (checkout)
```

## As apps

### `apps/api` (`@qinstante/api`)

NestJS 10 sobre Fastify, Prisma 6, PostgreSQL. Clean Architecture/DDD por domínio em `src/module/`:

| Domínio | O que tem |
|---------|-----------|
| `event` | `event`, `eventConfig` (cores, mensagem de boas-vindas), `eventAccess` (links de acesso `guest`/`owner`), `memory` |
| `billing` | `plan`, `payment` (criação do checkout) |
| `user` | usuários (`admin`/`common`) |
| `auth` | `signUp`, `signIn`, `refresh`, `signInByToken` (convidado) |
| `webhook` | `processPayment` (eventos de checkout da Stripe) |
| `shared` | `file` (upload S3), `log` (registro de erros em tabela) |

O caminho de uma requisição:

```
HTTP → guard → controller → transactionManager.run → service.execute
        → domínio (Entity/ValueObject, Guard) + repositório (interface → Prisma via this.manager())
        → mapper.toDTO → TransformResponseInterceptor → { data, meta }
erro → throw GenericErrors.* → HttpExceptionFilter → { message, statusCode } (+ log em tabela nas rotas /v1)
```

- **ALS** (`nestjs-cls`, middleware em todas as rotas) carrega a transação ativa e o evento autenticado; o `BaseRepository.manager()` usa a transação e injeta `deletedAt: null` nos finds.
- Erro não tem `code`: a Web exibe `message`. Ver [`AGENTS.md`](../AGENTS.md#erros).

### `apps/web` (`@qinstante/web`)

Next.js 16 (App Router, Turbopack), React 19, Tailwind 4 + antd, React Query, Zustand, RHF + Yup. Três route groups com prioridades diferentes (tabela de públicos acima). Não tem backend de domínio próprio: tudo passa pela API.

```
componente → hook (React Query) → service (classe, src/lib/services) → axios (useApi()) → /api/v1/... → API /v1/...
```

No servidor (SSR, server actions) o axios chama `NEXT_PUBLIC_API_URL/v1` direto; no browser, sempre o proxy `/api/v1`, que mantém os tokens no mesmo domínio e evita CORS.

### `packages/`

Vazio. Reservado para `packages/contracts` (DTOs compartilhados), que substituiria o espelho manual de tipos em `apps/web/src/shared/types/dtos/`.

## Fluxo de dados de ponta a ponta: um convidado envia uma foto

1. O convidado abre `https://qinstante.com.br/evento/<slug>?t=<eventAccessId>`.
2. `EventContext` lê `t`, chama `POST /auth/sign-in-by-token`. A API acha o `EventAccess`, valida o evento (`validateEventAccess`: status `published` ou `in_progress` e `availableUntil` não vencido) e devolve um JWT de convidado com `expiresAt = availableUntil`.
3. A Web grava o `eventToken` em cookie. Daí em diante, `useApi()` usa o `eventClient`, que manda o header `event-token`.
4. O convidado escolhe a foto; `useMemory.compressImage()` reduz para no máximo 1920px antes do envio.
5. `POST /memory` (multipart) passa por `JwtEventAuthGuard` + `EventEndAtGuard` (bloqueia depois de `endAt`). O use case sobe o arquivo no S3 (`AddFileService` → `IFileStoreService`) e grava `file` + `memory` numa transação.
6. A galeria (`/evento/[slug]/fotos`) lista memórias paginadas e mostra com `ProgressiveImage`.

## Autenticação: as três frentes

| Token | Quem | Estratégia / guard | Segredo | Transporte |
|-------|------|--------------------|---------|-----------|
| `accessToken` | organizador/admin | `jwt.strategy` / `JwtAuthGuard` | `JWT_SECRET` | cookie na Web → `Authorization: Bearer` |
| `refreshToken` | organizador/admin | `jwtRefresh.strategy` / `JwtRefreshGuard` | `JWT_REFRESH_SECRET` | cookie → header `refresh-token` |
| `eventToken` | convidado | `jwtEvent.strategy` / `JwtEventAuthGuard` | `JWT_EVENT_SECRET` | cookie → header `event-token` |
| `x-api-secret` | webhook | `StripeWebhookGuard` | `STRIPE_WEBHOOK_SECRET` (API) = `NEXT_API_SECRET` (Web) | header posto pela rota da Web |

**Organizador.** `POST /auth/sign-in` devolve access + refresh. `useAuth` (Zustand) grava os cookies; `src/proxy.ts` barra rota privada sem `accessToken` decodificável (redireciona para `/entrar?redirect=...`) e manda quem já está logado de `/entrar`/`/cadastro` para `/painel`. `AuthInitializer` restaura a sessão no mount. Admin é o mesmo login com `type = admin`; rotas de admin somam `UserRoleGuard`.

⚠️ Qualquer **401** que a API devolver para o `client` autenticado limpa os cookies e dispara `auth:session-expired`, o que desloga o organizador. Por isso `GenericErrors.NotAuthorized` (401) não serve para "você não pode mexer neste evento": para recurso alheio, prefira `NotFound`.

**Convidado.** Não tem conta. O link do evento carrega o id de um `EventAccess` (`?t=`); `signInByToken` troca esse id por um `eventToken` com validade até `availableUntil`. `JwtEventAuthGuard` põe o evento em `request.event` (`@GetEvent()`); `EventEndAtGuard` restringe ações ao período do evento. Evento encerrado leva o convidado direto para a galeria.

**Webhook.** A Stripe chama `https://<web>/api/v1/webhook/process-payment`. A rota da Web acrescenta `x-api-secret = NEXT_API_SECRET` e repassa para `POST /v1/webhook/payment/process-payment` na API, onde `StripeWebhookGuard` compara com `STRIPE_WEBHOOK_SECRET`. ⚠️ Hoje ninguém valida a assinatura `stripe-signature` do evento, e o guard libera tudo quando `STRIPE_WEBHOOK_SECRET` está vazio. Pendência em [`PRE-PRODUCTION.md`](PRE-PRODUCTION.md).

## Pagamento e status do evento

1. `createEvent`: organizador comum cria em `pending_payment`; o use case busca o plano `event_basic`, calcula `availableUntil = fim do dia (endAt + accessDays)` e cria o `payment` com o checkout da Stripe (`paymentUrl`). Plano com preço zero não gera cobrança e o evento nasce `published`; sem plano `event_basic` cadastrado, o evento fica em `pending_payment` sem checkout.
2. A tela `confirmar-pagamento` redireciona para o checkout hospedado.
3. `processPayment` traduz o evento da Stripe:

| Evento Stripe | Evento | Pagamento |
|---------------|--------|-----------|
| `checkout.session.completed` | `published` | `approved` |
| `checkout.session.async_payment_succeeded` | `published` | `approved` |
| `checkout.session.expired` | `cancelled` | `expired` |
| `checkout.session.async_payment_failed` | `pending_payment` | `rejected` |

Os status `in_progress` e `completed` existem no enum, mas nenhum código atual transiciona para eles automaticamente.

## Persistência

- PostgreSQL via Prisma 6, schema **modular**: `apps/api/prisma/schema.prisma` (generator + datasource) e os models em `prisma/schema/{event,memory,billing,user,shared}.prisma` (`EventModel`, `EventConfigModel`, `EventAccessModel`, `MemoryModel`, `PaymentModel`, `PlanModel`, `UserModel`, `FileModel`, `LogModel`).
- UUID em todo id, `created_at/updated_at/deleted_at` em `timestamptz`, tabelas em snake_case (`@@map`).
- **Soft delete** nas entidades de domínio, aplicado pelo `BaseRepository`.
- Migrations em `prisma/migrations/`, aplicadas **no start do container** (`prisma migrate deploy` no `CMD` do `Dockerfile`). Um PR com migration mexe no banco de produção no deploy seguinte. Migration aplicada não se edita.
- Local: `pnpm db:up` sobe Postgres em `:5438` (`apps/api/docker-compose.db.yml`). O e2e usa um schema próprio criado em `prisma/prisma-test-setup.ts`.
- Arquivos (capa do evento, fotos) ficam no **AWS S3**; o banco guarda só `file` (nome, path, url, tamanho). Os hosts liberados para `next/image` estão em `apps/web/next.config.ts`.

## Infra de produção

| Peça | Onde | Detalhe |
|------|------|---------|
| Web | **Vercel** | Integração Git, Root Directory `apps/web`. Preview por branch/PR, produção na `main`. `vercel-ignore.sh` pula o build quando nada da web mudou desde o último deploy. |
| API | **VPS Hostinger** | Docker Manager da Hostinger, `apps/api/docker-compose.prod.yml`, porta 80, imagem `guilhermebittelbrunn/event-mvp:<tag>` (variável `API_IMAGE`). Healthcheck em `/health-check`. |
| Banco | **Supabase** (Postgres) | `POSTGRES_URL` no `.env` de produção da API. |
| Arquivos | **AWS S3** | `AWS_S3_*`. |
| Pagamento | **Stripe** | Checkout hospedado + webhook. `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`. |
| Observabilidade | **New Relic** | `apps/api/newrelic.js`, `require('newrelic')` no topo do `main.ts`. Logs Pino. Alertas de erro no Discord (`messageLogger`). |
| E-mail transacional | — | Não existe na `main`. Plano: Resend via SMTP, ver [`PRE-PRODUCTION.md`](PRE-PRODUCTION.md). |
| Fila | AWS SQS | Implementação pronta, `SqsModule` desligado em `app.module.ts`. |

Variáveis da API em produção: secret **`API_ENV_FILE`** do environment `production` no GitHub (um `KEY=valor` por linha), enviado à Hostinger a cada deploy. Sem ele, valem as variáveis do painel da Hostinger. Variáveis da Web: painel da Vercel.

## CI/CD

```
PR ──► CI (só o que mudou) ──► "CI ok" (check obrigatório na main)
main ──► CI ──► API marcada como alterada? ──► build da imagem ──► Docker Hub (latest + sha-xxxx)
                                               ──► API da Hostinger ──► espera a ação ──► smoke /health-check
     └──► Vercel builda a web sozinha (vercel-ignore.sh decide)
```

- **`.github/workflows/ci.yml`**: o job `changes` (dorny/paths-filter) marca `api` e `web`. API: `lint typecheck test build` + e2e com Postgres 16 (aplica as migrations do zero antes). Web: `lint typecheck` e depois `build`. `CI ok` agrega e falha se algum job falhou.
- **`.github/workflows/deploy-api.yml`**: chamado pelo CI em push na `main` com a API alterada, ou manualmente (Actions → Deploy API → Run workflow). Usa o environment `production` (`DOCKERHUB_TOKEN`, `HOSTINGER_API_KEY`, `API_ENV_FILE`, `HOSTINGER_VM_ID`, `HOSTINGER_PROJECT_NAME`, `API_URL`).
- **Rollback da API**: cada deploy publica `:sha-xxxxxxx`. Defina `API_IMAGE_TAG=sha-xxxxxxx` no `API_ENV_FILE` e rode o Deploy API manualmente.
- Quais arquivos disparam o quê: [`AI-WORKFLOW.md`](AI-WORKFLOW.md#cicd-e-deploy-o-que-dispara-o-quê).

## Tooling

- **Turborepo** orquestra `dev`/`lint`/`typecheck`/`test`/`test:e2e`/`build` (`turbo.json`); `generate` (Prisma) roda antes de `build`, `typecheck`, `test` e `dev`.
- **pnpm workspaces** (`apps/*`, `packages/*`), lockfile único. Postinstall só para o que está em `onlyBuiltDependencies`.
- **Husky**: `commit-msg` roda o commitlint (Conventional Commits, `scope-enum` como aviso); `pre-commit` roda o lint-staged de cada app (`.lintstagedrc.json`).
- Lint/format: ESLint 8 + Prettier na API (2 espaços), ESLint 9 + Prettier na Web (4 espaços).

## Onde cada coisa vive

| Camada | Caminho |
|--------|---------|
| Use cases | `apps/api/src/module/<dominio>/useCases/<recurso>/<ação>/` |
| Domínio | `apps/api/src/module/<dominio>/domain/` |
| Repositórios / mappers | `apps/api/src/module/<dominio>/{repositories,mappers}/` |
| Base de domínio, erros, repositório base | `apps/api/src/shared/core/` |
| Guards / estratégias | `apps/api/src/shared/{guards,strategies}/` |
| Schema e migrations | `apps/api/prisma/` |
| Proxy para a API | `apps/web/src/app/api/v1/[...path]/route.ts` |
| Services e clientes HTTP | `apps/web/src/lib/{services,clients}/` |
| DTOs espelhados | `apps/web/src/shared/types/dtos/` |
| Hooks, store, componentes | `apps/web/src/shared/{hooks,store,components}/` |
| Middleware | `apps/web/src/proxy.ts` |
