---
name: new-use-case
description: Scaffolda um use case de ponta a ponta na API (apps/api) (Qinstante) — NestJS 10 + Fastify + Prisma, Clean/DDD. Do DTO ao domínio, repository (interface+Symbol+impl+fake), mapper, service, error, controller, module e teste. Use quando o usuário pedir "criar o endpoint/caso de uso X", "adicionar X de ponta a ponta", "novo CRUD de X na API", "rota para Y". Segue o recurso de referência `event`.
---

# Use case de ponta a ponta (API (apps/api))

> 📁 **Monorepo:** todos os caminhos abaixo (`src/`, `prisma/`, …) são relativos a `apps/api/`. Rode os comandos `pnpm` dentro de `apps/api` ou com `pnpm --filter @qinstante/api <script>` na raiz.

Orquestra uma fatia vertical seguindo o recurso de referência **`event`** (`src/module/event/`). Antes de começar, leia o `apps/api/CLAUDE.md` — ele tem a arquitetura em camadas e as armadilhas.

> ⚠️ Convenções que diferem de outros stacks: erros são sinalizados com **`throw` de `GenericErrors.*`** (NÃO `Result`/`Either`); validação é **`class-validator`** via decorators `@Validated*` (NÃO Zod/Yup); repositórios são injetados por **interface + `Symbol`**; respostas são embrulhadas pelo `TransformResponseInterceptor` (retorne o DTO cru).

## 0. Alinhe o use case com o usuário

- Domínio/módulo onde mora (`event`, `user`, `billing`, …) — ou se é um **módulo novo**.
- Recurso e ação (ex.: recurso `memory`, ação `archiveMemory`). Verbo HTTP + rota.
- Audiência → guard: organizador (`JwtAuthGuard`), admin (`+UserRoleGuard`), convidado (`JwtEventAuthGuard` [+`EventEndAtGuard`]), webhook (`StripeWebhookGuard`).
- Campos de entrada (viram o DTO) e o que retorna (qual DTO/Mapper).
- Precisa de **método novo** no repositório? Mexe no **schema Prisma**? (se sim, veja a skill `prisma-migration` e atualize o Mapper).

> Abra o recurso `event` e use como template em cada camada. Replique a estrutura, troque nomes/campos.

## Estrutura-alvo (uma pasta por ação)

```
src/module/<dominio>/useCases/<recurso>/<ação>/
├── <ação>.controller.ts
├── <ação>.service.ts
├── <ação>.error.ts          # se houver erro específico
├── <ação>.module.ts
├── dto/<ação>.dto.ts        # DTO de entrada (e/ou .response.dto.ts)
├── <ação>.service.spec.ts   # teste unitário
└── <ação>.controller.e2e-spec.ts   # e2e (quando tocar HTTP de forma relevante)
```

## 1. DTO de entrada (`dto/<ação>.dto.ts`)

Classe com decorators `@Validated*` de `@/shared/decorators` (já trazem mensagem pt-BR + transform):

```ts
export class ArchiveMemoryDTO {
  @ValidatedUUID('id da memória')
  memoryId: string;

  @IsOptional()
  @ValidatedString('motivo')
  reason?: string;

  @ApiHideProperty() // preenchido pelo controller, não pelo cliente
  eventId?: string;
}
```

## 2. Domínio (só se precisar de entidade/VO novos)

Em `module/<dominio>/domain/`. Factory `static create()` valida invariantes com **`Guard`** e lança `GenericErrors.InvalidParam`:

```ts
const guarded = Guard.againstNullOrUndefinedBulk([{ argument: props.x, argumentName: 'x' }]);
if (!guarded.succeeded) throw new GenericErrors.InvalidParam(guarded.message);
```

ValueObject: construtor **privado** + `static create()`; estado em `props`, acesso por getters.

## 3. Repository (`repositories/`)

Se precisar de query/escrita nova:

- Declare o método na **interface** `<recurso>.repository.interface.ts` (e mantenha o `export const IXRepositorySymbol = Symbol('IXRepository')`).
- Implemente em `implementations/<recurso>.repository.ts` usando **`this.manager()`** (preserva transação ALS + filtro de soft delete). Não use `this.prisma.model` cru em finds.
- Se for um **repo novo**: `extends BaseRepository<'xModel', X, XModel> implements IXRepository`, defina `mapper = XMapper;` e `usesSoftDelete = true;` (se aplicável), e **crie o fake** em `repositories/tests/repositories/fakeX.repository.ts` + entidade fake em `repositories/tests/entities/fakeX.ts`.

## 4. Mapper (`mappers/<recurso>.mapper.ts`)

Garanta que `toDomain` / `toPersistence` / `toDTO` cobrem os campos novos. IDs/VOs: `.toValue()`/`.value` na persistência, reconstruídos no `toDomain`.

## 5. Service (`<ação>.service.ts`)

```ts
@Injectable()
export class ArchiveMemoryService {
  constructor(@Inject(IMemoryRepositorySymbol) private readonly memoryRepo: IMemoryRepository) {}

  async execute(dto: ArchiveMemoryDTO) {
    const memory = await this.memoryRepo.findById(dto.memoryId);
    if (!memory) throw new ArchiveMemoryErrors.MemoryNotFound();
    // ...regra de negócio...
    return this.memoryRepo.update(memory);
  }
}
```

