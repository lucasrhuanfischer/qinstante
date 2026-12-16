# Plano — Curtidas nas fotos da galeria do convidado

- **Spec:** [`specs/guest-photo-likes.md`](../../../../specs/guest-photo-likes.md) (`approved`). Problema, corte de MVP,
  regras de negócio e "Fora do corte" vêm dela e não são rediscutidos aqui.
- **Branch:** `claude/cool-cannon-glq55u` (a do workspace). Quem cria ou renomeia branch é o `revisor-codigo`
  no `/review`.
- **Depende de:** [`guest-identity`](../../guest-identity/analyze/plan.md) e
  [`guest-challenges-ranking`](../../guest-challenges-ranking/analyze/plan.md), já na `main`
  (`event_guest`, `memory.guest_id`, `guestId` no `event-token`, `@GetEventSession()`, `GuestIdentityForm`,
  `GalleryFilters`, flag `challengesEnabled`).
- **Modo:** `/analyze` autônomo dentro do `/cycle`, 2026-12-15. Decisões pela ordem `cycle-policy` → spec →
  padrão do repo → menor raio de impacto. Cada uma está em "Decisões", com a alternativa descartada.

## Resumo

A foto ganha um contador `memory.like_count` e uma tabela nova `memory_like`, com uma linha por par
(foto, convidado) e unicidade nesse par. Curtir insere a linha e só soma 1 ao contador se a inserção
aconteceu; descurtir apaga a linha e só subtrai se havia linha. As duas escritas vão na mesma transação.
O contador é escalar, então a ordenação "mais curtidas" usa o `orderBy` que a listagem já aceita, com
desempate pela mais recente e pelo id.

O evento ganha `likes_enabled`: `false` no banco para os eventos que já existem e `true` gravado pela API em
evento novo, igual a `challenges_enabled`. A migration é aditiva.

O `MemoryDTO` passa a trazer `likeCount`, `likedByMe` e `isMine`. Os dois últimos dependem de quem pergunta:
só o convidado identificado recebe `true`; o organizador e o convidado anônimo recebem sempre `false`. O id do
convidado que enviou a foto continua fora do DTO.

Rotas novas: `PUT` e `DELETE /v1/memory/:id/like` para o convidado, e
`POST /v1/event/:eventId/memory/most-liked/download` para o organizador, que reaproveita o zip do
`downloadMemories` com o teto de 25 que já existe. A identificação (`identify` e `lookup`) deixa de usar o
`EventEndAtGuard` e passa a valer até o `availableUntil`. Os desafios continuam encerrando pela janela
própria (`challengeWindow`) e pelo guard das rotas deles.

Na Web, frente do convidado: pílula com coração e número no tile, botão de coração com toque duplo na foto
aberta, chip "Mais curtidas" que congela a ordem, e o mesmo modal de identificação com título "Entre para
curtir", que aplica a curtida pendente ao terminar. No painel: pílula no tile, alternância "Mais recentes /
Mais curtidas", contagem só de leitura na foto aberta, botão "Baixar mais curtidas" e o switch "Curtidas" no
`EventForm`.

**Pré-requisitos manuais de infra: nenhum.** Não há variável de ambiente nova, serviço novo nem custo de S3. A
migration roda sozinha no deploy (ver §2.5).

---

## 1. Contexto

### 1.1 Objetivo e corte

Dar à galeria um sinal social independente do jogo: o convidado aponta as fotos de que gostou, a galeria
mostra as mais curtidas primeiro e o organizador baixa esse recorte de uma vez.

| Item do corte (spec) | Onde entra |
|---|---|
| Convidado identificado curte e descurte, menos as próprias, pelo coração ou toque duplo | `likeMemory`/`unlikeMemory` (§4.4, §4.5), `MemoryLikeBar` e toque duplo no `MemoryModal` (§5.6) |
| Não identificado vê o mesmo modal com título próprio e a curtida é aplicada ao terminar | `GuestIdentityForm` com `title` e `onIdentified` (§5.7) |
| Todo convidado vê a contagem no tile e na foto aberta | `likeCount` no `MemoryDTO` (§3.2), `LikeCountPill` (§5.5) |
| Chip "Mais curtidas" (curtidas, depois mais recente) | `orderBy=likeCount` com desempate (§4.3), `GalleryFilters` e opção `live` da query (§5.4) |
| Organizador vê a contagem, alterna a ordem e baixa as mais curtidas | §5.8, `downloadMostLikedMemories` (§4.6) |
| Switch "Curtidas" na edição; ligado em evento novo, desligado nos antigos | `event.likes_enabled`, `createEvent`/`updateEvent` (§4.2), `EventForm` (§5.9) |

### 1.2 Fora do escopo

Da spec, mantido: curtida especial dos noivos, "em alta" no telão (`apresentar`), curtida valendo ponto no
ranking, organizador ver quem curtiu, aviso ao dono da foto e comentários.

Também fica fora, por decisão deste plano:

- Remover o modal sem uso `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/MemoryModal/` e o
  `memoryService.findByIdForGuest`, que só ele chamaria (D11).
- Índice novo em `memory` para a ordenação (D9).
- Contagem de curtidas no `EventDTO` ou num endpoint de estatística (D15).

### 1.3 Público e frentes

| Público | Frente | O que muda |
|---|---|---|
| Convidado anônimo | `(event)` | Vê a pílula e a contagem. O coração abre o modal de identificação. Vê o chip "Mais curtidas". |
| Convidado identificado | `(event)` | Curte e descurte fotos visíveis de outros e anônimas. Na própria foto, vê a contagem com o coração desabilitado. |
| Convidado depois do `endAt` | `(event)` | Continua curtindo e pode se identificar até o `availableUntil`. Desafios seguem encerrados. |
| Organizador | `(painel)` | Contagem no tile e na foto aberta, alternância de ordem, botão de download, switch na edição. Não curte. |
| Admin | `(painel)` | O mesmo que o organizador, em qualquer evento. O switch também aparece no cadastro antigo (`cadastrar`). |
| Visitante | `(home)` | N/A. |
| Webhook | — | N/A. |

**Estado do evento.** Antes do início e durante: curtir funciona. Depois do `endAt`: curtir e se identificar
funcionam; desafios, envio de foto e "Pular" continuam bloqueados (`EventEndAtGuard` em `createMemory`,
`skipChallenge`; `challengeWindow` em `findCurrentChallenge`). Depois do `availableUntil`: o `event-token`
expira (`identifyEventGuest.service.ts:57`) e nada funciona, como hoje.

**Plano pago.** Não muda: o convidado só entra em evento publicado. A flag não depende de plano.

### 1.4 Receita, dependências e custo

Sem efeito direto em receita (a spec não promete). Sem dependência nova de npm, sem serviço pago. Custo novo
fica no Postgres: duas escritas pequenas por toque no coração (linha em `memory_like` + incremento em
`memory`) e uma consulta curta a mais por página da galeria para o convidado identificado (§4.3).

### 1.5 Fontes

- A spec e a nota [`specs/research/guest-gamification.md`](../../../../specs/research/guest-gamification.md).
- Código lido (citado nas seções). Sem ClickUp, Notion, Figma ou print.
- Referência visual: Instagram, como a spec pede (pílula com coração, toque duplo com coração animado, texto
  "N curtidas").

---

## 2. Dados (Prisma + Postgres)

Hoje: `memory` tem `guest_id`, `hidden` e índices só em `event_id` e `created_at`
(`apps/api/prisma/schema/memory.prisma:5,11,23-24`). `event` tem `challenges_enabled` com default `false`
(`event.prisma:15`).

### 2.1 Coluna nova em `EventModel` (`event.prisma`)

| Coluna | Tipo | Default | Nulo | Por quê |
|---|---|---|---|---|
| `likes_enabled` (`likesEnabled`) | `Boolean` | `false` | não | Eventos antigos ficam desligados; a API grava `true` em evento novo (D16). |

### 2.2 Coluna nova em `MemoryModel` (`memory.prisma`)

| Coluna | Tipo | Default | Nulo | Por quê |
|---|---|---|---|---|
| `like_count` (`likeCount`) | `Int` | `0` | não | Contador desnormalizado, ordenável por `orderBy` escalar (D1). |

O contador conta todas as curtidas guardadas, inclusive de foto oculta. Quem esconde foto oculta e apagada é
o filtro da consulta (`hidden: false`, `deletedAt: null`), então mostrar a foto de novo devolve a contagem sem
código extra, como a spec pede.

