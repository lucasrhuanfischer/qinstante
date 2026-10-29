# Glossário

Vocabulário do Qinstante: os termos que aparecem no código, nos `CLAUDE.md`, nas specs e nas conversas com a IA. Para a visão de sistema, veja [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Produto

- **Evento** — a festa cadastrada pelo organizador (`EventModel`, entidade `Event`): nome, slug, descrição, capa, `startAt`, `endAt`, `availableUntil`, status, configuração visual e links de acesso. É o recurso de referência do código.
- **Memória** — uma foto enviada por um convidado, com mensagem e identificação opcionais (`MemoryModel`, entidade `Memory`). Pode ser **ocultada** (`hidden`) pelo organizador sem ser apagada. Guarda o IP de quem enviou.
- **Galeria** — o conjunto de memórias de um evento. O convidado vê em `/evento/[slug]/fotos`; o organizador modera e baixa em `/painel/eventos/[id]/detalhes`.
- **Apresentação** — o slideshow em tela cheia da galeria (`/painel/eventos/[id]/apresentar`), aberto numa janela separada para projetar na festa.
- **Organizador** — quem cria a conta e o evento e paga o plano. Usuário com `UserTypeEnum.COMMON`. Opera o `(painel)`.
- **Admin** — usuário com `UserTypeEnum.ADMIN`. Usa as mesmas telas com mais poderes: planos, usuários, evento em nome de outro usuário, evento de teste sem cobrança (`isForTesting`).
- **Convidado** — quem entra pelo link/QR do evento, **sem cadastro**, e envia memórias. Opera o `(event)`.
- **Acesso (`EventAccess`)** — um link de entrada do evento, do tipo `guest` ou `owner` (`EventAccessTypeEnum`). O `id` do acesso vai na URL como `?t=` e é trocado por um `eventToken`.
- **Slug** — o identificador do evento na URL (`/evento/<slug>`), único entre eventos ativos. Value object `EventSlug`. Conflito lança `CreateEventErrors.SlugAlreadyInUse` ("Link de acesso do evento já em uso").
- **Configuração do evento (`EventConfig`)** — cores (primária, secundária, fundo, texto e contrastes) e mensagem de boas-vindas que personalizam a experiência do convidado.
- **Plano** — o produto vendido, cobrado **por evento** (`PlanModel`). Hoje só existe `PlanTypeEnum.EVENT_BASIC`. Tem `price` (centavos, `currency` BRL), `accessDays` e `enabled`.
- **Pagamento** — a cobrança de um evento (`PaymentModel`), com o id da sessão de checkout (`integratorId`), a `paymentUrl` e o status (`PaymentStatusEnum`: `pending`, `approved`, `rejected`, `expired`). Integrador único: Stripe.
- **`availableUntil`** — até quando o evento aceita acesso de convidado e a galeria fica disponível. Calculado no `createEvent` como o fim do dia de `endAt + plan.accessDays`; no evento trial, o fim do dia de `endAt + min(7, plan.accessDays)` (7 quando não há plano ou `accessDays` é nulo ou menor que 1). Quando o trial é pago, o webhook recalcula com `plan.accessDays`. Vira o `expiresAt` do `eventToken` e é rechecado em `validateEventAccess`.
- **`endAt`** — o fim do evento. `EventEndAtGuard` bloqueia, depois dele, as ações que só valem durante a festa (como enviar memória). Não confundir com `availableUntil`.
- **Status do evento (`EventStatusEnum`)** — `draft`, `pending_payment`, `published`, `in_progress`, `completed`, `cancelled`. O convidado entra em `published` ou `in_progress`; no evento trial, também em `draft` e `pending_payment`. O webhook move entre `pending_payment`, `published` e `cancelled`, e devolve o trial a `draft` quando o checkout expira ou é recusado. Nenhum código atual transiciona para `in_progress` ou `completed` sozinho. Evento `in_progress` não pode ser apagado.
- **Evento trial** — evento de teste grátis criado pela home (`isTrial`, coluna `is_trial`). Nasce em `draft`, dura no máximo 7 dias, recebe até 10 envios de foto no total (apagadas e ocultas contam) e não permite download. Cada conta comum cria 1 trial a cada 7 dias, contando os apagados; admin não tem limite. `POST /event/:id/convert-to-paid` abre o checkout de um trial ainda não publicado, e o pagamento aprovado chama `Event.endTrial()`, que tira os limites.
- **Conta sem senha** — conta criada só com o e-mail (`POST /auth/sign-up-passwordless`), com senha aleatória que ninguém conhece. Entra por magic link. O cadastro só funciona com `TRIAL_SIGNUP_ENABLED=true` na API; a home consulta `GET /auth/sign-up-passwordless/status` para decidir se o CTA abre o wizard do trial ou leva a `/entrar`.
- **Magic link** — link de acesso de uso único (`MagicLinkModel`), válido por 30 minutos, enviado por e-mail no cadastro sem senha e em `POST /auth/magic-link`. Abre `/entrar/magic?token=...`, que troca o token por sessão em `POST /auth/magic-link/verify`. O pedido de link responde sempre `{ sent: true }`, exista ou não a conta.

## Autenticação

- **`accessToken` / `refreshToken`** — JWTs da sessão do organizador, guardados em cookie pela Web e enviados como `Authorization: Bearer` e header `refresh-token`. Guards `JwtAuthGuard` e `JwtRefreshGuard`.
- **`eventToken`** — JWT do convidado, emitido por `POST /auth/sign-in-by-token`, enviado no header `event-token`. Guard `JwtEventAuthGuard`; o evento fica em `request.event` (`@GetEvent()`).
- **`x-api-secret`** — o segredo que a rota de webhook da Web acrescenta ao repassar o evento da Stripe para a API. O `StripeWebhookGuard` compara com `STRIPE_WEBHOOK_SECRET`, mas hoje o guard não está aplicado em nenhuma rota (ver [`PRE-PRODUCTION.md`](PRE-PRODUCTION.md) §2).
- **`UserRoleGuard`** — exige admin. Sempre depois do `JwtAuthGuard`.
- **`EventEndAtGuard`** — exige que o evento não tenha passado de `endAt`. Sempre depois do `JwtEventAuthGuard`.
- **`useApi()`** — hook da Web que escolhe o cliente axios pela rota: `/evento/*` usa o `eventClient`, o resto usa o `client` autenticado.
- **`proxy.ts`** — o middleware do Next 16 (era `middleware.ts`). Em `apps/web/src/proxy.ts`, faz a proteção de rota do painel.

## API: camadas e contratos

- **Use case** — a unidade de trabalho da API: uma pasta por ação em `src/module/<dominio>/useCases/<recurso>/<ação>/` com controller, service (`execute`), `error.ts`, module, `dto/` e testes. Também pode existir sem controller, quando orquestra infra para outros use cases.
- **`GenericErrors`** — o namespace de erros base (`src/shared/core/logic/genericErrors.ts`): `NotFound` 404, `InvalidParam` 400, `NotAuthorized` 401, `NotCreated` 403, `Conflict` 409, `BadGateway` 502, `Unexpected` 500. Cada ação estende em `<ação>.error.ts` (ex.: `CreateEventErrors`). A falha é sempre `throw`.
- **`HttpExceptionFilter`** — filtro global que transforma qualquer exceção em `{ message, statusCode, code? }` e registra o erro.
- **`code` do erro** — identificador estável e opcional no corpo do erro (`error.response.data.code` no axios), passado como segundo argumento das classes de `GenericErrors` (ex.: `EMAIL_ALREADY_EXISTS`, `TRIAL_WEEKLY_LIMIT_REACHED`, `MAGIC_LINK_INVALID`). Na Web chega como `FormattedError.code`, e as constantes ficam em `apps/web/src/shared/consts/apiErrorCodes.ts`. A Web decide fluxo pelo `code`, nunca pelo texto de `message`. Código novo é mudança de contrato e entra nos dois lados no mesmo PR.
- **Envelope `{ data, meta }`** — o formato de toda resposta de sucesso, aplicado pelo `TransformResponseInterceptor`. `meta` só em listagem paginada.
- **Entity / ValueObject** — classes de domínio em `module/<dominio>/domain/`, com construtor privado e `static create()` que valida com `Guard` e lança `GenericErrors.InvalidParam`. A entidade tem identidade (`UniqueEntityID`); o value object (`EventSlug`, `EventStatus`) é imutável.
- **`Guard`** (de domínio) — utilitário de validação em `src/shared/core/logic/guard.ts` (`againstNullOrUndefinedBulk`, `inRange`, `isOneOf`…). Não confundir com guard do NestJS.
- **Serviço de domínio** — regra de negócio pura em `domain/**/services/**`, reutilizada entre use cases. Não acessa infra (há legados que acessam; não são modelo).
- **Repositório** — interface `IXRepository` + `IXRepositorySymbol` + implementação Prisma (`implementations/`) + fake de teste (`tests/`). Estende o `BaseRepository`.
- **`BaseRepository`** — `src/shared/core/infra/prisma/base.repository.ts`. CRUD, paginação e soft delete. Todo acesso ao Prisma passa por `this.manager()`.
- **Mapper** — singleton com `toDomain` (Prisma → entidade), `toPersistence` (entidade → Prisma) e `toDTO` (entidade → resposta). Ex.: `EventMapper`.
- **DTO** — de entrada: classe com `@Validated*` em `useCases/.../dto/`; de saída: tipo em `module/<dominio>/dto/`. Na Web, o espelho fica em `apps/web/src/shared/types/dtos/` e `src/lib/services/<recurso>/types.ts`.
- **Soft delete** — apagar grava `deletedAt`; os finds filtram `deletedAt: null` sozinhos quando o repositório tem `usesSoftDelete = true`.
- **Transação** — `transactionManager.run(() => ...)` no controller. A transação viaja pelo **ALS** (`nestjs-cls`) até os repositórios.
- **Schema modular** — models Prisma separados em `prisma/schema/*.prisma`; `prisma/schema.prisma` só tem generator e datasource.
- **Fake** — implementação em memória de um repositório (`FakeXRepository`) e fábrica de entidade (`fakeX()`), usadas nos `*.service.spec.ts`.

## Web

- **Frente** — um dos três route groups: `(home)` (landing), `(painel)` (organizador/admin), `(event)` (convidado).
- **Service (Web)** — classe `XService extends BaseService` em `src/lib/services/<recurso>/service.ts`, registrada no `Client`. É a única camada que fala HTTP.
- **Proxy catch-all** — `src/app/api/v1/[...path]/route.ts`: o browser chama `/api/v1/...` e a rota repassa para a API `:4000/v1`.
- **`useXCrud` / `useFindXById`** — os dois formatos de hook de dados: CRUD com mutations e listagem paginada; busca por id com `enabled: !!id`.
- **`HookForm*`** — inputs de `src/shared/components/hookForm/` que ligam os inputs base (`form/`) ao React Hook Form. Prop de erro é `error`.
- **`FormContainer`** — o casco de formulário em `src/shared/components/form/container`.
- **Tokens do tema** — cores da marca no Tailwind (`soft-gold`, `matte-black`, `snow-white`, `champagne`, `gray`, `brand`). Toda cor de componente sai deles, com variante `dark:`.

## Fluxo de trabalho

- **Slice vertical** — a unidade de entrega: uma feature atravessando `apps/api` (schema → domínio → repositório + mapper → use case → controller) e `apps/web` (DTO → service → hook → UI). É também a ordem de implementação e de commit.
- **Contrato** — rota, payload, resposta, status e mensagem de erro que a Web consome. Mudou num lado, muda no outro no mesmo PR.
- **Spec** — a ficha de uma funcionalidade **candidata** em `specs/<id>.md`: problema, público, evidência, corte de MVP, regras de negócio, critérios de sucesso, fora de escopo. Responde **o quê** e **por quê**; o **como** é do `analyze/plan.md`. Ver [`specs/README.md`](../specs/README.md).
- **`/write`** — comando que transforma **uma ideia do usuário** numa spec, entrevistando-o até fechar as decisões. O `/spec` faz descoberta ampla, reconciliação e priorização.
- **Arquivar uma spec** — movê-la de `specs/` para `docs/features/<slug>/spec.md` quando o `/spec --sync` confirma a entrega **no código**. Mantém `specs/` significando "o que falta".
- **Backlog** — `specs/BACKLOG.md`, o índice priorizado das specs. Fonte da ordem; o arquivo da spec é a fonte do conteúdo.
- **Nota de pesquisa** — `specs/research/<topico>.md`: levantamento com fontes, `collected` e `revalidate_after`. As specs citam a nota.
- **Deriva** — o corte de MVP foi implementado, mas diferente do especificado. Detectada pelo `/spec --sync`.
- **`depends_on` / `contends_on`** — campos da spec: o primeiro diz o que precisa estar entregue **antes**; o segundo, com quais specs ela briga por arquivo se rodar **ao mesmo tempo**.
- **`STATE.md`** — índice e gate do pipeline de uma tarefa, em `docs/features/<slug>/`. Status por etapa (`pending`/`in-progress`/`done`/`blocked`); `spec: <id>` quando veio de spec. Ver [`TASK-PIPELINE.md`](TASK-PIPELINE.md).
- **Handoff** — o resumo conciso que uma etapa deixa para a próxima (`develop/handoff.md`, `review/review.md`), declarando o instrumento de cada afirmação.
- **Verificar no `/test`** — a lista que o `/review` deixa no `review.md` com o que não dá para confirmar lendo código, cada item com repro sugerido. É por onde o QA começa.
- **🔒 não verificado** — critério de aceite que ninguém conseguiu medir (falta infra externa, conta, dado). Nem ✅ nem ❌.
- **Validação no browser** — a passada com `agent-browser` (light, dark, mobile) feita **uma vez**, no `/test`, pelo `analista-qa`, o único agent que executa o produto.
- **Branch protegida** — `main` (e `master`/`production` por segurança). Nunca recebe commit direto; tudo entra por PR com `CI ok`.
- **Workspace do Conductor** — cópia de trabalho isolada, numa branch `guilhermebittelbrunn/<cidade>`. O `revisor-codigo` renomeia para `<project>/<type>/<title>` antes de commitar.
