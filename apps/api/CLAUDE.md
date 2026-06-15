# CLAUDE.md — event-mvp / API (Qinstante)

Guia para o Claude trabalhar bem neste repositório. Leia antes de editar. É a **fonte de verdade** das convenções; o que estiver em conflito aqui vence suposições vindas de outros projetos.

> ⚠️ **Atenção, LLM:** o `package.json` se chama `nestjs-boilerplate` e o `README.md` é o **README genérico do boilerplate** (fala de Heroku, GCP, Azure, "User Module de exemplo", `messaging/`, etc.). **Não trate o README como fonte de verdade** — vários caminhos e descrições dele não batem com o código real. A arquitetura real é **DDD + use cases por feature** descrita aqui. Este repo é a **API** que serve o front `event-client`.

---

## 1. O produto

**Qinstante** é uma aplicação **mobile-first** para **eventos sociais** — o foco hoje é casamento. O organizador cria um evento e compartilha um **link/QR code**; os convidados acessam **sem cadastro** e enviam **"memórias"** (fotos), que aparecem numa galeria coletiva e podem ser apresentadas ao vivo.

**Este repositório é a API** (NestJS). Ele é o backend de domínio que o front-end **`event-client`** (Next.js) consome em **`:4000`** (`NEXT_PUBLIC_API_URL` → proxy `/api/v1` → `:4000/v1`). Mesmo produto, dois repos.

A API atende **3 públicos** (espelham as 3 frentes do front):

| Público               | Como autentica                          | Onde no código                                                  | Observações                                        |
| --------------------- | --------------------------------------- | --------------------------------------------------------------- | -------------------------------------------------- |
| **Organizador/Admin** | `accessToken` (Bearer) + `refreshToken` | `JwtAuthGuard` / `JwtRefreshGuard` (+ `UserRoleGuard` p/ admin) | CRUD de evento, memórias, planos, acessos.         |
| **Convidado**         | `eventToken` (header `event-token`)     | `JwtEventAuthGuard` (+ `EventEndAtGuard`)                       | Sem cadastro. Envia/lista memórias do evento.      |
| **Webhooks**          | segredo (`x-api-secret`)                | `StripeWebhookGuard`                                            | Recebe eventos de pagamento do Stripe (via front). |

**Invariantes do produto:**