### 2.3 Model novo `MemoryLikeModel` (`memory_like`, em `memory.prisma`)

```prisma
model MemoryLikeModel {
  id       String @id @default(uuid()) @db.Uuid
  memoryId String @map("memory_id") @db.Uuid
  guestId  String @map("guest_id") @db.Uuid

  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamptz()
  updatedAt DateTime  @updatedAt @map("updated_at") @db.Timestamptz()
  deletedAt DateTime? @map("deleted_at") @db.Timestamptz()

  memory MemoryModel     @relation(fields: [memoryId], references: [id], onDelete: Cascade)
  guest  EventGuestModel @relation(fields: [guestId], references: [id], onDelete: Cascade)

  @@unique([memoryId, guestId])
  @@map("memory_like")
}
```

E as relações inversas: `likes MemoryLikeModel[]` em `MemoryModel` e em `EventGuestModel`.

`deleted_at` existe só porque o `manager()` do `BaseRepository` acrescenta `deletedAt: null` em toda leitura,
de qualquer model (`base.repository.ts:17-34`). Sem a coluna, `findMany` e `count` quebram. Descurtir apaga a
linha de verdade (D4), então `deleted_at` fica sempre nulo.

O índice único `(memory_id, guest_id)` atende as duas leituras: a unicidade da curtida e a busca "quais destas
fotos o convidado curtiu" (`memory_id IN (...) AND guest_id = ?`). Não crio índice só de `guest_id`.

### 2.4 Consultas

| Consulta | Onde | Forma |
|---|---|---|
| Página da galeria por curtidas | `listWithFiles` | `where eventId [hidden false]`, `orderBy [{likeCount: 'desc'}, {createdAt: 'desc'}, {id: 'desc'}]`, `skip/take` |
| Fotos curtidas pelo convidado, dentre as da página | `memoryLikeRepo.findLikedMemoryIds` | `memory_like where guestId and memoryId in (ids)`, `select memoryId` |
| Curtir | `memoryLikeRepo.add` + `memoryRepo.incrementLikeCount` | `createMany({ skipDuplicates: true })` → `count`; se 1, `update { likeCount: { increment: 1 } }` |
| Descurtir | `memoryLikeRepo.remove` + `memoryRepo.incrementLikeCount` | `deleteMany where memoryId, guestId` → `count`; se 1, `increment: -1` |
| Download das mais curtidas | `memoryRepo.listMostLiked` | `where eventId, hidden false, likeCount > 0`, mesma ordem, `take 25`, `include file` |

Paginação por offset do `BaseRepository` (`getPaginationParams`/`buildPaginationMeta`), sem mudança.

### 2.5 Migration e deploy automático

Nome esperado: `<timestamp>_memory_likes`. SQL que o `prisma migrate dev --create-only` deve gerar (revisar no
PR):

```sql
-- AlterTable
ALTER TABLE "event" ADD COLUMN "likes_enabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "memory" ADD COLUMN "like_count" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "memory_like" (
    "id" UUID NOT NULL,
    "memory_id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "memory_like_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "memory_like_memory_id_guest_id_key" ON "memory_like"("memory_id", "guest_id");

-- AddForeignKey
ALTER TABLE "memory_like" ADD CONSTRAINT "memory_like_memory_id_fkey" FOREIGN KEY ("memory_id") REFERENCES "memory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory_like" ADD CONSTRAINT "memory_like_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "event_guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

- **Aditiva.** Duas colunas `NOT NULL` com default constante e uma tabela nova. Desde o Postgres 11, `ADD
  COLUMN ... DEFAULT <constante>` só altera o catálogo, sem reescrever `memory`.
- **Chaves estrangeiras.** As duas FKs ficam na tabela nova, que nasce vazia. A validação percorre só
  `memory_like`. O lock em `memory` e `event_guest` dura o tempo da DDL. Não é o caso do item 9 do
  `docs/PRE-PRODUCTION.md`, que tratava de FK adicionada à própria `memory`.
- **Versão anterior da API durante o deploy.** Ela não conhece as colunas novas: cria memória sem
  `like_count` (o banco põe 0), cria evento sem `likes_enabled` (o banco põe `false`, o que só acontece na
  janela do deploy), e não lê `memory_like`. Nada quebra.
- **Reversível.** Não há down automático no Prisma. Se precisar voltar: `DROP TABLE "memory_like";` e `ALTER
  TABLE ... DROP COLUMN` das duas colunas, numa migration nova. Os dados de curtida se perderiam, mas nenhum
  dado anterior é tocado.
- Mesma recomendação de sempre: merge fora do horário de festas.

---

## 3. Contrato API ↔ Web

### 3.1 Rotas

| Método e rota | Guard | Quem | Novo? |
|---|---|---|---|
| `PUT /v1/memory/:id/like` | `JwtEventAuthGuard` | convidado identificado | novo |
| `DELETE /v1/memory/:id/like` | `JwtEventAuthGuard` | convidado identificado | novo |
| `POST /v1/event/:eventId/memory/most-liked/download` | `JwtAuthGuard` | organizador dono, admin | novo |
| `GET /v1/memory` | `JwtUserOrEventAuthGuard` | todos | aceita `orderBy=likeCount`; DTO com campos novos |
| `POST /v1/event-guest/identify` | `JwtEventAuthGuard` (sai o `EventEndAtGuard`) | convidado | muda |
| `POST /v1/event-guest/lookup` | `JwtEventAuthGuard` (sai o `EventEndAtGuard`) | convidado | muda |
| `POST /v1/event`, `PUT /v1/event/:id` | `JwtAuthGuard` | organizador | aceitam `likesEnabled` |

Nenhuma das rotas novas usa `EventEndAtGuard`: curtir vale até o fim do acesso, e o `event-token` do convidado
identificado já expira no `availableUntil`.

### 3.2 DTOs de saída

`MemoryDTO` (`apps/api/src/module/event/dto/memory.dto.ts`) ganha:

```ts
@ApiProperty()
likeCount: number;

@ApiProperty({ description: 'Se o convidado da sessão curtiu a foto. Sempre false para o organizador.' })
likedByMe: boolean;

