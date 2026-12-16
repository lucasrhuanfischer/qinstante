# Handoff — develop · Curtidas nas fotos da galeria do convidado

- **Plano:** [`analyze/plan.md`](../analyze/plan.md). Implementação no working tree da branch `claude/cool-cannon-glq55u`,
  sem commit. Os renames de `specs/` que já estavam no índice são de outra tarefa e não foram tocados.
- **Modo:** `/develop` autônomo dentro do `/cycle`, 2026-12-15.
- A skill `humanizer` não está instalada nesta máquina; os cortes de estilo foram feitos à mão.

## Blueprint → arquivos

Caminhos relativos a `apps/api/src/module/event/` e `apps/web/src/`.

### API

| Item do plano | Arquivos |
|---|---|
| 10.1.1 Schema + migration | `apps/api/prisma/schema/event.prisma`, `apps/api/prisma/schema/memory.prisma`, `apps/api/prisma/migrations/20261215233000_memory_likes/migration.sql` |
| 10.1.2 Domínio | `domain/event/event.ts` (`likesEnabled`), `domain/memory/memory.ts` (`likeCount`, `isOwnedByGuest`), `domain/memoryLike/memoryLike.ts` (novo) |
| 10.1.2 DTOs | `dto/event.dto.ts`, `dto/memory.dto.ts` (`likeCount`, `likedByMe`, `isMine`), `dto/memoryLike.dto.ts` (novo) |
| 10.1.2 Mappers | `mappers/event.mapper.ts`, `mappers/memory.mapper.ts` (`likeCount` fora do `toPersistence`, `toViewerDTO`), `mappers/memoryLike.mapper.ts` (novo), `mappers/memory.mapper.spec.ts` (novo) |
| 10.1.2 Repositórios | `repositories/memory.repository.interface.ts`, `repositories/implementations/memory.repository.ts` (`incrementLikeCount`, `listMostLiked`, `orderBy=likeCount` com desempate), `repositories/memoryLike.repository.interface.ts` e `repositories/implementations/memoryLike.repository.ts` (novos), `repositories/implementations/factories/event.repository.module.ts` (provider + export) |
| 10.1.2 Fakes | `repositories/tests/repositories/fakeMemory.repository.ts`, `repositories/tests/repositories/fakeMemoryLike.repository.ts` e `repositories/tests/entities/fakeMemoryLike.ts` (novos) |
| 10.1.3 Flag no evento | `useCases/event/createEvent/dto/createEvent.dto.ts`, `createEvent.service.ts`, `updateEvent/updateEvent.service.ts` e os dois `*.service.spec.ts` |
| 10.1.4 Listagem | `useCases/memory/listMemories/listMemories.service.ts`, `.controller.ts`, `.service.spec.ts` |
| 10.1.5 Curtir e descurtir | `useCases/memory/likeMemory/*` e `useCases/memory/unlikeMemory/*` (controller, service, error, module, dto, spec), `useCases/memory/memory.module.ts` |
| 10.1.6 Download | `useCases/memory/downloadMemories/downloadMemories.service.ts` (+ spec), `useCases/memory/downloadMostLikedMemories/*` (controller, service, error, module, dto, spec) |
| 10.1.7 Identificação | `useCases/eventGuest/identifyEventGuest/identifyEventGuest.controller.ts`, `useCases/eventGuest/lookupEventGuest/lookupEventGuest.controller.ts` e os dois `*.controller.e2e-spec.ts` |

### Web

| Item do plano | Arquivos |
|---|---|
| 10.2.1 Tipos e service | `shared/types/dtos/memory/memory.ts`, `shared/types/dtos/event/event.ts`, `lib/services/memory/types.ts`, `lib/services/memory/service.ts` (`like`, `unlike`, `downloadMostLiked`), `lib/services/event/types.ts`, `lib/services/event/schema.ts` |
| 10.2.1 Hooks | `shared/hooks/useToggleMemoryLike.ts` (novo), `shared/hooks/useHasLikedMemories.ts` (novo), `shared/hooks/index.ts`, `shared/hooks/useMemoryCrud.ts` (`downloadMostLikedMutation`), `app/(painel)/.../detalhes/(hooks)/useInfiniteMemoryQuery.ts` (opção `live`) |
| 10.2.2 Base visual | `shared/components/common/HeartIcon/` e `shared/components/common/LikeCountPill/` (novos), `shared/utils/helpers/formatLikes.ts` (novo), `app/globals.css` (`like-pop`, `like-burst`), `app/(painel)/.../detalhes/(components)/MemoryModal/index.tsx` (`footer`, `photoOverlay`, `onPhotoDoubleTap`) |
| 10.2.3 Frente do convidado | `app/(event)/.../(components)/GalleryFilters`, `GuestPhotoGrid`, `GuestIdentityForm`, `MemoryLikeBar` (novo), `LikeBurst` (novo), `(pages)/fotos/page.tsx` |
| 10.2.4 Painel | `app/(painel)/.../detalhes/page.tsx`, `(components)/MemorySortToggle` (novo), `PhotoGrid`, `PhotoItem`, `ActionBar`; `eventos/(components)/EventForm/index.tsx`; `eventos/(pages)/cadastrar/page.tsx` |

