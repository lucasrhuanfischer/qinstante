# API (`apps/api`)

Regras de escopo da API NestJS do Qinstante (`@qinstante/api`). O Claude carrega este arquivo sozinho ao trabalhar em `apps/api`. Veja também o [`CLAUDE.md`](../../CLAUDE.md) raiz (regras de ouro), o [`AGENTS.md`](../../AGENTS.md) (contrato com a Web) e o [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md) (visão de sistema, auth e infra). Recurso de referência: **`event`** (`src/module/event/useCases/event/createEvent/`).

## Stack

NestJS 10 sobre **Fastify** · TypeScript com `strict: false` · **Prisma 6** + PostgreSQL · `class-validator` + `class-transformer` · passport-jwt (3 estratégias) · Swagger em `/docs` · Jest (unit + e2e) · Pino + New Relic. Porta `PORT=4000` em dev.

A API atende três públicos: **organizador/admin** (painel), **convidado** (sem cadastro, via link do evento) e **webhook** da Stripe. Mensagens ao usuário em **pt-BR**; identificadores em inglês. O fluxo do convidado (`memory`: upload e listagem) é o mais sensível a carga e rede ruim.

## Estrutura

```
src/
├── main.ts                 # Fastify, helmet, versionamento URI (/v1), Swagger /docs, Pino, New Relic
├── app.module.ts           # importa os *ApplicationModule; filtro e interceptor globais
├── module/                 # domínios
│   ├── event/              # ⭐ referência: event, eventConfig, eventAccess, memory
│   │   ├── domain/         # Entity, ValueObject, coleções, serviços de domínio
│   │   ├── dto/            # DTOs de saída (EventDTO, MemoryDTO…)
│   │   ├── mappers/        # toDomain / toPersistence / toDTO
│   │   ├── repositories/   # interface + Symbol · implementations/ · tests/ (fakes)
│   │   └── useCases/       # uma pasta por ação
│   ├── auth/  billing/  user/  webhook/
│   └── shared/             # domínio compartilhado (file, log)
└── shared/                 # infra e cross-cutting (não é domínio)
    ├── core/               # domain/ (Entity, ValueObject, Mapper, UniqueEntityID) · logic/ (Guard, GenericErrors) · infra/ (prisma/base.repository.ts, transactionManager, messageLogger, pagination)
    ├── decorators/         # @Validated*, @ValidatedBody/Query/Params, @GetUser, @GetEvent, @GetEventSession, @GetRequester
    ├── guards/             # JwtAuth, JwtRefresh, UserRole, JwtEventAuth, JwtUserOrEventAuth, EventEndAt, StripeWebhook
    ├── strategies/         # jwt, jwtRefresh, jwtEvent
    ├── interceptors/       # transformResponse ({data, meta}), logRequest, fileValidator
    ├── exceptions/         # HttpExceptionFilter
    ├── infra/              # database/prisma · paymentGateway (stripe) · queue (sqs)
    ├── services/           # als · cache · fileStore (aws-s3) · jwt
    └── types/              # enums por domínio (EventStatusEnum…) + common
prisma/
├── schema.prisma           # só generator + datasource
├── schema/*.prisma         # models: event, memory, billing, user, shared
└── migrations/             # imutáveis depois da main
```

Aliases: `@/*` → `src/*`, `@database/*` → `prisma/*`. Use-os em import entre módulos.

## O use case (a unidade de trabalho)

Cada ação vive em `src/module/<dominio>/useCases/<recurso>/<ação>/`:

| Arquivo | Papel |
|---------|-------|
| `<ação>.controller.ts` | Rota. Guards, `@ApiTags`, `@GetUser()`/`@GetEvent()`, `@ValidatedBody()`; chama o service dentro de `transactionManager.run(...)` quando escreve; devolve `Mapper.toDTO(...)`. |
| `<ação>.service.ts` | `@Injectable()` com `execute(dto)`. Toda a regra de negócio. Injeta repositórios por `Symbol`. Falha com `throw`. |
| `<ação>.error.ts` | `namespace XErrors` com classes que estendem `GenericErrors.*`, mensagem em pt-BR. |
| `<ação>.module.ts` | Amarra controller + service + providers (`{ provide: IXRepositorySymbol, useClass: XRepository }`). |
| `dto/<ação>.dto.ts` | Entrada com os decorators `@Validated*`. Campo preenchido pelo controller leva `@ApiHideProperty()`. |
| `<ação>.service.spec.ts` | Unit com fakes: sucesso + cada `throw`. |
| `<ação>.controller.e2e-spec.ts` | e2e (supertest + Postgres), quando o fluxo HTTP importa. |

Agregação: `<ação>.module.ts` → `<recurso>.module.ts` → `<dominio>Application.module.ts` → `app.module.ts`.