@ApiProperty({ description: 'Se a foto foi enviada pelo convidado da sessão. Sempre false para o organizador.' })
isMine: boolean;
```

`EventDTO` ganha `likesEnabled: boolean`. A frente do convidado recebe o `EventDTO` completo
(`findEventByIdForGuest.controller.ts:23`), então vê a flag sem rota nova.

DTO novo `MemoryLikeDTO` (resposta de curtir e descurtir), em `module/event/dto/memoryLike.dto.ts`:

```ts
export class MemoryLikeDTO {
  @ApiUUIDProperty() id: string;
  @ApiProperty() likeCount: number;
  @ApiProperty() likedByMe: boolean;
}
```

### 3.3 Exemplos

Curtir (`PUT /v1/memory/7b1e.../like`, header `event-token`):

```json
{ "data": { "id": "7b1e...", "likeCount": 13, "likedByMe": true } }
```

Descurtir devolve o mesmo formato com `likedByMe: false`, status 200 (não 204), para a Web reconciliar o número.

Listagem do convidado identificado (`GET /v1/memory?eventId=...&orderBy=likeCount&order=desc&hidden=false&page=1&limit=12`):

```json
{
  "data": [
    {
      "id": "7b1e...",
      "eventId": "c0a8...",
      "fileId": "f9d2...",
      "challengeId": null,
      "message": "Os noivos!",
      "hidden": false,
      "likeCount": 13,
      "likedByMe": true,
      "isMine": false,
      "createdAt": "2026-12-14T23:10:00.000Z",
      "updatedAt": "2026-12-14T23:41:00.000Z",
      "file": { "id": "f9d2...", "url": "https://..." }
    }
  ],
  "meta": { "total": 214, "page": 1, "limit": 12, "pages": 18, "hasNextPage": true }
}
```

O download devolve `application/zip` com `Content-Disposition: attachment; filename="mais-curtidas.zip"`. Os
arquivos dentro do zip se chamam `01_<nome>`, `02_<nome>`…

### 3.4 Erros

| Use case | Classe | Base | Status | Mensagem |
|---|---|---|---|---|
| `likeMemory`, `unlikeMemory` | `LikesDisabled` | `InvalidParam` | 400 | `As curtidas estão desativadas neste evento` |
| `likeMemory`, `unlikeMemory` | `GuestNotIdentified` | `InvalidParam` | 400 | `Identifique-se para curtir as fotos` |
| `likeMemory`, `unlikeMemory` | `MemoryNotFound` | `NotFound` | 404 | `Foto não encontrada` |
| `likeMemory` | `OwnMemory` | `InvalidParam` | 400 | `Você não pode curtir a sua própria foto` |
| `downloadMostLikedMemories` | `EventNotFound` | `NotFound` | 404 | `Evento não encontrado` |
| `downloadMostLikedMemories` | `LikesDisabled` | `InvalidParam` | 400 | `As curtidas estão desativadas neste evento` |
| `downloadMostLikedMemories` | `NoLikedMemories` | `InvalidParam` | 400 | `Ainda não há fotos curtidas` |
| `downloadMostLikedMemories` | `NoFilesToDownload` (já existe) | `InvalidParam` | 400 | `Nenhum arquivo encontrado para download` |

Status 400 segue o precedente de `skipChallenge.error.ts` (`NotActive`, `GuestNotIdentified`). Não existe
classe `Forbidden` em `GenericErrors`, e `NotCreated` (403) tem outro sentido (D6).

A Web não precisa de identificador estável: ela abre o modal antes de chamar a API quando não há `guestId` e
desabilita o coração na foto própria. Se algum desses erros voltar mesmo assim (token de outra aba, flag
desligada no meio da festa), ela desfaz a curtida otimista e mostra a `message` com `errorAlert`.

### 3.5 Quem quebra

- Web: `MemoryDTO` (`shared/types/dtos/memory/memory.ts`), `EventDTO` (`shared/types/dtos/event/event.ts`),
  `CreateEventRequest` (`lib/services/event/types.ts`), schemas Yup de evento. Os campos novos são aditivos;
  nenhuma tela atual quebra se não os usar.
- Objetos `MemoryDTO` montados à mão: `MemoryPreview/index.tsx:78` monta um `Partial<MemoryDTO>` para o
  `Polaroid`, então não quebra.
- Testes da API que esperam 403 na identificação depois do fim: `identifyEventGuest.controller.e2e-spec.ts:157`
  e `lookupEventGuest.controller.e2e-spec.ts:66`. Mudam para o status de sucesso, porque a regra mudou (não é
  teste afrouxado).
- Telão (`apresentar/page.tsx:18`): nada muda (D10).

---

## 4. API

### 4.1 Domínio

- `Event` (`domain/event/event.ts`): prop `likesEnabled?: boolean` e getter `likesEnabled` que devolve
  `this.props.likesEnabled === true`, igual a `challengesEnabled` (`event.ts:119-120`).
- `Memory` (`domain/memory/memory.ts`): prop `likeCount?: number`, getter `likeCount` (default 0 no `create`) e
  método `isOwnedByGuest(guestId?: string): boolean` (`!!guestId && this.guestId?.toValue() === guestId`). Sem
  setter: o contador só muda pelas operações atômicas do repositório.
- `MemoryLike` novo (`domain/memoryLike/memoryLike.ts`): `memoryId`, `guestId` (`UniqueEntityID`), `static
  create` com `Guard.againstNullOrUndefinedBulk` nos dois ids e `GenericErrors.InvalidParam`. Mesmo formato de
  `GuestChallengeQueueItem`.

### 4.2 `createEvent` e `updateEvent`

- `CreateEventDTO` (`useCases/event/createEvent/dto/createEvent.dto.ts`): `@IsOptional()
  @ValidatedBoolean('curtidas') likesEnabled?: boolean;`. O `UpdateEventDTO` herda pelo `PartialType`.
- `createEvent.service.ts:51`: `likesEnabled: dto.likesEnabled ?? true` no `Event.create`.
- `updateEvent.service.ts:119`: `likesEnabled: coalesce(dto.likesEnabled, currentEvent.likesEnabled)`.
- `EventMapper` (`mappers/event.mapper.ts:46,77,100`): `likesEnabled` em `toDomain`, `toPersistence` e
  `toDTO`.

### 4.3 Repositórios, mappers e `listMemories`

**`MemoryMapper`** (`mappers/memory.mapper.ts`):

- `toDomain`: lê `memory.likeCount`.
- `toPersistence`: **não** inclui `likeCount`. Tipo de retorno passa a `Omit<MemoryModel, 'likeCount'>`. O
  `BaseRepository.update` grava tudo o que o mapper devolve (`base.repository.ts:145-151`); se o contador
  estivesse ali, ocultar uma foto (`updateMemory`, `updateBulkMemory`) regravaria o valor lido antes e apagaria
  curtidas feitas no meio. Um comentário curto no mapper explica isso (é o caso de "restrição não evidente" da
  regra de comentários).
- `toDTO`: `likeCount: memory.likeCount ?? 0`, `likedByMe: false`, `isMine: false`. Toda rota que já devolve
  `MemoryDTO` (criar, buscar, atualizar) continua igual, com os campos de leitor em `false`.
- Novo `toViewerDTO(memory: Memory, viewer: { guestId?: string; likedMemoryIds: Set<string> }): MemoryDTO`,
  que parte do `toDTO` e preenche `likedByMe` e `isMine`. Não uso `data.map(MemoryMapper.toDTO)` com segundo
  argumento: o `map` passa o índice ali.

**`IMemoryRepository`** (`repositories/memory.repository.interface.ts`) ganha:

```ts
incrementLikeCount(id: GenericId, delta: 1 | -1): Promise<number>;
listMostLiked(eventId: GenericId, limit: number): Promise<Memory[]>;
```

- `incrementLikeCount`: `this.manager().update({ where: { id }, data: { likeCount: { increment: delta } },
  select: { likeCount: true } })` e devolve o número. O `@updatedAt` de `memory` muda junto; nada na Web usa o
  `updatedAt` da foto.
- `listMostLiked`: §2.4.
- `listWithFiles` (`memory.repository.ts:65-69`): quando `orderBy === 'likeCount'`, a ordenação vira a lista
  `[{ likeCount: order }, { createdAt: 'desc' }, { id: 'desc' }]`. O `orderBy` já passa pela checagem de campo
  escalar (`:67`), e `likeCount` vira escalar com o `prisma generate`. Os outros `orderBy` não mudam.
- `FakeMemoryRepository`: `incrementLikeCount = jest.fn()` e `listMostLiked = jest.fn()`.

**`IMemoryLikeRepository`** novo (`repositories/memoryLike.repository.interface.ts`), `Symbol`
`IMemoryLikeRepositorySymbol`, implementação `implementations/memoryLike.repository.ts` (`BaseRepository<'memoryLikeModel', MemoryLike, MemoryLikeModel>`, `usesSoftDelete = false`), mapper
`mappers/memoryLike.mapper.ts` (`toDomain`/`toPersistence`, sem `toDTO`) e fake
`tests/repositories/fakeMemoryLike.repository.ts` + entidade `tests/entities/fakeMemoryLike.ts`
(`fakeMemoryLike` e `insertFakeMemoryLike`):

```ts
export interface IMemoryLikeRepository extends IBaseRepository<MemoryLike> {
  /** Resolves true only when this call created the like. */
  add(like: MemoryLike): Promise<boolean>;
  /** Resolves true only when this call removed an existing like. */
  remove(memoryId: GenericId, guestId: GenericId): Promise<boolean>;
  findLikedMemoryIds(guestId: GenericId, memoryIds: GenericId[]): Promise<string[]>;
}
```

- `add`: `createMany({ data: [persistence], skipDuplicates: true })` e `count === 1`. Mesmo recurso do
  `guestChallengeQueue.repository.ts:39-42`. Não uso `create` com `catch` de `P2002`: dentro de transação, um
  erro de unicidade aborta a transação inteira no Postgres (D3).
- `remove`: `managerIncludingDeleted().deleteMany(...)` e `count === 1`.
- `findLikedMemoryIds`: retorna `[]` sem consultar quando `memoryIds` está vazio.

**`listMemories`** (`useCases/memory/listMemories/`):

- `ListMemoriesService` injeta `IMemoryLikeRepositorySymbol`. No ramo do convidado (`listMemories.service.ts:23-33`),
  depois de listar, se houver `guestId` e a página tiver itens, busca `findLikedMemoryIds(guestId, ids)`.
  Retorna `{ ...page, likedMemoryIds }` (array). No ramo do organizador, `likedMemoryIds: []`.
- `ListMemoriesController` (`:36-39`): `data: result.data.map((memory) => MemoryMapper.toViewerDTO(memory, {
  guestId: session?.guestId, likedMemoryIds: new Set(result.likedMemoryIds) }))`. O organizador não tem sessão de
  convidado, então `isMine` e `likedByMe` saem `false`.
- `listMemories.module.ts`: provider de `IMemoryLikeRepositorySymbol`.

### 4.4 `likeMemory` (`useCases/memory/likeMemory/`)

Arquivos: `likeMemory.controller.ts`, `likeMemory.service.ts`, `likeMemory.error.ts`, `likeMemory.module.ts`,
`dto/likeMemory.dto.ts`, `likeMemory.service.spec.ts`, `likeMemory.controller.e2e-spec.ts`.

```ts
export class LikeMemoryDTO {
  memoryId: string;   // vem de @ValidatedParams('id')
  event: Event;       // vem de @GetEvent()
  guestId?: string;   // vem de @GetEventSession()
}
```

Controller: `@Controller('/memory')`, `@UseGuards(JwtEventAuthGuard)`, `@Put('/:id/like')`, envolve o service em
`transactionManager.run` (como `updateChallenge.controller.ts:34`) e devolve o `MemoryLikeDTO` cru.

`execute`:

1. `!event.likesEnabled` → `LikesDisabled`.
2. `!guestId` → `GuestNotIdentified`.
3. `memory = memoryRepo.findById(memoryId)`; ausente, de outro evento ou `hidden` → `MemoryNotFound`.
4. `memory.isOwnedByGuest(guestId)` → `OwnMemory`. Foto anônima (`guestId` nulo) passa.
5. `added = memoryLikeRepo.add(MemoryLike.create(...))`. Se `added`, `likeCount = memoryRepo.incrementLikeCount(id, 1)`;
   senão `likeCount = memory.likeCount`.
6. Retorna `{ id, likeCount, likedByMe: true }`.

Convidado desclassificado do ranking curte normalmente: não há checagem de `disqualifiedAt`.

**Concorrência.** Duas curtidas do mesmo convidado na mesma foto (toque duplo, rede lenta, duas abas): o índice
único deixa só uma inserção com `count = 1`, e só ela incrementa. Curtidas de convidados diferentes na mesma
foto: cada uma insere sua linha e o `increment` é atômico no Postgres (`SET like_count = like_count + 1`), com
lock só na linha da foto pelo tempo da transação.

### 4.5 `unlikeMemory` (`useCases/memory/unlikeMemory/`)

Mesma estrutura, `@Delete('/:id/like')`. Passos 1 a 3 iguais. Sem o passo 4: descurtir a própria foto não tem
linha para apagar e devolve o número atual. `removed = memoryLikeRepo.remove(memoryId, guestId)`; se `removed`,
`incrementLikeCount(id, -1)`. Retorna `likedByMe: false`.

Descurtir com a flag desligada também é recusado (`LikesDisabled`), para a regra "desligada, a API recusa" ser
uma só.

### 4.6 `downloadMostLikedMemories` (`useCases/memory/downloadMostLikedMemories/`)

Controller: `@Controller('/event')`, `@UseGuards(JwtAuthGuard)`, `@Post('/:eventId/memory/most-liked/download')`,
devolve `StreamableFile` como `downloadMemories.controller.ts:191-194`.

`execute({ eventId, userId, isAdmin })`:

1. `event = eventRepo.findById(eventId)`; ausente, ou `!isAdmin && !event.isOwnedBy(userId)` → `EventNotFound`.
2. `!event.likesEnabled` → `LikesDisabled`.
3. `memories = memoryRepo.listMostLiked(eventId, MAX_MEMORY_IDS_TO_DOWNLOAD)`. Vazio → `NoLikedMemories`.
4. `downloadMemoriesService.handleMultipleMemories(memories, dto, { filename: 'mais-curtidas.zip', entryName:
   (memory, index) => `${String(index + 1).padStart(2, '0')}_${memory.file.name}` })`.

Mudanças no `downloadMemories` (mínimas):

- `export const MAX_MEMORY_IDS_TO_DOWNLOAD = 25` (hoje `const` local, `downloadMemories.service.ts:25`).
- `handleMultipleMemories(memories, payload, options?)`, com `options.filename` (default `'memories.zip'`) e
  `options.entryName` (default o nome atual `${memory.id}_${memory.file.name}`). O `execute` atual não muda.
  O parâmetro `dto` vira `payload: object`, porque só serve ao log de erro.
- O módulo já exporta `DownloadMemoriesService` (`downloadMemories.module.ts:27`). O módulo novo importa o
  `DownloadMemoriesModule` e o `EventRepositoryFactory`. Há precedente de use case usando outro serviço
  injetado (`seedDefaultChallenges` no `createEvent`).

Sempre zip, mesmo com uma foto só: o nome `mais-curtidas.zip` e o prefixo de posição valem em qualquer caso
(o `execute` atual devolve o arquivo cru para uma foto, `:71-73`, e isso não muda para a rota antiga).

Foto sem arquivo no S3 é pulada com log, como hoje (`:143-147`); a numeração segue a posição no ranking, então
pode ficar um buraco (`01_`, `03_`). Aceitável.

### 4.7 Identificação até o `availableUntil`

- `identifyEventGuest.controller.ts:18`: `@UseGuards(JwtEventAuthGuard)`, sem o `EventEndAtGuard`.
- `lookupEventGuest.controller.ts:16`: idem. O formulário consulta o `lookup` enquanto o telefone é digitado
  (`GuestIdentityForm/index.tsx:70`); com 403 depois do fim, quem já tinha cadastro não seria reconhecido (D13).
- Nada reabre desafio: `createMemory` e `skipChallenge` mantêm o `EventEndAtGuard`; `findCurrentChallenge`
  devolve `state: 'finished'` pela `challengeWindow`; `createMemory` só vincula desafio com janela `active`
  (`createMemory.service.ts:63-64`).

### 4.8 Registro

`useCases/memory/memory.module.ts`: importa `LikeMemoryModule`, `UnlikeMemoryModule` e
`DownloadMostLikedMemoriesModule`.

---

## 5. Web (`apps/web`)

### 5.1 Tipos

- `shared/types/dtos/memory/memory.ts`: `likeCount: number; likedByMe: boolean; isMine: boolean;`.
- `shared/types/dtos/event/event.ts`: `likesEnabled: boolean;`.
- `lib/services/memory/types.ts`: `MemoryLikeDTO` (`id`, `likeCount`, `likedByMe`), `ToggleMemoryLikeResponse
  { data: MemoryLikeDTO }`, `DownloadMostLikedMemoriesRequest { eventId: string }`. `ListPaginatedMemoryRequest`
  já aceita `orderBy` como chave do `MemoryDTO`, então `'likeCount'` passa a valer sem mudança.
- `lib/services/event/types.ts`: `likesEnabled?: boolean` em `CreateEventRequest`.
- `lib/services/event/schema.ts`: `likesEnabled: yup.boolean().optional()` em `createEventRequestSchema` e
  `updateEventRequestSchema` (a página de edição usa o primeiro como resolver, `editar/page.tsx:25`).

### 5.2 Service (`lib/services/memory/service.ts`)

```ts
async like(id: string): Promise<ToggleMemoryLikeResponse> {
    const { data } = await this.client.put<ToggleMemoryLikeResponse>(`${this.baseUrl}/${id}/like`);
    return data;
}