Toda a regra vive aqui. Repos por `Symbol`. Falhas via `throw`.

## 6. Errors (`<ação>.error.ts`)

```ts
export namespace ArchiveMemoryErrors {
  export class MemoryNotFound extends GenericErrors.NotFound {
    constructor() {
      super('Memória não encontrada');
    }
  }
}
export default ArchiveMemoryErrors;
```

Escolha o genérico certo (`NotFound`/`InvalidParam`/`NotAuthorized`/`Conflict`/`NotCreated`/`BadGateway`) — o `HttpExceptionFilter` mapeia pro status HTTP. Mensagens em pt-BR.

## 7. Controller (`<ação>.controller.ts`)

```ts
@Controller('/memory')
@ApiTags('memory')
@UseGuards(JwtEventAuthGuard, EventEndAtGuard)
export class ArchiveMemoryController {
  constructor(
    private readonly useCase: ArchiveMemoryService,
    @Inject(ITransactionManagerSymbol) private readonly transactionManager: ITransactionManager,
  ) {}

  @Patch(':memoryId/archive')
  async handle(@GetEvent() event: Event, @ValidatedBody() body: ArchiveMemoryDTO): Promise<MemoryDTO> {
    const result = await this.transactionManager.run(() =>
      this.useCase.execute({ ...body, eventId: event.id.toValue() }),
    );
    return MemoryMapper.toDTO(result);
  }
}
```

Guard pela audiência, ator via `@GetUser()`/`@GetEvent()`, `@ValidatedBody()`, escrita multi-repo em `transactionManager.run`, retorno via `Mapper.toDTO` (sem embrulhar em `{ data }`).

## 8. Module (`<ação>.module.ts`) + registro

```ts
@Module({
  imports: [
    /* RepositoryFactory(s), módulos de serviços de domínio usados */
  ],
  controllers: [ArchiveMemoryController],
  providers: [
    ArchiveMemoryService,
    { provide: IMemoryRepositorySymbol, useClass: MemoryRepository },
    { provide: ITransactionManagerSymbol, useClass: TransactionManagerService },
  ],
})
export class ArchiveMemoryModule {}
```

Depois **importe** `ArchiveMemoryModule` no `<recurso>.module.ts` (ex.: `memory.module.ts`). A cadeia já sobe: `<recurso>.module` → `<dominio>Application.module` → `app.module`.

## 9. Teste (`<ação>.service.spec.ts`)

Espelhe `createEvent.service.spec.ts`: `Test.createTestingModule` com fakes via `{ provide: ISymbol, useValue: fakeRepo }`, `@faker-js/faker` p/ payloads, e cubra **sucesso + cada `throw`**:

```ts
await expect(service.execute(payload)).rejects.toThrow(ArchiveMemoryErrors.MemoryNotFound);
```

## 10. Fechamento

- `pnpm --filter @qinstante/api lint` → `pnpm --filter @qinstante/api typecheck` → `pnpm --filter @qinstante/api test` (e `test:e2e`, com `pnpm db:up`, se tocou HTTP de forma relevante).
- Se mexeu no schema Prisma: `prisma format`, `pnpm migration:create` (revise o SQL), e **confirme com o usuário** antes de `pnpm migration:run`.
- No pipeline, a revisão é do `/review`; fora dele, acione o agente **`code-reviewer`** sobre o diff.
- Mudou contrato (rota, payload, resposta, mensagem de erro de que a web depende)? Atualize `apps/web/src/lib/services/*` e `apps/web/src/shared/types/dtos/*` no mesmo PR — skill `new-crud`.

## Checklist final

- [ ] DTO valida com `@Validated*` (class-validator), campos do servidor com `@ApiHideProperty`.
- [ ] Service tem a regra; repos por **interface+`Symbol`**; falhas via **`throw` GenericErrors/XErrors**.
- [ ] Repository usa `this.manager()`; repo novo tem fake; Mapper cobre campos novos.
- [ ] Controller: guard certo, `@GetUser/@GetEvent`, `@ValidatedBody`, `transactionManager.run`, `Mapper.toDTO`.
- [ ] Module registrado na cadeia (`<recurso>.module` → application → app).
- [ ] `.spec.ts` cobrindo sucesso + erros. `pnpm --filter @qinstante/api lint`, `typecheck` e `test` passam.

## Mapa do recurso de referência (`event`)

```
src/module/event/useCases/event/createEvent/
  createEvent.controller.ts   # guard + transactionManager + Mapper.toDTO
  createEvent.service.ts       # regra + repos por Symbol + throw
  createEvent.error.ts         # namespace CreateEventErrors extends GenericErrors.*
  createEvent.module.ts        # wiring (controllers/providers)
  dto/createEvent.dto.ts       # @Validated* (class-validator)
  createEvent.service.spec.ts  # Jest + fakes
src/module/event/domain/event/event.ts        # Entity + Guard na factory create()
src/module/event/domain/event/eventSlug.ts    # ValueObject
src/module/event/mappers/event.mapper.ts       # toDomain/toPersistence/toDTO
src/module/event/repositories/event.repository.interface.ts  # interface + Symbol
src/module/event/repositories/implementations/event.repository.ts  # impl + this.manager()
```
