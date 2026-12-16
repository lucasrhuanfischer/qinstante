# Review — Curtidas nas fotos da galeria do convidado

- **Modo:** `/review` autônomo dentro do `/cycle`, 2026-12-15. Nada foi commitado, pushado ou adicionado ao índice.
- A skill `humanizer` não está instalada nesta máquina; os cortes de estilo foram feitos à mão.

## Branch

- Nome: `claude/cool-cannon-glq55u`, reutilizada. Não foi criada nem renomeada: o ambiente da sessão só permite push
  nessa branch, e o orquestrador pediu para mantê-la.
- Regex do padrão `<project>/<type>/<title>`: **reprova**. O nome esperado seria `repo/feat/guest-photo-likes`, porque o
  slice atravessa as duas apps.
- Pendência conhecida: renomear (ou abrir a PR a partir de uma branch com o nome certo) fica com o usuário antes da PR.
- O índice já tinha 5 renames de `specs/` para `docs/features/*/spec.md`, da auditoria do backlog. Não foram tocados e
  pertencem ao commit `docs(specs)`.

## Revisão

### 🔴 Bloqueante

Nenhum.

### 🟡 Atenção

- `apps/web/src/shared/hooks/useToggleMemoryLike.ts` (`onError`): a reversão da curtida otimista restaurava o
  snapshot inteiro das listas. Com duas fotos curtidas em sequência, a falha da segunda apagava da tela a curtida da
  primeira, que tinha dado certo no servidor. **Corrigido**: o erro desfaz só a foto que falhou, e só se ela ainda
  estiver com o valor otimista.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx` (`handleIdentified`): depois de se
  identificar pelo coração, a lista ficava com o `likedByMe`/`isMine` da sessão anônima até o próximo recarregamento
  (decisão em aberto do `/develop`). **Corrigido no chip "Todas" e nos demais chips ao vivo**: a página recarrega a
  lista quando a curtida pendente termina (ou logo após a identificação, se não houver curtida pendente). No chip "Mais
  curtidas" a lista continua congelada, como a spec pede; ali a correção chega na troca de chip. O caso que sobra é o
  convidado que já tinha foto e toca no coração dela no chip congelado: a API responde 400 com "Você não pode curtir a
  sua própria foto" e a curtida volta atrás.
- Nome da branch fora do padrão (seção "Branch").

### 🟢 Sugestão / nit

- `apps/api/prisma/migrations/20261215233000_memory_likes/migration.sql`: `memory_like` tem `deleted_at`, mas o
  repositório usa `usesSoftDelete = false` e remove a linha de verdade (o índice único `(memory_id, guest_id)` exige
  isso para curtir de novo). A coluna fica sempre nula. Mantida para seguir o formato das outras tabelas.
- `downloadMostLikedMemories.service.ts` (`rankedEntryName`): a posição vem do índice na lista. Se uma foto curtida não
  tiver arquivo, o zip pula um número (`01_`, `03_`). Raro, sem impacto.
- `MemoryLikeBar` e o rodapé do painel usam `bg-black/50`, mesma convenção dos botões do `MemoryModal` sobre o fundo
  escuro. Funciona nos dois temas porque o fundo do modal é sempre escuro.

### ✅ OK

- **Migration**: só a feature. Duas colunas `NOT NULL` com `DEFAULT` (`event.likes_enabled false`, `memory.like_count
  0`), tabela nova `memory_like` com índice único e duas FKs `ON DELETE CASCADE`. Nenhum índice do drift conhecido
  (`event.prisma`, `billing.prisma`). Aditiva, segura para o `migrate deploy` automático. Nenhuma migration existente foi
  editada.
- **Guards e posse**: curtir e descurtir com `JwtEventAuthGuard`; a foto precisa ser do evento do token e visível, senão
  404 (`likeMemory.service.ts`, `unlikeMemory.service.ts`). Download com `JwtAuthGuard` e checagem de dono ou admin,
  evento alheio em 404 (`downloadMostLikedMemories.service.ts`). O `guestId` vem da sessão do token, nunca do body.
- **Contador**: incremento atômico (`incrementLikeCount`) só quando a linha foi criada ou removida nesta chamada;
  `createMany` com `skipDuplicates` evita abortar a transação no conflito. `toPersistence` do `MemoryMapper` não escreve
  `likeCount`, então ocultar foto não sobrescreve curtidas concorrentes. Ordem de locks (FK em `KEY SHARE`, depois
  `UPDATE` na `memory`) não gera deadlock entre curtidas simultâneas.
- **Escrita em dois repositórios** dentro de `transactionManager.run` nos controllers de curtir e descurtir.
- **Listagem**: `likedByMe` consultado só para convidado identificado e página não vazia; `toDTO` não expõe o `guestId`
  do autor; organizador sempre recebe `false` nos campos de leitor.
- **Identificação**: `identify` e `lookup` sem `EventEndAtGuard`. O `JwtEventAuthGuard` continua barrando acesso depois
  do `availableUntil` (`validateEventAccess`). Os desafios mantêm a janela própria.
- **Flag**: `likesEnabled` no `CreateEventDTO` com `@ValidatedBoolean`, herdado pelo `UpdateEventDTO`
  (`PartialType`); criação grava `true` quando o campo não vem, edição mantém o valor atual. O onboarding `criar-evento`
  não mostra o switch; o `EventForm` aparece na edição e no cadastro antigo de admin (D16 do plano).
- **Contrato API ↔ Web** no mesmo diff: `MemoryDTO`, `EventDTO`, `MemoryLikeDTO`, `like`/`unlike`/`downloadMostLiked`
  no `MemoryService`, schema Yup do evento. O cliente do convidado lê o `eventToken` do cookie a cada requisição, então
  a curtida pendente disparada logo após a identificação já sai com o token novo.
- **Frente `(event)`**: nenhuma dependência nova; `GuestIdentityForm` carregado com `next/dynamic`; animações em CSS com
  `motion-safe:`; ícone em SVG inline.
- **Comentários**: os três novos explicam um porquê (contador fora do `toPersistence`, `skipDuplicates`, toque duplo em
  touch) e o que adicionei (estado da lista após a identificação). Nenhum cita o fluxo.
- **Spec**: o corte de MVP de `specs/guest-photo-likes.md` está coberto. Divergências registradas no handoff (8 desvios
  pequenos); nenhuma contra a spec.

### 👁 Verificar no `/test`

Nada abaixo foi executado nesta revisão.

1. **Curtida pendente após "Entre para curtir"** no chip "Todas": anônimo toca no coração, se identifica com telefone
   novo, a foto fica curtida sem novo toque e a contagem sobe 1. Repetir com um telefone que já tem foto na galeria e
   conferir que, após o recarregamento, a foto própria aparece com o coração desabilitado.
2. **Mesmo fluxo no chip "Mais curtidas"**: a ordem não muda depois da identificação; tocar no coração da própria foto
   mostra o alerta "Você não pode curtir a sua própria foto" e a curtida volta atrás.
3. **Reversão isolada**: curtir a foto A, derrubar a rede (DevTools offline) e curtir a foto B. B volta atrás com
   alerta; A continua curtida.
4. **e2e de identificação** depois do `endAt` com `availableUntil` no futuro: `pnpm --filter @qinstante/api test:e2e --
   identifyEventGuest lookupEventGuest` (201 e 200).
5. **Rotas novas no HTTP**: `PUT`/`DELETE /v1/memory/:id/like` identificado (200), anônimo (400), foto de outro evento
   (404), token de organizador (401), depois do `endAt` (200). `POST /v1/event/:eventId/memory/most-liked/download` com
   outro organizador (404), sem curtidas (400), com curtidas (`Content-Disposition` com `mais-curtidas.zip`, entradas
   `01_`, `02_`…, no máximo 25, sem ocultas).
6. **Ocultar preserva `like_count`**: curtir, ocultar e mostrar pelo painel (`PUT /v1/memory/bulk`) e conferir o valor
   no banco.
7. **Concorrência no Postgres real**: cinco convidados curtindo em paralelo deixam `like_count = 5`; o mesmo convidado
   curtindo duas vezes deixa 1.
8. **Modais sobrepostos** no celular: modal de identificação por cima do `MemoryModal`; `Esc` fecha os dois (o
   `MemoryModal` escuta `keydown` no documento).
9. **Toque duplo**: toque simples não curte; dois toques em até 300 ms e 30 px curtem e mostram o coração; toque no
   botão de download da Polaroid não conta; zoom do navegador não interfere.
10. **Painel**: pílula no tile, alternância "Mais recentes"/"Mais curtidas", botão "Baixar mais curtidas" desabilitado
    com a dica "Ainda não há fotos curtidas" (tooltip no `<span>` em volta do botão), switch "Curtidas" no `EventForm`,
    flag desligada escondendo tudo nas duas frentes, evento antigo sem curtidas.
11. **Visual**: claro, escuro e 375 px nas duas frentes; `prefers-reduced-motion` desliga o pulo e o coração animado.

## Correções aplicadas

| Arquivo | O que mudou |
|---|---|
| `apps/web/src/shared/hooks/useToggleMemoryLike.ts` | `onError` desfaz só a foto que falhou (antes restaurava o snapshot de todas as listas); `toggleLike` aceita `onSettled` opcional. |
| `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx` | Depois da identificação, recarrega a lista nos chips ao vivo (após a curtida pendente terminar); o chip "Mais curtidas" segue congelado. |

Antes e depois do `onError`:

```ts
// antes: restaura todas as listas ao estado anterior a esta curtida
context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));