async unlike(id: string): Promise<ToggleMemoryLikeResponse> {
    const { data } = await this.client.delete<ToggleMemoryLikeResponse>(`${this.baseUrl}/${id}/like`);
    return data;
}

async downloadMostLiked({ eventId }: DownloadMostLikedMemoriesRequest): Promise<DownloadMemoriesResponse> {
    const { data } = await this.client.post(`/event/${eventId}/memory/most-liked/download`, undefined, {
        responseType: 'blob',
    });
    return { data };
}
```

O `MemoryService` já está registrado nos dois clients; `useApi()` escolhe o `eventClient` na frente do
convidado, e o interceptor dele lê o cookie `eventToken` a cada requisição (`lib/clients/event.ts:57-63`). Depois
da identificação, a próxima chamada já sai com o token novo.

### 5.3 Hooks

- `shared/hooks/useToggleMemoryLike.ts` (exportado no `index.ts`): `useMutation` com `mutationFn: ({ memory })
  => memory.likedByMe ? unlike(memory.id) : like(memory.id)`.
  - `onMutate`: `cancelQueries` e `setQueriesData({ queryKey: [INFINITE_MEMORY_QUERY_KEY, eventId] }, ...)`
    trocando `likedByMe` e somando ou subtraindo 1 em `likeCount` no item de mesmo id, em todas as páginas e em
    todas as variações de filtro. Guarda o snapshot para desfazer.
  - `onError`: restaura o snapshot e `errorAlert(handleClientError(error))`.
  - `onSuccess`: grava o `likeCount`/`likedByMe` da resposta no mesmo item.
  - **Não** invalida a lista: invalidar refaria todas as páginas e mudaria a ordem no chip "Mais curtidas".
  - Expõe `pendingIds` (ids com requisição em voo); o componente ignora novos toques nesse id até terminar.
- `shared/hooks/useHasLikedMemories.ts`: `useQuery` com chave `[HAS_LIKED_MEMORIES_QUERY_KEY, eventId]`, que chama
  `listPaginated({ eventId, orderBy: 'likeCount', order: 'desc', hidden: false, limit: 1 })` e devolve
  `data[0]?.likeCount > 0`. `enabled` só com `likesEnabled`. Usado pelo botão do painel (D15).
- `useMemoryCrud.ts`: `downloadMostLikedMutation`, que salva o blob como `mais-curtidas.zip`, no mesmo molde do
  `downloadMemoryMutation` (`useMemoryCrud.ts:41-66`).

### 5.4 Query da galeria e congelamento (`detalhes/(hooks)/useInfiniteMemoryQuery.ts`)

Prop nova `live?: boolean`, default `true`:

```ts
refetchInterval: live ? 1 * 60 * 1000 : false,
refetchOnWindowFocus: live,
```

`live` entra na `queryKey`. O telão (`apresentar/page.tsx:18`) e o painel em "Mais recentes" não passam a prop
e seguem iguais. A galeria do convidado passa `live: filter !== 'mostLiked'`; o painel passa `live: sort !==
'mostLiked'`.

Com `live: false`, a ordem e os números da lista só mudam por três caminhos: a curtida do próprio convidado
(otimista, §5.3), a troca de chip e a reabertura da página. Entrar de novo no chip refaz a consulta, porque a
query fica velha (`staleTime` 0) e o `refetchOnMount` continua ligado: é uma foto nova do ranking, como a spec
pede. O envio de foto invalida a lista (`useGuestUpload.ts:7`) e também refaz a ordem; é ação do próprio
convidado, então aceito.

**Paginação por offset.** Mesmo congelada no cliente, a página 2 é pedida depois, com as contagens daquele
momento. Se uma foto cruzar a fronteira entre páginas nesse intervalo, ela pode aparecer duas vezes ou não
aparecer. Repetição eu resolvo removendo ids duplicados no `flatMap` da página de fotos. A foto pulada continua
possível, com chance baixa; está em "Perguntas em aberto" (P1).

### 5.5 Componentes compartilhados

- `shared/components/common/LikeCountPill/index.tsx`: pílula `absolute bottom-[5px] right-[5px]` com coração e
  número, `bg-matte-black/70 text-snow-white`, `backdrop-blur-sm`, texto `text-[11px] font-semibold`, coração
  `text-red-500` preenchido quando `liked`. Só renderiza com `count >= 1`. `aria-label="12 curtidas"`. Mesmo
  visual no claro e no escuro (fica sobre a foto), com borda `dark:ring-1 dark:ring-white/10` para não sumir em
  foto escura.
- `shared/icons` ou `GuestIcons`: `HeartIcon` com variante preenchida e contorno, SVG inline, sem dependência.
- `shared/utils/helpers/formatLikes.ts`: `1 curtida`, `N curtidas`, `Seja o primeiro a curtir`.
- `MemoryModal` do painel (`detalhes/(components)/MemoryModal/index.tsx`), usado nas duas frentes, ganha três
  props opcionais: `footer?: ReactNode` (renderizado abaixo do `Polaroid`, fora da borda dourada do `toolBar`),
  `photoOverlay?: ReactNode` (camada `absolute inset-0 pointer-events-none` sobre o `Polaroid`) e
  `onPhotoDoubleTap?: () => void`. O toque duplo é detectado por `onPointerUp` com janela de 300 ms e distância
  pequena entre os toques, porque `onDoubleClick` não é confiável no toque. Sem a prop, nada muda.
- `globals.css`: dois keyframes, `like-pop` (escala 1 → 1.25 → 1 em ~250 ms, para o botão) e `like-burst`
  (coração grande que aparece e some em ~700 ms). Uso com a variante `motion-safe:`; com
  `prefers-reduced-motion`, nada anima e o estado muda direto.

### 5.6 Frente do convidado

Arquivos sob `apps/web/src/app/(event)/(private)/evento/[slug]/`:

```
(components)/
  GalleryFilters/index.tsx      ← filtro 'mostLiked'
  GalleryHeader/index.tsx       ← formatTotal com 'mostLiked' (mesmo texto de 'all')
  GuestPhotoGrid/index.tsx      ← LikeCountPill no tile; EMPTY_STATES.mostLiked
  GuestIdentityForm/index.tsx   ← title, onIdentified, consentimento genérico
  MemoryLikeBar/index.tsx       ← novo
  LikeBurst/index.tsx           ← novo