## Receita de ponta a ponta

Detalhada na skill **`/new-use-case`** (schema: **`/prisma-migration`**).

1. **Schema** (se precisar): edite `prisma/schema/<x>.prisma` → `pnpm --filter @qinstante/api migration:create` → revise o SQL gerado → `pnpm db:migrate`.
2. **Domínio**: Entity/ValueObject em `module/<dominio>/domain/`, construtor privado + `static create(props, id?)` validando com `Guard` e lançando `GenericErrors.InvalidParam`.
3. **Repositório**: método na interface (`<x>.repository.interface.ts`, com o `Symbol`) e na implementação (`implementations/<x>.repository.ts`, sempre via `this.manager()`); atualize o fake em `repositories/tests/`.
4. **Mapper**: `toDomain`/`toPersistence`/`toDTO` cobrindo os campos novos; DTO de saída em `module/<dominio>/dto/`.
5. **Service** + **errors** + **DTO de entrada**.
6. **Controller** com o guard certo + **module** registrado no `<recurso>.module.ts`.
7. **Teste** `<ação>.service.spec.ts` (+ e2e se tocou HTTP).
8. **Contrato**: atualize `apps/web/src/lib/services/*` e `apps/web/src/shared/types/dtos/*` no mesmo PR.

## Regras

### Erros

- `throw` de `GenericErrors.*` ou de subclasse no `.error.ts`. **Não existe `Either`/`Result`.**

| Situação | Lançar | HTTP |
|----------|--------|------|
| não encontrado | `NotFound` | 404 |
| parâmetro/regra inválida | `InvalidParam` | 400 |
| sem permissão | `NotAuthorized` | 401 |
| já existe | `Conflict` | 409 |
| falha ao criar | `NotCreated` | 403 |
| gateway externo falhou | `BadGateway` | 502 |

- O `HttpExceptionFilter` responde `{ message, statusCode }` e registra o erro (rotas `/v1/*`). Não monte resposta de erro no controller. A Web exibe `message`: escreva a mensagem como copy de produto.

### Resposta

- Devolva o DTO cru; o `TransformResponseInterceptor` embrulha em `{ data }`. Listagem devolve `{ data, meta }` (`PaginatedResult<T>`, `BaseRepository.buildPaginationMeta()`). Download devolve `StreamableFile`, sem envelope.

### Repositórios, transação e soft delete

- Injete pela interface: `@Inject(IXRepositorySymbol) private readonly xRepo: IXRepository`. Nunca pela classe concreta.
- `BaseRepository` (`src/shared/core/infra/prisma/base.repository.ts`) traz `findById/findAll/create/update/delete/...` e paginação. Acesse o model **só** por `this.manager()`: ele pega a transação ativa (ALS, `nestjs-cls`) e injeta `deletedAt: null` nos finds quando `usesSoftDelete = true`. Não filtre `deletedAt` à mão.
- Escrita em mais de um repositório: `this.transactionManager.run(() => this.useCase.execute(...))`, normalmente no controller.
- Mapper é singleton (`export default EventMapper`).

### Domínio × aplicação

- Serviço em `domain/**/services/**` é **regra pura**: não injeta repositório, `ConfigService`, file store, gateway nem SDK. O que orquestra infra é use case (pode ser um use case interno, sem controller).
- `validateEventAccess`, `validateUserAccess`, `addFile` e `replaceFile` são legados que violam isso. Não os use como modelo.

### Validação de entrada

- Prefira os wrappers de `src/shared/decorators` (`@ValidatedString('nome')`, `@ValidatedUUID`, `@ValidatedEnum`, `@ValidatedDateString`, `@ValidatedIds`, `@ValidatedBoolean`…): já trazem mensagem pt-BR e `Transform`. Decorator cru de `class-validator` só sem wrapper.
- `@ValidatedBody()` = `Body` + `ValidationPipe({ transform: true, whitelist: true })`. Query e params: `@ValidatedQuery()` / `@ValidatedParams('id')`.
- Upload: `FileFieldsInterceptor([{ name: 'image', maxCount: 1 }])` + `FileValidatorInterceptor` + `@UploadedFiles()` + `@ApiConsumes('multipart/form-data')` (modelo: `createEvent.controller.ts`).

### Autorização

| Público | Guard | Contexto |
|---------|-------|----------|
| organizador | `JwtAuthGuard` | `@GetUser()` |
| admin | `JwtAuthGuard` + `UserRoleGuard` (nessa ordem) | `@GetUser()` |
| convidado | `JwtEventAuthGuard` | `@GetEvent()`; `@GetEventSession()` traz a sessão do token (`accessId`, `accessType`, `guestId`) |
| convidado, só durante o evento | `JwtEventAuthGuard` + `EventEndAtGuard` | `EventEndAtGuard` compara com `endAt` |
| organizador ou convidado | `JwtUserOrEventAuthGuard` (`authorization` tem precedência; token inválido não cai para o `event-token`) | `@GetRequester()` → `{ user }` ou `{ event }` |
| webhook | `StripeWebhookGuard` (`x-api-secret`) | — |