### Docs

- `docs/PRE-PRODUCTION.md`, item 8: o formulário de identificação abre também pelo coração ("Entre para curtir"), a política
  precisa citar a curtida como finalidade e o link tem de aparecer nos dois casos.

## Migration

- Pasta: `apps/api/prisma/migrations/20261215233000_memory_likes/`.
- SQL: `ALTER TABLE "event" ADD COLUMN "likes_enabled" BOOLEAN NOT NULL DEFAULT false`, `ALTER TABLE "memory" ADD COLUMN
  "like_count" INTEGER NOT NULL DEFAULT 0`, `CREATE TABLE "memory_like"` com índice único `(memory_id, guest_id)` e duas
  FKs com `ON DELETE CASCADE` para `memory` e `event_guest`. Idêntico ao §2.5 do plano.
- Aditiva. Não traz os índices do drift conhecido (`event.prisma`, `billing.prisma`).
- Como foi gerada: `prisma migrate diff --from-schema-datamodel <schema da HEAD> --to-schema-datamodel prisma --script`,
  comparando o schema da `HEAD` com o novo. Sem banco, o diff contém só a mudança da feature.
- Como foi validada, num Postgres 16 descartável na porta 5438 (cluster próprio em `/var/tmp`, derrubado e apagado no fim;
  nenhum banco do usuário foi tocado):
  1. `prisma db push` do schema da `HEAD` num schema vazio, `psql -f migration.sql` e depois `prisma migrate diff
     --from-url ... --to-schema-datamodel prisma` → `-- This is an empty migration.`
  2. Script Node com o Prisma Client contra esse banco: o mesmo convidado curtindo duas vezes em transação devolveu `1`
     e depois `null` (só a primeira inserção conta); cinco convidados em `Promise.all` deixaram `like_count = 5` e 5
     linhas; `deleteMany` repetido devolveu `count` 1 e depois 0.
- Não foi aplicada em nenhum banco persistente.
- Achado fora do escopo: `prisma migrate deploy` num banco vazio falha em `20251001232056_add_event_and_memory_indexes`
  (`relation "event" does not exist`). O histórico de migrations não recria o banco do zero. É anterior a esta tarefa e
  não muda o deploy em produção, onde o banco já existe. Fica registrado para o backlog.

## Contrato

| Rota | Entrada | Saída | Consumidor na Web |
|---|---|---|---|
| `PUT /v1/memory/:id/like` (`JwtEventAuthGuard`) | `:id` | `MemoryLikeDTO` `{ id, likeCount, likedByMe: true }`, 200 | `memoryService.like` ← `useToggleMemoryLike` ← `fotos/page.tsx` |
| `DELETE /v1/memory/:id/like` (`JwtEventAuthGuard`) | `:id` | `MemoryLikeDTO` com `likedByMe: false`, 200 | `memoryService.unlike` ← idem |
| `POST /v1/event/:eventId/memory/most-liked/download` (`JwtAuthGuard`) | `:eventId` | `application/zip`, `Content-Disposition: attachment; filename="mais-curtidas.zip"`, 200 | `memoryService.downloadMostLiked` ← `useMemoryCrud.downloadMostLikedMutation` ← `detalhes/page.tsx` |
| `GET /v1/memory` | aceita `orderBy=likeCount` | `MemoryDTO` com `likeCount`, `likedByMe`, `isMine` | galeria do convidado, painel, telão (o telão não usa os campos novos) |
| `POST /v1/event`, `PUT /v1/event/:id` | `likesEnabled?: boolean` | `EventDTO.likesEnabled` | `EventForm`, `cadastrar`, `editar` |
| `POST /v1/event-guest/identify`, `POST /v1/event-guest/lookup` | sem mudança | sem mudança | agora aceitos depois do `endAt` até o `availableUntil` |

Todas as rotas que devolvem `MemoryDTO` (criar, buscar, listar) passam a trazer os três campos. Fora da listagem,
`likedByMe` e `isMine` saem sempre `false`.

## Erros novos