(pages)/fotos/page.tsx          ← orquestra filtro, live, curtida pendente, modal
```

**`GalleryFilters`.** `GalleryFilter = 'all' | 'mostLiked' | 'challenges' | 'mine'`. Ordem: Todas, Mais
curtidas (só com `event.likesEnabled`), Desafios, Minhas.

**`fotos/page.tsx`.**

- Query: `orderBy: filter === 'mostLiked' ? 'likeCount' : 'createdAt'`, `live: filter !== 'mostLiked'`.
- `memories` sem ids repetidos (§5.4).
- Guarda `openedMemoryId` em vez do objeto e deriva `openedMemory` de `memories`, para a foto aberta refletir a
  curtida otimista.
- `pendingLikeId` + `isIdentityOpen`. Toque no coração sem `guestId` guarda o id e abre o
  `GuestIdentityForm` (import dinâmico, `ssr: false`, como `GuestIdentity/index.tsx:8`) com título "Entre para
  curtir". `onIdentified` aplica `toggleLike` na foto pendente se ela ainda não estiver curtida e limpa o
  estado. Se a foto pendente for do próprio convidado (quem volta por outro celular), a API recusa, a curtida é
  desfeita e o alerta mostra a mensagem.
- Com `likesEnabled`, passa ao `MemoryModal`: `footer={<MemoryLikeBar ... />}`, `photoOverlay={<LikeBurst
  key={burstKey} />}` e `onPhotoDoubleTap`. O toque duplo só curte (nunca descurte, como no Instagram), dispara
  o `LikeBurst` e, sem identificação, segue o mesmo caminho do coração. Na foto própria, o toque duplo não faz
  nada.

**`MemoryLikeBar`.** Linha com o botão de coração (alvo de 44×44 px, `aria-pressed`, `aria-label` "Curtir foto"
ou "Descurtir foto") e o texto `formatLikes(count)` em `text-snow-white` (o fundo do modal é escuro nos dois
temas). Na foto própria: coração desabilitado, `aria-label="Você não pode curtir a sua própria foto"`, e o texto
"Nenhuma curtida ainda" no lugar de "Seja o primeiro a curtir" quando a contagem é zero (P4). Ao curtir, o botão
recebe `motion-safe:animate-like-pop`.

**`GuestPhotoGrid`.** Com `event.likesEnabled`, `<LikeCountPill count={photo.likeCount} liked={photo.likedByMe} />`
no canto inferior direito; o selo de desafio continua no esquerdo (`GuestPhotoGrid/index.tsx:99-107`). O tile
segue só de leitura: tocar abre a foto.

**Identidade com só as curtidas ligadas.** `GuestChallenges` continua retornando `null` sem
`challengesEnabled` (`GuestChallenges/index.tsx:15`): sem desafios, não há cartão "Participar". A entrada passa
a ser o coração, como a spec pede. O chip "Minhas" já depende só de `guestId`.

### 5.7 `GuestIdentityForm`

```diff
 interface GuestIdentityFormProps {
     open: boolean;
     onClose: () => void;
+    title?: string;
+    onIdentified?: () => void;
 }