// depois: desfaz só esta foto, se ela ainda estiver com o valor otimista
patchMemory(pages, memory.id, current =>
    current.likedByMe === liking
        ? { ...current, likedByMe: memory.likedByMe, likeCount: Math.max(0, current.likeCount + (liking ? -1 : 1)) }
        : current,
);
```

## Raio de impacto

- `MemoryDTO` ganha `likeCount`, `likedByMe` e `isMine` em todas as rotas que o devolvem. Consumidores: galeria do
  convidado (`fotos/page.tsx`, `GuestPhotoGrid`), painel (`detalhes/page.tsx`, `PhotoItem`, `MemoryModal`), telão
  `apresentar` (ignora os campos). Campos só adicionados, nada removido: a Web publicada antes da API continua
  funcionando.
- `EventDTO.likesEnabled`: `EventForm`, `cadastrar`, `editar` (o `form.reset({...event})` já traz o campo),
  `GalleryFilters`, `GuestPhotoGrid`, `fotos/page.tsx`, `detalhes/page.tsx`.
- `DownloadMemoriesService.handleMultipleMemories` ganhou um terceiro parâmetro opcional; a rota antiga
  `/memory/download` mantém `memories.zip` e o nome `<id>_<arquivo>` (coberto no spec).
- `identify`/`lookup`: o 403 depois do `endAt` some. A Web não reagia a esse status de forma específica.
- Migration: ver "✅ OK".

## Lacunas de teste

| Lacuna (handoff) | Veredito |
|---|---|
| E2E de `likeMemory`/`unlikeMemory` (unicidade, contador concorrente, guard) | aberta, para o `/test` |
| E2E de `downloadMostLikedMemories` (401, 404, 400, cabeçalho do zip com S3 mockado) | aberta |
| Casos novos de `listMemories` no e2e (`orderBy=likeCount` com desempate, flags por sessão, `guestId` fora) | aberta; a parte de regra está no unit |
| `updateMemory` preservando o contador no HTTP | aberta; a garantia de mapper está no `memory.mapper.spec.ts` |
| e2e de identificação ajustados e não executados | aberta |
| Web sem suíte | fora de escopo; coberta pelo `agent-browser` no `/test` |

Os unitários dos use cases novos cobrem sucesso e cada `throw` (`likeMemory` 9, `unlikeMemory` 8,
`downloadMostLikedMemories` 6), conferido na leitura.

## Decisões em aberto

- **Nome da branch**: `claude/cool-cannon-glq55u` não passa no padrão. Recomendação: abrir a PR a partir de
  `repo/feat/guest-photo-likes` (renomear antes do push ou criar a branch a partir desta).
- **Foto própria no chip "Mais curtidas" logo após a identificação**: fica com o alerta da API e a reversão. Corrigir de
  vez exigiria uma rota que devolva as fotos curtidas e as próprias por ids, ou descongelar o chip. Recomendação: manter.
- **Histórico de migrations não recria o banco do zero** (achado do `/develop`): fora do escopo, vale um item no backlog.

## Lint e typecheck

| App | Comando | Resultado |
|---|---|---|
| API | `pnpm --filter @qinstante/api lint` | 0 problemas |
| API | `pnpm --filter @qinstante/api typecheck` | sem erros |
| API | `pnpm --filter @qinstante/api test` | 61 suítes, 401 testes passando |
| Web | `pnpm --filter @qinstante/web lint` | 0 erros, 2 warnings antigos (`paginationTable`, `useQueryParams`) |
| Web | `pnpm --filter @qinstante/web typecheck` | sem erros |

Gates rodados depois das correções, sem `--force`.

## Plano de commits

O índice já tem os 5 renames de `specs/`. Para que eles não entrem nos commits de código, cada commit deve ser feito com
`git add <arquivos>` seguido de `git commit -m "<mensagem>" -- <arquivos>` (o `--` com caminhos commita só eles), ou os
renames devem sair do índice antes e voltar no commit `docs(specs)`. Conferir `git show --stat --oneline HEAD` depois de
cada commit. Caminhos da API relativos a `apps/api/src/module/event/`, da Web a `apps/web/src/`.

1. `feat(api): add memory likes schema and migration`
   - `apps/api/prisma/schema/event.prisma`, `apps/api/prisma/schema/memory.prisma`,
     `apps/api/prisma/migrations/20261215233000_memory_likes/migration.sql`
2. `feat(api): add likesEnabled flag to event create and update`
   - `domain/event/event.ts`, `dto/event.dto.ts`, `mappers/event.mapper.ts`,
     `useCases/event/createEvent/dto/createEvent.dto.ts`, `useCases/event/createEvent/createEvent.service.ts`,
     `useCases/event/createEvent/createEvent.service.spec.ts`, `useCases/event/updateEvent/updateEvent.service.ts`,
     `useCases/event/updateEvent/updateEvent.service.spec.ts`
3. `feat(api): add memory like domain, repository and mapper`
   - `domain/memory/memory.ts`, `domain/memoryLike/memoryLike.ts`, `dto/memory.dto.ts`, `dto/memoryLike.dto.ts`,
     `mappers/memory.mapper.ts`, `mappers/memory.mapper.spec.ts`, `mappers/memoryLike.mapper.ts`,
     `repositories/memory.repository.interface.ts`, `repositories/memoryLike.repository.interface.ts`,
     `repositories/implementations/memory.repository.ts`, `repositories/implementations/memoryLike.repository.ts`,
     `repositories/implementations/factories/event.repository.module.ts`,
     `repositories/tests/repositories/fakeMemory.repository.ts`,
     `repositories/tests/repositories/fakeMemoryLike.repository.ts`, `repositories/tests/entities/fakeMemoryLike.ts`
4. `feat(api): return like count and viewer flags in memory listing`
   - `useCases/memory/listMemories/listMemories.controller.ts`, `useCases/memory/listMemories/listMemories.service.ts`,
     `useCases/memory/listMemories/listMemories.service.spec.ts`
5. `feat(api): add like and unlike memory endpoints`
   - `useCases/memory/likeMemory/` (pasta inteira), `useCases/memory/unlikeMemory/` (pasta inteira)
6. `feat(api): add most liked memories download`
   - `useCases/memory/downloadMemories/downloadMemories.service.ts`,
     `useCases/memory/downloadMemories/downloadMemories.service.spec.ts`,
     `useCases/memory/downloadMostLikedMemories/` (pasta inteira), `useCases/memory/memory.module.ts` (registra também
     os módulos do commit 5)
7. `feat(api): allow guest identification until event access expires`
   - `useCases/eventGuest/identifyEventGuest/identifyEventGuest.controller.ts`,
     `useCases/eventGuest/identifyEventGuest/identifyEventGuest.controller.e2e-spec.ts`,
     `useCases/eventGuest/lookupEventGuest/lookupEventGuest.controller.ts`,
     `useCases/eventGuest/lookupEventGuest/lookupEventGuest.controller.e2e-spec.ts`
8. `feat(web): add memory like types, service and hooks`
   - `shared/types/dtos/memory/memory.ts`, `shared/types/dtos/event/event.ts`, `lib/services/memory/types.ts`,
     `lib/services/memory/service.ts`, `lib/services/event/types.ts`, `lib/services/event/schema.ts`,
     `shared/hooks/useToggleMemoryLike.ts`, `shared/hooks/useHasLikedMemories.ts`, `shared/hooks/index.ts`,
     `shared/hooks/useMemoryCrud.ts`, `shared/utils/helpers/formatLikes.ts`,
     `app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(hooks)/useInfiniteMemoryQuery.ts`
9. `feat(web): add photo likes to guest gallery`
   - `shared/components/common/HeartIcon/index.tsx`, `shared/components/common/LikeCountPill/index.tsx`,
     `app/globals.css`, `app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(components)/MemoryModal/index.tsx`,
     `app/(event)/(private)/evento/[slug]/(components)/GalleryFilters/index.tsx`,
     `app/(event)/(private)/evento/[slug]/(components)/GuestIdentityForm/index.tsx`,
     `app/(event)/(private)/evento/[slug]/(components)/GuestPhotoGrid/index.tsx`,
     `app/(event)/(private)/evento/[slug]/(components)/MemoryLikeBar/index.tsx`,
     `app/(event)/(private)/evento/[slug]/(components)/LikeBurst/index.tsx`,
     `app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx`
10. `feat(web): add likes to organizer panel and event form`
    - `app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/page.tsx`,
      `.../[id]/detalhes/(components)/MemorySortToggle/index.tsx`, `.../[id]/detalhes/(components)/PhotoGrid/index.tsx`,
      `.../[id]/detalhes/(components)/PhotoItem/index.tsx`, `.../[id]/detalhes/(components)/ActionBar/index.tsx`,
      `app/(painel)/(private)/painel/(pages)/eventos/(components)/EventForm/index.tsx`,
      `app/(painel)/(private)/painel/(pages)/eventos/(pages)/cadastrar/page.tsx`
11. `docs(repo): cover like entry point in privacy policy checklist`
    - `docs/PRE-PRODUCTION.md`
12. `docs(specs): audit backlog and start guest-photo-likes`
    - os 5 renames já no índice e as edições não preparadas deles: `docs/features/event-memory-ownership-checks/spec.md`,
      `docs/features/guest-challenges-ranking/spec.md`, `docs/features/guest-event-redesign/spec.md`,
      `docs/features/guest-identity/spec.md`, `docs/features/web-seo-baseline/spec.md` (e as origens apagadas em
      `specs/`); `specs/BACKLOG.md`, `specs/design-tokens-contrast.md`, `specs/guest-photo-likes.md`,
      `specs/research/api-authorization-and-webhooks.md`, `specs/trial-event-and-passwordless-auth.md`
13. `docs(features): guest-photo-likes`
    - `docs/features/guest-photo-likes/` (pasta inteira). Varredura de segredo feita: só aparecem as palavras "token" e
      "event-token" em prosa, sem valor.

Commits realizados, na branch `claude/cool-cannon-glq55u`:

- `a3d42ef` feat(api): add memory likes schema and migration
- `0f83f9d` feat(api): add likesEnabled flag to event create and update
- `d7f92b1` feat(api): add memory like domain, repository and mapper
- `39274ab` feat(api): return like count and viewer flags in memory listing
- `aa09445` feat(api): add like and unlike memory endpoints
- `6085c25` feat(api): add most liked memories download
- `19c7332` feat(api): allow guest identification until event access expires
- `33fd5de` feat(web): add memory like types, service and hooks
- `ebe3b7c` feat(web): add photo likes to guest gallery
- `c14a5d4` feat(web): add likes to organizer panel and event form
- `fa804aa` docs(repo): cover like entry point in privacy policy checklist
- `7a90f2e` docs(specs): audit backlog and start guest-photo-likes
- o commit `docs(features): guest-photo-likes`, com esta pasta

PR sugerida: `feat(repo): add photo likes to guest gallery and organizer panel`, para a `main`, com o check `CI ok`
verde antes do merge. O merge publica a API com a migration aplicada no start do container.