- Toda rota nova tem guard, salvo decisão explícita registrada no plano. Organizador comum só enxerga os próprios eventos: cheque posse no service.
- Rota de duas frentes (`GET /memory`, `POST /memory/download`): o controller traduz o `Requester` em `userId`/`isAdmin`/`guestEventId` (`@ApiHideProperty()` no DTO) e o service decide por `guestEventId`. Para checar posse de evento, use `Event.isOwnedBy(userId)`.
- Em rota de convidado, o passport grava o `Event` também em `request.user`: ali `@GetUser()` devolve um `Event`, não um `User`. Use `@GetEvent()` (só convidado) ou `@GetRequester()` (duas frentes), que decide por `request.event`.

### Prisma e migrations

- Models só em `prisma/schema/*.prisma`, com sufixo `Model`, `@@map` em snake_case, UUID, `createdAt/updatedAt/deletedAt` `Timestamptz`.
- `migration:create` gera o SQL sem aplicar. Revise antes de aplicar: o deploy roda `prisma migrate deploy` no start do container, contra o Supabase de produção. Coluna `NOT NULL` nova em tabela com dados precisa de default ou backfill no próprio SQL.
- ⛔ Nunca edite migration que já chegou à `main`. Corrija com uma migration nova.
- Mudou schema → atualize mapper, DTO, fakes e os tipos da Web.

### Infra externa

- Arquivos: `IFileStoreService` (`shared/services/fileStore`, implementação S3). Use case não chama o SDK da AWS direto.
- Pagamento: `shared/infra/paymentGateway` (interface + factory, implementação Stripe). Webhook entra em `module/webhook/useCases/payment/processPayment`.
- Fila SQS: implementação pronta, `SqsModule` comentado em `app.module.ts`. Não ative sem chaves no ambiente.
- Log estruturado com Pino; `console.log` é erro de lint (`warn`/`error`/`info` liberados).

## Estilo

ESLint 8 (`.eslintrc.js`) + Prettier (`.prettierrc`): **2 espaços**, aspas simples, `;`, `trailingComma: 'all'`, `printWidth: 112`. `import/order` é erro (externo → builtin → interno → sibling → parent, linha em branco entre grupos); o hook de format e o `lint:fix` reordenam. `strict: false`: o compilador não protege de `null`/`undefined`; trate ausência com `isEmpty`/`filledArray` (`shared/core/utils/undefinedHelpers`).

Nomes: `createEvent.service.ts`, `event.repository.ts`, `event.mapper.ts`; entidade sem sufixo (`Event`), VO descritivo (`EventSlug`), `XxxDTO`, `XxxEnum`, `XxxModel`, `IXRepositorySymbol`.

## Definition of Done

```bash
pnpm --filter @qinstante/api lint
pnpm --filter @qinstante/api typecheck
pnpm --filter @qinstante/api test
pnpm --filter @qinstante/api test:e2e   # tocou controller/fluxo HTTP; precisa de pnpm db:up
pnpm check                              # antes de entregar: o que o CI cobra
```

- Use case novo tem `.spec.ts` com sucesso e cada `throw`. Teste no nível mais barato que prova o comportamento: service com fakes cobre quase tudo; e2e quando o objeto do teste é o HTTP, o guard ou a query real no Postgres.
- Contrato mudou → Web atualizada no mesmo PR.
- Migration nova → SQL revisado e citado no handoff.
- Não aplique migration em banco que não seja o local sem o "sim" do usuário.

## Armadilhas

- ❌ Tratar trecho antigo do `README.md` como verdade sobre arquitetura. A verdade é este arquivo e o código.
- ❌ `Result`/`Either`, Zod ou Yup. Aqui é `throw` + `class-validator`.
- ❌ Prisma sem `this.manager()`: perde a transação e o filtro de soft delete.
- ❌ Model em `prisma/schema.prisma`.
- ❌ Montar `{ data }` ou corpo de erro à mão.
- ❌ Esquecer mapper, fake e `.spec.ts` ao mudar schema ou regra.
- ❌ Usar `pnpx prisma@x`: use `pnpm --filter @qinstante/api exec prisma ...`.
- ❌ Esperar que só código dispare deploy: qualquer arquivo em `apps/api/**` marca a API como alterada no CI, e um push na `main` redeploya. Ver [`docs/AI-WORKFLOW.md`](../../docs/AI-WORKFLOW.md#cicd-e-deploy-o-que-dispara-o-quê).