```

- Título do `Modal`: `title ?? 'Participar'` (`:112`). O `GuestIdentity` dos desafios não passa nada e fica
  igual; a galeria passa "Entre para curtir".
- `onSubmit` (`:98`): no `onSuccess`, chama `onIdentified?.()` antes de `handleClose()`.
- Consentimento (`:154`): "Concordo que meu nome e telefone sejam usados para me identificar nesta festa e para
  contato pela plataforma." Vale para os dois usos.
- O alerta de sucesso do `useIdentifyEventGuest` ("Pronto, Ana! Você está participando.") fica como está (P2).

### 5.8 Painel (`eventos/(pages)/[id]/detalhes/`)

- `page.tsx`: estado `sort: 'recent' | 'mostLiked'`. Query com `orderBy: sort === 'mostLiked' ? 'likeCount' :
  'createdAt'` e `live: sort !== 'mostLiked'`. Sem `likesEnabled`, `sort` fica preso em `'recent'` e nada de
  curtida aparece.
- `(components)/MemorySortToggle/index.tsx` (novo): dois botões em pílula, "Mais recentes" e "Mais curtidas",
  com `aria-pressed`, no mesmo desenho dos chips da galeria e variantes `dark:`. Fica acima da grade, ao lado do
  `ActionBar`.
- `PhotoItem`: `LikeCountPill` no canto inferior direito, inclusive em foto oculta (o organizador vê tudo; a
  contagem pública é a do convidado).
- `MemoryModal` do painel: `footer` com o texto só de leitura `formatLikes(likeCount)` e um coração estático.
- `ActionBar`: prop opcional `onDownloadMostLiked` e `mostLikedDisabled`. Botão com ícone de coração + download e
  texto "Baixar mais curtidas" no desktop, só ícone no celular com `aria-label`. Desabilitado quando
  `useHasLikedMemories` é falso, com o `Tooltip` de `shared/components/ui` dizendo "Ainda não há fotos
  curtidas". Não aparece no `ActionBar` da foto aberta (`single`). Durante o download, o `LoadingContainer` que a
  página já usa para `downloadMemoryMutation` também cobre `downloadMostLikedMutation`.

### 5.9 Flag no cadastro (`eventos/(components)/EventForm/index.tsx`)

Seção nova logo depois de "Desafios e ranking" (`:81-104`):

```tsx
<FormSection
    title="Curtidas"
    description="Os convidados curtem as fotos da galeria e veem as mais curtidas primeiro."
    aside={<HookFormSwitch name="likesEnabled" label="" aria-label="Ativar curtidas" />}
>
    {!likesEnabled && (
        <Paragraph className="block p-0 text-start text-sm text-gray-600 dark:text-white/60">
            Desligado: ninguém vê curtidas, nem você no painel. As curtidas já feitas voltam se você religar.
        </Paragraph>
    )}