| Use case | Classe | Status | Mensagem |
|---|---|---|---|
| `likeMemory`, `unlikeMemory` | `LikesDisabled` | 400 | `As curtidas estão desativadas neste evento` |
| `likeMemory`, `unlikeMemory` | `GuestNotIdentified` | 400 | `Identifique-se para curtir as fotos` |
| `likeMemory`, `unlikeMemory` | `MemoryNotFound` | 404 | `Foto não encontrada` |
| `likeMemory` | `OwnMemory` | 400 | `Você não pode curtir a sua própria foto` |
| `downloadMostLikedMemories` | `EventNotFound` | 404 | `Evento não encontrado` |
| `downloadMostLikedMemories` | `LikesDisabled` | 400 | `As curtidas estão desativadas neste evento` |
| `downloadMostLikedMemories` | `NoLikedMemories` | 400 | `Ainda não há fotos curtidas` |

A Web não decide fluxo pela mensagem. Na curtida, qualquer erro desfaz a mudança otimista e mostra a `message` com
`errorAlert`. No download, o botão fica desabilitado quando não há foto curtida.

## Desvios em relação ao plano

1. **Provider de `IMemoryLikeRepositorySymbol` no `listMemories.module.ts` não foi adicionado.** O
   `EventRepositoryFactory`, que o módulo já importa, agora fornece e exporta o símbolo. Repetir o provider seria
   redundante.
2. **`downloadMostLikedMemories` responde 200**, com `@HttpCode(HttpStatus.OK)`, em vez do 201 padrão do `@Post`. Download
   não cria recurso. A rota antiga `/memory/download` continua em 201.
3. **Ordenação `likeCount` sem `order` vira `desc`** no repositório. O plano usava o `order` da query, que pode vir
   vazio.
4. **Cor do coração preenchido:** `text-error-500`, token do tema, em vez do `text-red-500` do plano. O
   `apps/web/CLAUDE.md` trata cor crua como achado de revisão; o vermelho do token é praticamente o mesmo.
5. **Painel, foto aberta com zero curtidas:** mostra "Nenhuma curtida ainda". "Seja o primeiro a curtir" não faz sentido
   para o organizador, que não curte.
6. **`MemoryLikeBar` não desabilita o botão durante a requisição.** O hook ignora o toque em foto com requisição em voo
   (`pendingIds`), como o plano pede, sem piscar o botão.
7. **Toque duplo ignora toques em botão** dentro da foto (o botão de download da Polaroid), para que baixar duas vezes
   não vire curtida.
8. **E2E novos não foram escritos.** O `likeMemory.controller.e2e-spec.ts`, o `downloadMostLikedMemories.controller.e2e-spec.ts`
   e os casos novos em `listMemories` e `updateMemory` ficam para o `/test`. O comportamento de banco que eles cobririam
   (unicidade, contador concorrente) foi medido com o script descrito em "Migration". Os dois e2e de identificação foram
   ajustados para a regra nova, mas não rodaram (ver Validação).

Nenhuma decisão do plano estava errada a ponto de exigir correção.

## Decisões em aberto e pendências

- **Estado da lista depois da identificação.** Quando o convidado anônimo se identifica pelo coração, a lista já carregada
  continua com `likedByMe` e `isMine` da sessão anônima até o próximo recarregamento (1 minuto no chip "Todas", troca de
  chip no "Mais curtidas"). Quem já tinha curtido em outro celular vê o coração vazio; o toque manda `PUT`, que é
  idempotente e devolve `likedByMe: true` sem somar. Quem já tinha foto vê o coração ativo na própria foto; o toque
  recebe 400 e a curtida volta atrás. Invalidar a lista depois da identificação resolveria, mas descongelaria o chip
  "Mais curtidas", contra a decisão D10. Mantido como o plano.
- **Foto pulada no chip congelado (P1)**, adotada a opção (a). Repetições já são removidas no `fotos/page.tsx`.
- **Histórico de migrations não recria o banco do zero**, descrito em "Migration". Fora do escopo.

## Validação

| App | Comando | Resultado |
|---|---|---|
| API | `pnpm --filter @qinstante/api lint` | 0 problemas |
| API | `pnpm --filter @qinstante/api typecheck` | sem erros |
| API | `pnpm --filter @qinstante/api test` | 61 suítes, 401 testes, todos passando |
| Web | `pnpm --filter @qinstante/web lint` | 0 erros, 2 warnings antigos (`paginationTable`, `useQueryParams`), nenhum em arquivo desta tarefa |
| Web | `pnpm --filter @qinstante/web typecheck` | sem erros |

Testes novos ou alterados na suíte unitária:

- `likeMemory.service.spec.ts` (9): primeira curtida incrementa, curtida repetida não incrementa, foto anônima curtível,
  flag desligada, anônimo, foto inexistente, de outro evento, oculta e própria.
- `unlikeMemory.service.spec.ts` (8): remove e decrementa, sem linha não decrementa, própria sem erro, flag, anônimo,
  inexistente, de outro evento e oculta.
- `downloadMostLikedMemories.service.spec.ts` (6): chama `listMostLiked(event.id, 25)`, `mais-curtidas.zip`, `01_`/`02_`,
  admin, outro organizador, evento inexistente, flag desligada, sem curtidas.
- `downloadMemories.service.spec.ts` (+2): nomes do zip e das entradas com e sem `options`, lidos no binário do zip.
- `listMemories.service.spec.ts` (+4): `likedMemoryIds` da página para o identificado; anônimo, página vazia e
  organizador não consultam curtidas.
- `memory.mapper.spec.ts` (4): `toPersistence` sem `likeCount`, `toDTO` sem `guestId` e com campos de leitor `false`,
  `toViewerDTO` com e sem sessão.
- `createEvent.service.spec.ts` (+2) e `updateEvent.service.spec.ts` (+3): `likesEnabled` padrão `true` na criação,
  respeita `false`, edição mantém o valor quando o campo não vem.

Não rodou: `pnpm --filter @qinstante/api test:e2e`. Não há `.env` da API nesta máquina, e o e2e precisa de segredos de JWT
que não foram inventados. Os dois e2e de identificação alterados ficam para o `/test`.

Não rodou smoke da Web nem da API: nenhum processo subiu nas portas 3000 e 4000.

## A verificar no `/test`

Nada da Web foi executado. Todo comportamento de tela abaixo está sem medição.

1. **e2e de identificação:** `identifyEventGuest` (201) e `lookupEventGuest` (200) depois do `endAt`, com o
   `availableUntil` no futuro. Rodar `pnpm --filter @qinstante/api test:e2e -- identifyEventGuest lookupEventGuest`.
2. **Rotas novas no HTTP:** `PUT`/`DELETE /v1/memory/:id/like` com `event-token` identificado (200), anônimo (400), de
   outro evento (404), token de organizador (401), depois do `endAt` (200). `POST
   /v1/event/:eventId/memory/most-liked/download` com outro organizador (404), sem curtidas (400) e com curtidas
   (`Content-Disposition` com `mais-curtidas.zip`).
3. **Ocultar e mostrar preserva `like_count`:** curtir, ocultar no painel (`PUT /v1/memory/bulk`), conferir no banco que
   `like_count` não mudou. A garantia é o `toPersistence` sem o campo, coberto em `memory.mapper.spec.ts`; falta o caminho
   HTTP.
4. **Fluxos do §8 do plano**, no celular e no desktop, claro e escuro: curtida pendente depois do modal "Entre para
   curtir", toque duplo com o coração animado, foto própria com o coração desabilitado e "Nenhuma curtida ainda", chip
   "Mais curtidas" congelado, pílula no tile, alternância e botão "Baixar mais curtidas" no painel (desabilitado com a
   dica "Ainda não há fotos curtidas"), switch "Curtidas" no `EventForm`, flag desligada escondendo tudo, evento antigo
   sem curtidas, `prefers-reduced-motion`.
5. **Sobreposição de modais:** o modal de identificação (antd, `z-index` padrão 1000) abre por cima do `MemoryModal`
   (`z-[1000]`, portal no `body`). A ordem no DOM deve deixar o antd por cima; conferir no celular. `Esc` no modal de
   identificação também fecha a foto aberta, porque o `MemoryModal` escuta `keydown` no documento.
6. **Toque duplo:** janela de 300 ms e até 30 px entre os toques. Conferir que um toque simples não curte e que o zoom
   do navegador não atrapalha (`touch-manipulation` no contêiner da foto).
7. **Tooltip do botão desabilitado:** o antd não dispara tooltip em `button[disabled]`; o botão está dentro de um
   `<span>` por isso. Conferir no desktop.

## Lacunas de teste conhecidas

- E2E de `likeMemory`/`unlikeMemory` (unicidade e contador concorrente no Postgres real, guard no HTTP), de
  `downloadMostLikedMemories` (401, 404, 400, cabeçalho do zip com S3 mockado), casos novos de `listMemories`
  (`orderBy=likeCount` com desempate, `likedByMe`/`isMine` por sessão, `guestId` fora) e de `updateMemory` (ocultar
  preserva o contador). O plano lista esses arquivos no §7.
- A Web não tem suíte; os critérios de aceite e a passada no browser cobrem o restante.