- **pt-BR nas mensagens ao usuário.** Mensagens de erro/validação que chegam ao cliente vão em **português** (ex.: `'Link de acesso do evento já em uso'`). Identificadores de código (classes, métodos, variáveis) em **inglês**.
- **Performance no fluxo do convidado.** Convidados podem estar em rede ruim, em massa, durante o evento. Endpoints de `memory` (upload/listagem) são os mais sensíveis.
- **Soft delete por padrão** em entidades de domínio (ver [§9](#9-persistência-prisma)).

---

## 2. Stack & comandos

- **NestJS 10** sobre **Fastify** (`@nestjs/platform-fastify`), **TypeScript 5.7** (`strict: false`, veja [§13](#13-typescript-strict-false)).
- **Prisma 6.9** + **PostgreSQL**. Schema **modular** em `prisma/schema/*.prisma`.
- **Validação:** `class-validator` + `class-transformer` (**não** Zod/Yup).
- **Auth:** `@nestjs/passport` + `passport-jwt` (3 estratégias). `argon2`/`bcrypt` p/ hash.
- **Docs:** Swagger (`@nestjs/swagger`) em `/docs`.
- **Infra:** AWS S3 (upload), AWS SQS (fila), Stripe (pagamento), Discord (alertas), New Relic + Pino (observabilidade).
- **Testes:** **Jest** (unit `*.spec.ts` + e2e `*.e2e-spec.ts`). **Este repo TEM testes** (diferente do front).
- **Gerenciador: pnpm** · **Node 22.13.0** (`.nvmrc`). Prisma é invocado via `pnpx prisma@6.9.0` nos scripts. **Não use `npm`/`yarn`.**

```bash
pnpm install            # instala deps
pnpm dev                # nest start --watch + prisma studio (porta da API: PORT=4000; studio: 5555)
pnpm build              # nest build
pnpm start              # nest start
pnpm start:prod         # produção (node -r newrelic dist/src/main.js)

pnpm lint               # eslint --fix em {src,apps,libs,test}/**/*.ts  (inclui Prettier via plugin)
pnpm typechecks         # tsc --noEmit  (ATENÇÃO: o script é "typechecks", no plural)
pnpm test               # jest (unit)
pnpm test:watch         # jest --watch
pnpm test:cov           # jest --coverage
pnpm test:e2e           # jest --config jest.config-e2e.ts

# Banco de dados
pnpm up:db              # sobe o Postgres (docker-compose.db.yml)
pnpm down               # derruba o Postgres
pnpm migration:create   # prisma migrate dev --create-only  (gera SQL, NÃO aplica)
pnpm migration:run      # prisma migrate deploy && prisma generate
pnpm generate           # prisma generate (regenera o client)
pnpm seed:run           # prisma db seed
pnpm studio             # prisma studio
```

> ⚠️ **O comando de tipos é `pnpm typechecks`** (plural), não `typecheck`. **Não existe** `lint` sem `--fix` (o script já aplica fix). A versão do pnpm **não** está fixada em `packageManager`.

**CI/Husky:** Husky roda `lint-staged` no pre-commit — `.lintstagedrc.json` aplica `pnpm eslint --fix` em `**/*.ts` (o ESLint estende `plugin:prettier/recommended`, então o Prettier roda junto). **commitlint** valida Conventional Commits no commit-msg.

---

## 3. Arquitetura (a espinha dorsal) — Clean Architecture / DDD

Cada feature é uma fatia vertical. O fluxo de uma requisição:

```
HTTP → Controller → UseCase (service) → Domain (Entity/ValueObject) + Repository (interface→impl) → Prisma
                                      ↘ Mapper (toDomain / toPersistence / toDTO)
Resposta ← Mapper.toDTO ← TransformResponseInterceptor (embrulha em { data, meta })
Erro     ← HttpExceptionFilter (mapeia GenericAppError → HTTP status)
```

### 3.1 Use case (a unidade de trabalho)

O recurso **`event`** é a referência canônica. Cada **ação** vive numa pasta própria sob `module/<dominio>/useCases/<recurso>/<ação>/`, contendo:

| Arquivo                         | Papel                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<ação>.controller.ts`          | Rota HTTP. Guards, `@ApiTags`, extrai `@GetUser()`/`@GetEvent()`, valida `@ValidatedBody()`, chama o service dentro do `transactionManager.run(...)`, devolve `Mapper.toDTO()`. |
| `<ação>.service.ts`             | `@Injectable()` com `execute(dto)`. **Toda a regra de negócio.** Injeta repositórios por `Symbol`. Lança erros de domínio (`throw`).                                            |
| `<ação>.error.ts`               | `namespace XxxErrors` com classes que estendem `GenericErrors.*` (mensagens em pt-BR).                                                                                          |
| `<ação>.module.ts`              | `@Module` que amarra controller + service + providers (repos via `{ provide: ISymbol, useClass: Impl }`).                                                                       |
| `dto/<ação>.dto.ts`             | DTO de entrada com decorators `class-validator` (`@ValidatedString` etc.).                                                                                                      |
| `<ação>.service.spec.ts`        | Teste unitário (Jest + fakes).                                                                                                                                                  |
| `<ação>.controller.e2e-spec.ts` | Teste e2e (supertest) — quando aplicável.                                                                                                                                       |

Os módulos de ação são agregados: `<recurso>.module.ts` (ex.: `event.module.ts`) importa todos os `<ação>.module.ts`; `<dominio>Application.module.ts` (ex.: `eventApplication.module.ts`) importa os `<recurso>.module.ts`; e `app.module.ts` importa os `*ApplicationModule`.

### 3.2 Tratamento de erro — `throw`, **não** Either/Result

**Aqui NÃO existe `Result`/`Either`.** Use cases sinalizam falha com **`throw`** de uma subclasse de `GenericAppError`:

- Erros genéricos: `GenericErrors.NotFound`, `.NotCreated`, `.NotAuthorized`, `.Unexpected`, `.InvalidParam`, `.Conflict`, `.BadGateway` (em `src/shared/core/logic/genericErrors.ts`).
- Erros específicos da ação: em `<ação>.error.ts`, estendendo um genérico. Ex.:
  ```ts
  export namespace CreateEventErrors {
    export class SlugAlreadyInUse extends GenericErrors.InvalidParam {
      constructor(slug: EventSlug) {
        super(`Link de acesso do evento já em uso: ${slug.value}`);
      }
    }
  }
  ```
- O **`HttpExceptionFilter`** (global, `src/shared/exceptions/httpException.filter.ts`) traduz `GenericAppError` → status HTTP via `GenericErrors.getStatusCode()`, e também trata `HttpException` e `AxiosError`. Em rotas `/v1/*` ele registra o erro via `RegisterLogService`. **Não monte respostas de erro à mão no controller** — só lance o erro certo.

### 3.3 Domínio: Entity, ValueObject, Guard

- **`Entity<Props>`** (`src/shared/core/domain/Entity.ts`): identidade por `UniqueEntityID`. Domínio expõe **getters/setters** sobre `this.props`; o estado fica em `props`.
- **`ValueObject<Props>`** (ex.: `EventSlug`, `EventStatus`): imutável, sem identidade, validado na criação. Construtor **privado** + `static create()`.
- **Factory `static create(props, id?)`**: valida invariantes com **`Guard`** (`againstNullOrUndefinedBulk`, `inRange`, `isOneOf`, `isValidDatetimeInterval`…) e **lança `GenericErrors.InvalidParam`** se falhar. Exemplo real (`Event.create`):
  ```ts
  const guarded = Guard.againstNullOrUndefinedBulk([{ argument: props.name, argumentName: 'nome' }, ...]);
  if (!guarded.succeeded) throw new GenericErrors.InvalidParam(guarded.message);
  ```
- **Aggregates / coleções** (`Memories`, `EventAccesses`): agrupam entidades-filhas; têm `create()` que aceita lista opcional.
- **Serviços de domínio** (regra de negócio pura reutilizável entre use cases) vivem em `domain/<recurso>/services/<nome>/`.

> 🧱 **Regra de camadas — serviço de domínio NÃO acessa infra.** Um serviço em `domain/**/services/**` deve conter **apenas regra de negócio pura**: pode usar outras entidades/VOs/serviços de domínio, mas **não** pode injetar repositórios, `IMailService`, `IFileStoreService`, `ConfigService`, SDKs externos (Stripe/AWS) nem qualquer adaptador de infraestrutura. Qualquer lógica que **orquestre infra** (persistir, enviar e-mail, ler config, chamar gateway) pertence à **camada de aplicação** — ou seja, a um **use case** em `useCases/<...>/` (mesmo que seja um use case interno, sem controller, compartilhado por outros — ex.: `useCases/createMagicLink/`). Domínio = puro; use case = orquestra infra.
>
> ⚠️ Alguns serviços de domínio **legados** ainda violam essa regra (`validateEventAccess`, `addFile`, `replaceFile`, `validateUserAccess` injetam repositório/fileStore). São candidatos a migrar para a camada de aplicação; **não** os use como modelo para código novo.

### 3.4 Repositórios — interface + `Symbol` + implementação + fakes

Padrão de inversão de dependência por todo lado:

- **Interface** `repositories/<recurso>.repository.interface.ts` declara `IXRepository extends IBaseRepository<Domain>` **e** exporta `export const IXRepositorySymbol = Symbol('IXRepository')`.
- **Implementação** `repositories/implementations/<recurso>.repository.ts`: `@Injectable()` `class XRepository extends BaseRepository<'xModel', Domain, XModel> implements IXRepository`. Define `mapper = XMapper;` e (se aplicável) `usesSoftDelete = true;`.
- **Injeção**: services recebem `@Inject(IXRepositorySymbol) private readonly xRepo: IXRepository`; o módulo provê `{ provide: IXRepositorySymbol, useClass: XRepository }`.
- **`BaseRepository`** (`src/shared/core/infra/prisma/base.repository.ts`) entrega `findById/findByIds/findAll/create/createBulk/update/updateBulk/delete/deleteBulk` + paginação (`getPaginationParams`, `buildPaginationMeta`). Acesse o model **sempre via `this.manager()`** — ele resolve a transação ativa (ALS) e aplica um Proxy que injeta `deletedAt: null` nos finds (soft delete transparente).
- **Fakes** para teste em `repositories/tests/repositories/fakeX.repository.ts` (+ entidades fake em `repositories/tests/entities/fakeX.ts`).

### 3.5 Mappers

`mappers/<recurso>.mapper.ts` estende `Mapper<Domain, Model, DTO>` e implementa:

- `toDomain(model)` → entidade de domínio (reconstrói VOs e `UniqueEntityID`).
- `toPersistence(domain)` → objeto plano do Prisma (`toValue()` dos IDs/VOs).
- `toDTO(domain)` → o que vai pro cliente.

Exportado como **instância singleton** (`const EventMapper = new BaseEventMapper(); export default EventMapper;`). Tem helpers `toDomainOrNull/OrUndefined`, `toDTOOrNull/OrUndefined`.

### 3.6 Transações & ALS

- **`ITransactionManager`** (`@Inject(ITransactionManagerSymbol)`): envolva escritas que tocam múltiplos repos em `this.transactionManager.run(() => this.useCase.execute(...))` — normalmente **no controller** (veja `createEvent.controller.ts`).
- **ALS** (`nestjs-cls`, `AlsMiddleware` em `*`): guarda a transação (`tx`) no contexto da request; o `BaseRepository.manager()` a usa automaticamente.

---

## 4. Estrutura de pastas

```
src/
├── main.ts                    # bootstrap: Fastify, helmet, versioning (/v1), Swagger /docs, Pino, newrelic
├── app.module.ts              # raiz: importa *ApplicationModule, registra APP_FILTER e APP_INTERCEPTOR globais
├── module/                    # domínios (bounded contexts)
│   ├── event/                 # ⭐ recurso de referência (event + eventConfig + memory + eventAccess)
│   │   ├── domain/            # Entity, ValueObject, Aggregates, serviços de domínio
│   │   ├── dto/               # DTOs de saída do domínio (EventDTO, MemoryDTO…)
│   │   ├── mappers/           # toDomain/toPersistence/toDTO
│   │   ├── repositories/      # interface + Symbol + implementations/ + tests/ (fakes)
│   │   └── useCases/          # uma pasta por ação (controller/service/error/module/dto/spec)
│   ├── user/  billing/  auth/  webhook/   # mesma estrutura
│   └── shared/                # domínio compartilhado entre módulos (file, log…)
└── shared/                    # infra & cross-cutting (NÃO é domínio)
    ├── core/                  # domain/ (Entity, VO, Mapper, Identifier), logic/ (Guard, GenericErrors), infra/ (BaseRepository, transactionManager), utils/
    ├── config/                # configuration() (lê env)
    ├── decorators/            # @Validated* (class-validator), @GetUser, @GetEvent, @ValidatedBody/Query/Params
    ├── guards/                # JwtAuthGuard, JwtEventAuthGuard, JwtRefreshGuard, UserRoleGuard, EventEndAtGuard, StripeWebhookGuard
    ├── strategies/            # jwt / jwtRefresh / jwtEvent (passport)
    ├── interceptors/          # TransformResponseInterceptor ({data,meta}), LogRequest, composite, fileValidator
    ├── exceptions/            # HttpExceptionFilter (global)
    ├── infra/                 # database/prisma, queue/aws-sqs, paymentGateway/stripe
    ├── services/              # als, cache, fileStore/aws-s3, jwt
    └── types/                 # tipos por domínio (enums como EventStatusEnum) + common (PaginatedResult, UpdateFields…)
prisma/
├── schema.prisma             # generator + datasource (NÃO adicione models aqui)
└── schema/*.prisma           # models modulares: event, billing, memory, shared, user
```

**Path aliases** (`tsconfig.json`): `@/*` → `src/*`; `@database/*` → `prisma/*`. Use sempre os aliases em imports cross-module.

---

## 5. Autenticação & tokens

Três estratégias passport (espelham os 3 cookies/tokens do front):

| Token            | Estratégia (`strategies/`) | Guard               | Segredo (env)        | Uso                               |
| ---------------- | -------------------------- | ------------------- | -------------------- | --------------------------------- |
| **accessToken**  | `jwt.strategy`             | `JwtAuthGuard`      | `JWT_SECRET`         | Organizador/admin (Bearer).       |
| **refreshToken** | `jwtRefresh.strategy`      | `JwtRefreshGuard`   | `JWT_REFRESH_SECRET` | Renovação de sessão.              |
| **eventToken**   | `jwtEvent.strategy`        | `JwtEventAuthGuard` | `JWT_EVENT_SECRET`   | Convidado (header `event-token`). |

- `JwtAuthGuard` popula `request.user` → pegue com **`@GetUser()`**. `UserRoleGuard` exige admin (use **depois** do `JwtAuthGuard`).
- `JwtEventAuthGuard` popula `request.event` → pegue com **`@GetEvent()`**. Combine com **`EventEndAtGuard`** para bloquear ações após o fim do evento (ex.: `createMemory`).
- Casos de uso de auth: `module/auth/useCases/` — `signUp`, `signIn` (access+refresh), `signInByToken` (gera `eventToken` do convidado), `refresh`.

---

## 6. Validação de entrada (DTOs)

- DTO de entrada é uma **classe** com decorators de `class-validator`. **Prefira os wrappers em `src/shared/decorators`** (`@ValidatedString('nome')`, `@ValidatedUUID`, `@ValidatedDateString`, `@ValidatedEnum`, `@ValidatedBoolean`, `@ValidatedIds`, `@ValidatedNested`…) — eles já trazem mensagem em pt-BR + `Transform` (trim, coerção). Recorra a decorators crus de `class-validator` só quando não houver wrapper.
- No controller, extraia o corpo com **`@ValidatedBody()`** (= `Body` + `ValidationPipe({ transform: true, whitelist: true })`). Para query/params use `@ValidatedQuery()` / `@ValidatedParams('id')`.
- Campos preenchidos pelo controller (não pelo cliente) levam `@ApiHideProperty()` (ex.: `isAdmin`, `image`).
- Upload: `@UseInterceptors(FileFieldsInterceptor([{ name: 'image', maxCount: 1 }]), FileValidatorInterceptor)` + `@UploadedFiles()`, com `@ApiConsumes('multipart/form-data')`.

---

## 7. Formato de resposta

O **`TransformResponseInterceptor`** (global) embrulha **toda** resposta:

- Valor único → `{ data: <valor> }`.
- `{ data, meta }` (paginação) → mantém `{ data, meta }`.
- `StreamableFile`/`Buffer` (downloads) → passa direto, sem embrulhar.

Portanto **retorne o DTO/array cru** do controller (via `Mapper.toDTO`); não monte `{ data: ... }` à mão. Listagens retornam `PaginatedResult<T>` (`{ data, meta }`) — use `BaseRepository.buildPaginationMeta()`.

---

## 8. Erros — referência rápida

| Situação                 | O que lançar                                           | Status HTTP |
| ------------------------ | ------------------------------------------------------ | ----------- |
| Entidade não encontrada  | `GenericErrors.NotFound` (ou subclasse em `.error.ts`) | 404         |
| Parâmetro/regra inválida | `GenericErrors.InvalidParam`                           | 400         |
| Sem permissão            | `GenericErrors.NotAuthorized`                          | 401         |
| Conflito (já existe)     | `GenericErrors.Conflict`                               | 409         |
| Falha ao criar           | `GenericErrors.NotCreated`                             | 403         |
| Gateway externo falhou   | `GenericErrors.BadGateway`                             | 502         |

Mensagens **em pt-BR**. Crie subclasses específicas em `<ação>.error.ts` quando a mensagem for específica da ação.

---

## 9. Persistência (Prisma)

- **Schema modular:** models ficam em `prisma/schema/*.prisma` (`event`, `billing`, `memory`, `shared`, `user`). **NÃO adicione models em `prisma/schema.prisma`** (ele só tem `generator`/`datasource`; o comentário no topo avisa).
- Convenção de nome: models terminam em `Model` (ex.: `EventModel`, `MemoryModel`). IDs são UUID.
- **Soft delete:** repos com `usesSoftDelete = true` — `delete()` vira `update { deletedAt }`, e o Proxy do `manager()` filtra `deletedAt: null` em todos os finds **automaticamente**. Não filtre `deletedAt` à mão.
- **Workflow de migration:** edite o `.prisma` → `pnpm migration:create` (gera SQL sem aplicar; revise) → `pnpm migration:run` (aplica + `generate`). Após mudar o schema, **atualize o Mapper** (toDomain/toPersistence) e o DTO correspondentes. A skill **`prisma-migration`** detalha isso.
- `pnpm generate` regenera o client após qualquer mudança de schema.

---

## 10. Infra & serviços externos

Todos atrás de **interface + factory/módulo** (troque a implementação sem tocar no domínio):

- **Arquivos (S3):** `shared/services/fileStore` (interface) → `implementations/aws-s3`. O domínio `module/shared/domain/file` + `AddFileService` orquestra upload. Use isso, não chame o SDK da AWS direto no use case.
- **Fila (SQS):** `shared/infra/queue` (interface) → `implementations/aws-sqs`. Consumidores usam o decorator `@SqsConsumerHandler({ queue })`. O `SqsModule` está **comentado** em `app.module.ts` (habilite só quando houver chaves SQS no ambiente).
- **Pagamento (Stripe):** `shared/infra/paymentGateway` (interface + factory) → `implementations/stripe`. Webhook entra por `module/webhook/.../processPayment` protegido por `StripeWebhookGuard` (`x-api-secret`).
- **Alertas (Discord) & logs:** `shared/core/infra/messageLogger` (Discord). Logging estruturado via **Pino** (`nestjs-pino`); **New Relic** instrumenta produção (`require('newrelic')` no topo do `main.ts`).

---

## 11. Testes

Há suíte de verdade — escreva/atualize testes ao mexer em regra de negócio.

- **Unit (`*.spec.ts`):** testa o **service** isolado com `Test.createTestingModule`, injetando **fakes** dos repositórios (`FakeXRepository`) e entidades fake (`fakeX()`), usando `@faker-js/faker`. Asserções de erro: `await expect(service.execute(payload)).rejects.toThrow(XErrors.Foo)`. Veja `createEvent.service.spec.ts` como modelo.
- **E2E (`*.e2e-spec.ts`):** `jest.config-e2e.ts` + supertest, contra o app montado. Banco de teste configurado em `prisma/prisma-test-setup.ts`.
- Rode `pnpm test` (e `pnpm test:e2e` quando tocar controller/fluxo HTTP). `pnpm test:cov` para cobertura.
- Ao criar um use case, crie também o `.spec.ts` (cenário de sucesso + cenários de erro de cada `throw`).

---

## 12. Convenções de código

Prettier (`.prettierrc`) + ESLint 8 (`.eslintrc.js`, legacy `extends: ['@typescript-eslint/recommended', 'prettier/recommended']`):

- **Indentação: 2 espaços** · aspas **simples** · **ponto e vírgula** sim · `trailingComma: 'all'` · `printWidth: 112`.
- **`import/order` é erro:** grupos `external → builtin → internal → sibling → parent → index`, `newlines-between: always`, ordem alfabética. O `eslint --fix` (e o hook de PostToolUse) reordena automaticamente — não brigue com a ordem manualmente.
- `no-console` é **erro** exceto `warn`/`error`/`info`. `@typescript-eslint/no-explicit-any` está **off** (any tolerado, mas evite).
- **Nomes:** classes `PascalCase`; arquivos seguem o papel (`createEvent.service.ts`, `event.repository.ts`, `event.mapper.ts`); entidades de domínio sem sufixo (`Event`), VOs descritivos (`EventSlug`), DTOs `XxxDTO`, enums `XxxEnum`, models Prisma `XxxModel`, símbolos de DI `IXRepositorySymbol`.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`…), validados por commitlint.
- Antes de finalizar: **`pnpm lint` + `pnpm typechecks` + `pnpm test`** (e `pnpm test:e2e` se tocou HTTP/fluxo). Veja a [Rotina de conclusão](#rotina-de-conclusão-definition-of-done).

---

## 13. TypeScript `strict: false`

O `tsconfig` roda com `strict: false`, `strictNullChecks: false`, `noImplicitAny: false`. Isso significa que **o compilador não te protege de `null`/`undefined`** — trate ausência explicitamente (os helpers `isEmpty`/`filledArray` de `shared/core/utils/undefinedHelpers` e `class-validator`'s `isEmpty` são usados à larga). Não assuma que um valor existe só porque o tipo não é `| undefined`.

---

## 14. Receita: adicionar um use case de ponta a ponta

Seguindo o padrão real (recurso `event` é o gabarito). Detalhado na skill **`new-use-case`**:

1. **DTO** de entrada em `useCases/<recurso>/<ação>/dto/<ação>.dto.ts` (decorators `@Validated*`).
2. **Domínio** (se necessário): nova Entity/ValueObject em `module/<dominio>/domain/`, validada via `Guard` na factory `create()`.
3. **Repository:** método novo na **interface** + na **implementação** (via `this.manager()`); se for repo novo, exporte o `Symbol` e crie o **fake**.
4. **Mapper:** garanta `toDomain/toPersistence/toDTO` cobrindo os campos novos.
5. **Service** `<ação>.service.ts` — `execute(dto)` com a regra; injeta repos por `Symbol`; lança `XErrors`/`GenericErrors`.
6. **Errors** `<ação>.error.ts` (subclasses de `GenericErrors.*`, pt-BR).
7. **Controller** `<ação>.controller.ts` — guard certo, `@ValidatedBody`, `transactionManager.run`, `Mapper.toDTO`.
8. **Module** `<ação>.module.ts` + registre no `<recurso>.module.ts`.
9. **Teste** `<ação>.service.spec.ts` (sucesso + erros).
10. `pnpm lint && pnpm typechecks && pnpm test`.

---

## Rotina de conclusão (Definition of Done)

**Ao terminar qualquer mudança de código, antes de considerar "pronto" e antes de commit/PR, acione o agente `code-reviewer`.** Ele:

1. Revisa o diff segundo as convenções deste `CLAUDE.md` (camadas, `throw` de `GenericErrors`, repos por `Symbol`, mappers, validação `class-validator`, pt-BR nas mensagens), reportando por severidade — sem aplicar fixes.
2. Roda `pnpm lint`, `pnpm typechecks` e `pnpm test` (e sinaliza se algum quebra). Para mudanças em controller/fluxo HTTP, confere se há cobertura e2e.

Fluxo recomendado: implementar → `pnpm lint` + `pnpm typechecks` + `pnpm test` → agente **`code-reviewer`** → corrigir bloqueantes → commit (Conventional Commits). Migrations de banco **nunca** são aplicadas automaticamente — confirme com o usuário antes de `migration:run`.

---

## 15. Armadilhas comuns

- ❌ Tratar o **README.md** como verdade — é o README genérico do boilerplate (caminhos `infra/messaging/` etc. não existem). A verdade é este CLAUDE.md.
- ❌ Usar **`Result`/`Either`** — aqui o padrão é **`throw GenericErrors.*`** (não há `Result`).
- ❌ Usar **Zod/Yup** — validação é **`class-validator`** via decorators `@Validated*`.
- ❌ Rodar `pnpm typecheck` — o script é **`pnpm typechecks`** (plural).
- ❌ Injetar repositório pela classe concreta — injete pela **interface + `Symbol`** (`@Inject(IXRepositorySymbol)`).
- ❌ Acessar Prisma sem `this.manager()` — você perde transação (ALS) e o filtro de soft delete.
- ❌ Adicionar model em `prisma/schema.prisma` — models vão em `prisma/schema/*.prisma`.
- ❌ Montar `{ data: ... }` ou resposta de erro à mão — o `TransformResponseInterceptor` e o `HttpExceptionFilter` cuidam disso.
- ❌ Aplicar `migration:run` sem aval do usuário (mexe no banco).
- ❌ Esquecer de atualizar o **Mapper** e o **`.spec.ts`** ao mudar schema/regra.
- ❌ Confiar no compilador para `null`/`undefined` — `strict` está **off** ([§13](#13-typescript-strict-false)).

---

## Skills & Agents: o que se aplica

Tudo em `.claude/` foi escrito **para este repo** (API NestJS/DDD). Não há aqui skills de front-end (sem `agent-browser`, SEO, design system, dark mode — isso é do `event-client`).

- **Agente `code-reviewer`** — revisor afinado às convenções DDD deste repo (read-only). Acione na Definition of Done.
- **Skill `new-use-case`** — scaffolda um use case de ponta a ponta (DTO → domínio → repo → mapper → service → controller → module → teste), seguindo o recurso `event`.
- **Skill `prisma-migration`** — workflow de schema modular + migration + soft delete + sincronizar mapper/DTO.

> Se for criar QA visual/de contrato, considere testar via Swagger (`/docs`) ou e2e — **não** há front aqui.