</FormSection>
```

- Edição: `form.reset({ ...event })` (`editar/page.tsx`) já carrega `likesEnabled`, e o `...fields` do submit já
  envia.
- `cadastrar/page.tsx:25` (cadastro antigo, só admin): `defaultValues` ganha `likesEnabled: true`.
- Onboarding `criar-evento`: não muda. A API grava `true` quando o campo não vem.

### 5.10 Dark mode, mobile e performance

Superfícies novas para o QA conferir no claro e no escuro: pílula no tile (galeria e painel), `MemoryLikeBar`,
`LikeBurst`, chip "Mais curtidas", `MemorySortToggle`, botão "Baixar mais curtidas" com tooltip, seção
"Curtidas" do `EventForm`, título "Entre para curtir" no modal.

Custo na frente `(event)`: nenhuma dependência nova; um ícone SVG, dois componentes pequenos e dois keyframes
de CSS. O `GuestIdentityForm` continua carregado sob demanda. Curtir é uma requisição pequena, sem recarregar
a lista. Em rede ruim, a curtida aparece na hora e volta atrás se falhar. O chip congelado deixa de pedir as
páginas a cada minuto, o que reduz carga no pico.

---

## 6. Autorização, segurança e LGPD

### 6.1 Autorização

- Curtir e descurtir: `JwtEventAuthGuard`. A foto tem de ser do evento do token e visível; senão 404. O
  convidado de um evento não curte foto de outro.
- O organizador não curte: as rotas não aceitam o token de usuário.
- Download das mais curtidas: `JwtAuthGuard` e posse do evento no service (admin passa). Outro organizador
  recebe 404.
- A Web esconde o coração, a contagem e o botão com a flag desligada; a API recusa curtir, descurtir e baixar.
  A listagem continua devolvendo `likeCount` com a flag desligada (D19); é um número sem dado pessoal.

### 6.2 Dados pessoais

- `memory_like` guarda só ids. Ninguém vê quem curtiu: nem o organizador nem os convidados.
- `isMine` revela ao convidado só as fotos dele mesmo. O `guestId` do autor continua fora da resposta (o e2e de
  `listMemories` já confere que `guestId` não aparece, `listMemories.controller.e2e-spec.ts:159`).
- O consentimento novo cobre identificação na festa e contato. O telefone continua anonimizado no fim do acesso
  (`eventGuest.repository.ts:61-67`).
- O item 8 do `docs/PRE-PRODUCTION.md` (política de privacidade) cita o formulário "Participar". O `/develop`
  acrescenta que o mesmo formulário agora abre pela curtida, para o link da política aparecer nos dois casos.
  Não é bloqueador.

### 6.3 Carga e abuso

- Um convidado pode alternar curtir/descurtir sem parar. Cada toque são duas escritas pequenas; a Web ignora
  novo toque na mesma foto enquanto a requisição está em voo. Sem limite por tempo no MVP.
- Convidado com vários cadastros (telefones diferentes) pode curtir a mesma foto mais de uma vez. É o mesmo
  limite da identificação por telefone; fica registrado, sem mitigação no MVP.

---

## 7. Testes

Unitários (`*.service.spec.ts` com fakes), na API:

| Arquivo | Casos |
|---|---|
| `likeMemory.service.spec.ts` | flag desligada → `LikesDisabled`; sem `guestId` → `GuestNotIdentified`; foto inexistente, de outro evento ou oculta → `MemoryNotFound`; própria → `OwnMemory`; anônima curtível; primeira curtida chama `incrementLikeCount(id, 1)` e devolve o número; curtida repetida (`add` → `false`) não incrementa e devolve o número atual |
| `unlikeMemory.service.spec.ts` | flag, identificação e foto como acima; `remove` → `true` decrementa; `remove` → `false` não decrementa; descurtir a própria foto não dá erro |
| `downloadMostLikedMemories.service.spec.ts` | outro organizador e evento inexistente → `EventNotFound`; admin passa sem checar posse; flag desligada → `LikesDisabled`; lista vazia → `NoLikedMemories`; chama `listMostLiked(eventId, 25)`; passa `filename: 'mais-curtidas.zip'` e `entryName` com `01_`, `02_` |
| `downloadMemories.service.spec.ts` | continua passando; um caso novo para `handleMultipleMemories` com `options` |
| `listMemories.service.spec.ts` | convidado identificado recebe `likedMemoryIds` da página; anônimo e organizador não consultam o repositório de curtidas; página vazia não consulta |
| `createEvent.service.spec.ts` / `updateEvent.service.spec.ts` | `likesEnabled` `true` por padrão na criação, respeita `false`; edição mantém o valor quando o campo não vem |
| `memory.mapper.spec.ts` (novo) | `toPersistence` não contém `likeCount`; `toViewerDTO` com `isMine` e `likedByMe` para o convidado e `false` sem sessão |

E2E (Postgres de pé), só onde o banco ou o guard são o objeto:

| Arquivo | O que prova que o unitário não prova |
|---|---|
| `likeMemory.controller.e2e-spec.ts` | Unicidade e contador no Postgres real: curtir duas vezes dá 1; cinco convidados curtindo em `Promise.all` dão 5; descurtir volta; 401 sem token; 404 com token de outro evento; 200 depois do `endAt` e antes do `availableUntil` (o guard é o objeto); token de organizador recusado |
| `listMemories.controller.e2e-spec.ts` (casos novos) | `orderBy=likeCount` com empate desempatado pela mais recente na consulta Prisma real; foto oculta fora para o convidado; `likedByMe`/`isMine` por sessão; organizador recebe `false`; `guestId` continua fora |
| `updateMemory` (caso novo no e2e existente) | Ocultar e mostrar a foto preserva o `like_count` gravado entre a leitura e a escrita |
| `downloadMostLikedMemories.controller.e2e-spec.ts` | 401, 404 para outro organizador, 400 sem curtidas, `Content-Disposition` com `mais-curtidas.zip` (S3 mockado como em `downloadMemories.controller.e2e-spec.ts:34`) |
| `identifyEventGuest` e `lookupEventGuest` e2e | Os casos que esperavam 403 depois do fim passam a esperar sucesso |

A Web não tem testes. O que a protege são os critérios de aceite e a passada no browser.

---

## 8. O que o `/test` vai percorrer

Todos no celular (prioridade) e no desktop, claro e escuro.

1. **Curtir sem identificação.** Evento novo, convidado anônimo, chip Todas: tocar no coração da foto aberta
   abre o modal "Entre para curtir"; identificar-se com telefone novo; a foto aparece curtida sem novo toque,
   contagem +1. Repetir com telefone já cadastrado (mensagem "Que bom te ver de novo").
2. **Curtir e descurtir identificado.** Botão e toque duplo; toque duplo em foto já curtida não descurte;
   coração animado e pulo do botão; recarregar a página mantém o estado.
3. **Própria foto.** Enviar foto identificado, abrir: contagem visível, coração desabilitado, "Nenhuma curtida
   ainda". Chamar `PUT /v1/memory/:id/like` direto com o token: 400 `Você não pode curtir a sua própria foto`.
4. **Chip Mais curtidas.** Com várias fotos curtidas por convidados diferentes (inserção no banco local ou
   várias abas), ordem por curtidas e empate pela mais recente; rolar até o fim sem repetir foto; curtir em
   outra aba e conferir que a ordem não muda até trocar de chip; voltar ao chip e ver a ordem nova.
5. **Só curtidas ligadas.** Desafios desligados: nada de desafio nem ranking, curtida funciona, chip "Minhas"
   aparece depois da identificação.
6. **Depois do fim.** Evento com `endAt` no passado e `availableUntil` no futuro: convidado novo se identifica e
   curte; cartão de desafio mostra encerrado; envio de foto continua bloqueado.
7. **Ocultar e mostrar.** No painel, ocultar uma foto curtida: some da galeria e do chip; mostrar de novo: volta
   com o mesmo número.
8. **Painel.** Pílula no tile, alternância de ordem, contagem na foto aberta, "Baixar mais curtidas" baixa
   `mais-curtidas.zip` com `01_`… e no máximo 25 arquivos; sem curtidas, botão desabilitado com a dica.
9. **Flag desligada.** Desligar na edição: coração, pílula, chip, alternância e botão somem nas duas frentes;
   `PUT .../like` responde 400. Religar: as curtidas antigas voltam.
10. **Evento antigo.** Evento criado antes da migration (`likes_enabled = false`): nada de curtida até ligar.
11. **Menos movimento.** Com `prefers-reduced-motion: reduce` emulado, curtir não anima.
12. **Telão.** `apresentar` continua atualizando a cada minuto e sem curtidas.

---

## 9. Critérios de aceite (rascunho)

O `/test` gera o `criterios-aceite.md` no formato §9.1 a partir das seções 3, 4, 7 e 8. Rascunho:

- [ ] **Curtida pelo convidado identificado**
  O convidado identificado curte uma foto visível de outro convidado ou anônima e a contagem sobe 1 na hora. Ao
  descurtir, volta. Curtir duas vezes seguidas (toque duplo, rede lenta) conta uma vez só.
- [ ] **Curtida pendente depois da identificação**
  O convidado anônimo que toca no coração vê o modal com o título "Entre para curtir". Ao concluir, a foto fica
  curtida sem novo toque. Fechar o modal sem se identificar descarta a curtida pendente.
- [ ] **Foto própria**
  Na foto enviada já identificado, o convidado vê a contagem com o coração desabilitado e o toque duplo não faz
  nada. A API responde 400 `Você não pode curtir a sua própria foto` se chamada direto. Foto anônima enviada
  antes de se identificar pode ser curtida por quem a enviou.
- [ ] **Contagem para todos**
  Convidado anônimo e identificado veem a pílula no tile só com 1 curtida ou mais, e o texto "1 curtida", "N
  curtidas" ou "Seja o primeiro a curtir" na foto aberta. O coração da pílula fica vermelho só para quem curtiu.
- [ ] **Chip Mais curtidas**
  Ordena por curtidas e, no empate, pela mais recente. Não repete foto ao rolar. Enquanto o convidado está no
  chip, a ordem e os números dos outros não mudam; as curtidas dele aparecem na hora.
- [ ] **Recarregamento no chip Todas**
  No chip Todas, a contagem se atualiza no recarregamento de 1 minuto.
- [ ] **Identificação até o fim do acesso**
  Depois do `endAt` e antes do `availableUntil`, um convidado que nunca se identificou consegue se identificar e
  curtir. Nenhum desafio reabre e o envio de foto continua bloqueado com 403.
- [ ] **Foto oculta ou apagada**
  Foto oculta some da galeria, do chip e da curtida (404 `Foto não encontrada`). Mostrada de novo, volta com as
  curtidas que tinha.
- [ ] **Painel**
  O organizador vê a pílula, alterna "Mais recentes / Mais curtidas" e vê a contagem só de leitura na foto
  aberta. Não consegue curtir.
- [ ] **Baixar mais curtidas**
  O botão baixa `mais-curtidas.zip` com até 25 fotos visíveis e com 1 curtida ou mais, numeradas `01_`, `02_`…
  na ordem de curtidas. Sem fotos curtidas, o botão fica desabilitado com a dica "Ainda não há fotos curtidas";
  chamado direto, a API responde 400 com a mesma mensagem. Outro organizador recebe 404.
- [ ] **Flag**
  Evento novo nasce com curtidas ligadas; evento antigo, desligadas. Desligada, somem coração, pílula, chip,
  alternância e botão nas duas frentes, e a API responde 400 `As curtidas estão desativadas neste evento` ao
  curtir, descurtir e baixar. Religada, as curtidas voltam.
- [ ] **Isolamento entre eventos**
  Token de convidado de outro evento recebe 404 ao curtir. A listagem não expõe o `guestId` do autor.
- [ ] **Tema, celular e movimento**
  Tudo funciona no claro e no escuro, no celular e no desktop; com menos movimento, as animações não rodam.

---

## 10. Blueprint e ordem de implementação/commit

### 10.1 `apps/api`

1. **Schema + migration** (commit próprio): `prisma/schema/event.prisma` (`likesEnabled`),
   `prisma/schema/memory.prisma` (`likeCount`, `MemoryLikeModel`, relações em `MemoryModel` e
   `EventGuestModel`), `prisma/migrations/<ts>_memory_likes/migration.sql` (§2.5). Gerar com
   `pnpm --filter @qinstante/api exec prisma migrate dev --create-only --name memory_likes` contra o Postgres
   local e revisar o SQL.
2. **Domínio, repositório e mapper**: `domain/event/event.ts`, `domain/memory/memory.ts`,
   `domain/memoryLike/memoryLike.ts`; `mappers/event.mapper.ts`, `mappers/memory.mapper.ts` (+ spec),
   `mappers/memoryLike.mapper.ts`; `dto/event.dto.ts`, `dto/memory.dto.ts`, `dto/memoryLike.dto.ts`;
   `repositories/memory.repository.interface.ts`, `implementations/memory.repository.ts`,
   `repositories/memoryLike.repository.interface.ts`, `implementations/memoryLike.repository.ts`, fakes e
   entidades de teste.
3. **Flag no evento**: `createEvent.dto.ts`, `createEvent.service.ts`, `updateEvent.service.ts` e specs.
4. **Listagem**: `listMemories.service.ts`, `.controller.ts`, `.module.ts`, spec e e2e.
5. **Curtir e descurtir**: `useCases/memory/likeMemory/`, `useCases/memory/unlikeMemory/`, registro no
   `memory.module.ts`.
6. **Download**: `downloadMemories.service.ts` (export da constante e `options`),
   `useCases/memory/downloadMostLikedMemories/`, registro.
7. **Identificação**: `identifyEventGuest.controller.ts`, `lookupEventGuest.controller.ts` e os dois e2e.

### 10.2 `apps/web`

1. **Tipos, service e hooks**: `shared/types/dtos/memory/memory.ts`, `shared/types/dtos/event/event.ts`,
   `lib/services/memory/{types,service}.ts`, `lib/services/event/{types,schema}.ts`,
   `shared/hooks/useToggleMemoryLike.ts`, `shared/hooks/useHasLikedMemories.ts`, `shared/hooks/index.ts`,
   `shared/hooks/useMemoryCrud.ts`, `detalhes/(hooks)/useInfiniteMemoryQuery.ts`.
2. **Base visual**: `shared/components/common/LikeCountPill/`, `HeartIcon`, `formatLikes`, keyframes em
   `app/globals.css`, props novas no `MemoryModal` do painel.
3. **Frente do convidado**: `GalleryFilters`, `GalleryHeader`, `GuestPhotoGrid`, `GuestIdentityForm`,
   `MemoryLikeBar`, `LikeBurst`, `fotos/page.tsx`.
4. **Painel**: `detalhes/page.tsx`, `MemorySortToggle`, `PhotoItem`, `ActionBar`, `EventForm`,
   `cadastrar/page.tsx`.

### 10.3 Docs

- `docs/PRE-PRODUCTION.md` item 8: uma frase sobre o formulário abrir também pela curtida.
- `docs/features/guest-photo-likes/` por último.

### 10.4 Variáveis de ambiente

Nenhuma. Nada muda no `API_ENV_FILE`, na Vercel nem nos `.env` de exemplo.

---

## 11. Pré-requisitos de infra e pendências

- **Nenhum pré-requisito manual de infra.** Sem bucket, IAM, DNS, secret, conta ou cartão.
- A migration é aditiva e roda sozinha no deploy (§2.5). Recomendação operacional, sem bloqueio: merge fora do
  horário de festas.
- Pendência de conteúdo, não de infra: o texto da política de privacidade (item 8 do `docs/PRE-PRODUCTION.md`)
  deve citar a curtida como um dos usos da identificação.

---

## Decisões

| # | Decisão | Alternativa descartada e por quê |
|---|---|---|
| D1 | Contador desnormalizado `memory.like_count` + tabela `memory_like` | Agregação com `orderBy: { likes: { _count } }`: o Prisma gera um `GROUP BY` sobre a tabela de curtidas inteira, de todos os eventos, a cada página, e o custo cresce com o histórico. O contador é escalar e cabe no `orderBy` que a listagem já aceita (`memory.repository.ts:67`). |
| D2 | `likeCount` fora do `toPersistence` | Incluir: `updateMemory`/`updateBulkMemory` gravam a entidade inteira e apagariam curtidas feitas entre a leitura e a escrita. |
| D3 | `createMany({ skipDuplicates })` e `deleteMany`, com incremento só quando o `count` é 1, na mesma transação | `create` com `catch` de `P2002`: dentro de transação, o erro de unicidade aborta a transação no Postgres. `upsert`: não diz se a linha já existia. |
| D4 | Descurtir apaga a linha; `deleted_at` existe só pelo Proxy do `manager()` | Soft delete: o índice único bloquearia curtir de novo, e seria preciso reativar a linha com `upsert`. |
| D5 | `PUT` e `DELETE /v1/memory/:id/like`, idempotentes | `POST` que alterna: com toque duplo e rede ruim, duas requisições se anulam. |
| D6 | Erros de regra em 400 (`InvalidParam`), foto ausente em 404 | 403: não há classe `Forbidden`, e `NotCreated` (que mapeia 403) quer dizer outra coisa. O precedente é `skipChallenge`. |
| D7 | `likedByMe` e `isMine` montados no controller por `toViewerDTO`, com uma consulta curta por página | Expor `guestId` no DTO: revela o autor de cada foto. Guardar dado do leitor na entidade `Memory`: mistura domínio com contexto de requisição. |
| D8 | `orderBy=likeCount` com desempate `createdAt desc, id desc` | Parâmetro `sort` novo: o DTO já aceita `orderBy` escalar. |
| D9 | Sem índice novo em `memory` | Índice composto: `CREATE INDEX` sem `CONCURRENTLY` bloqueia envio de foto durante o deploy, e por evento são centenas a poucos milhares de linhas, ordenadas rápido em memória. |
| D10 | Opção `live` na `useInfiniteMemoryQuery` (default `true`); chip congelado sem refetch automático; ids repetidos removidos; curtida otimista sem invalidar | Desligar o refetch de vez: afetaria o telão. Retrato do ranking no servidor (tabela ou cursor por instante): custo alto para um risco pequeno. |
| D11 | O modal sem uso da frente do convidado fica | Removê-lo agora: a política é mudança mínima; vira sugestão de tarefa separada. |
| D12 | `GuestIdentityForm` com `title` e `onIdentified`; consentimento genérico | Um segundo formulário para a curtida: duplicaria a lógica de telefone e `lookup`. |
| D13 | `identify` e `lookup` sem `EventEndAtGuard` | Só o `identify`: com o `lookup` em 403 depois do fim, quem já tem cadastro não é reconhecido no formulário. |
| D14 | Use case novo `downloadMostLikedMemories` em rota do organizador, reaproveitando `handleMultipleMemories` com opções; sempre zip | Parâmetro na `/memory/download`: mexe numa rota que o convidado também usa. Web listar e mandar os ids: a ordem, o filtro de 1 curtida e o nome do zip ficariam no cliente, e o arquivo sairia `memories.zip`. |
| D15 | Botão habilitado por uma consulta de 1 item ordenada por curtidas | Campo novo no `EventDTO`: mais uma contagem em toda leitura de evento. |
| D16 | `likes_enabled` com default `false` no banco e `true` gravado pela API; switch no `EventForm` compartilhado | Default `true` no banco: ligaria nos eventos antigos, contra a spec. Switch só na página de edição: o `EventForm` é o mesmo do cadastro antigo de admin, e separar duplicaria o formulário. |
| D17 | Painel com alternância local de ordem, pílula e contagem só de leitura | Reaproveitar os chips da galeria: são da frente do convidado e dependem do `EventContext`. |
| D18 | `MemoryModal` com `footer`, `photoOverlay` e `onPhotoDoubleTap` opcionais; toque duplo por `pointerup` | `onDoubleClick`: não é confiável no toque. Usar o `toolBar`: tem a borda dourada das ações do organizador. |
| D19 | Com a flag desligada, a listagem continua devolvendo `likeCount`; a Web esconde e a API recusa as ações | Zerar os campos na API: obrigaria a carregar o evento em toda listagem do convidado. |

## Riscos

- **Foto pulada no chip "Mais curtidas"** quando a contagem muda entre o pedido de uma página e o da seguinte
  (P1).
- **Lock na linha da foto mais curtida** no pico: as transações de curtir na mesma foto se enfileiram. Cada uma
  dura poucos milissegundos; em casamento, a escala é de dezenas de toques por minuto na mesma foto.
- **Dois cadastros por pessoa** permitem curtir duas vezes. Mesmo limite da identificação por telefone.
- **Mensagem de erro do download** volta como `Blob` (`responseType: 'blob'`) e o `handleClientError` pode não
  ler o texto, como já acontece no download atual. O botão fica desabilitado sem curtidas, então o caso comum
  não chega lá.
- **Medição manual**: a métrica da spec (fotos com 1 curtida ou mais, curtidas por
  convidado, identificações vindas do coração) sai de consultas no banco, sem painel.

## Perguntas em aberto

Nenhuma bloqueia o `/develop`. Todas foram decididas pela recomendação.

1. **P1 — Foto pulada no chip congelado.** A paginação é por offset. Se uma foto sobe ou desce de página entre
   o pedido da página 1 e o da 2, ela pode não aparecer na rolagem. Repetição está resolvida (ids repetidos
   saem). Opções: (a) aceitar o risco residual; (b) carregar o chip "Mais curtidas" com páginas maiores (ex.:
   48) para reduzir as fronteiras; (c) retrato do ranking no servidor. **Adotada: (a)**, porque a chance é baixa
   e (c) custa uma estrutura nova. Se o QA reproduzir com frequência, (b) é uma linha.
2. **P2 — Alerta de sucesso no fluxo de curtir.** O hook mostra "Pronto, Ana! Você está participando." também
   quando a origem é a curtida. Opções: (a) manter; (b) trocar por "Pronto, Ana!" nos dois fluxos; (c) texto por
   origem. **Adotada: (a)**, menor raio; o texto não está errado para quem curte.
3. **P3 — Modal sem uso da frente do convidado.** Opções: (a) deixar e sugerir tarefa separada; (b) remover
   neste PR. **Adotada: (a)**, pela regra de mudanças mínimas.
4. **P4 — Texto na foto própria sem curtidas.** "Seja o primeiro a curtir" não faz sentido para o dono, que não
   pode curtir. **Adotada:** "Nenhuma curtida ainda" quando `isMine` e contagem zero.
5. **P5 — Pílula em foto oculta no painel.** Opções: mostrar ou esconder. **Adotada: mostrar**, porque o
   organizador vê tudo e a regra de contagem pública vale para o convidado.
6. **P6 — Descurtir com a flag desligada.** Opções: recusar ou permitir. **Adotada: recusar (400)**, para a
   regra "desligada, a API recusa" ser uma só.
