# Revisão: checagem de dono nas rotas de evento e de memória

- **Escopo:** diff de `api/fix/event-memory-ownership-checks` contra `origin/main` (`cbdd9c4`), working tree
  inteiro (44 arquivos de código, 2 de docs) mais o handoff do `/develop`.
- **Modo:** `/review` autônomo. Sem perguntas ao usuário; as decisões em aberto ficam no fim.

## Branch

- `api/fix/event-memory-ownership-checks`, reutilizada. Já existe no remoto
  (`origin/api/fix/event-memory-ownership-checks`), com um commit acima da `main` (`cbdd9c4 docs(specs): ...`).
- Regex do padrão `<project>/<type>/<title>`: **passou** (`branch OK`). Não houve renomeação.

## Relatório

### 🔴 Bloqueante

Nenhum.

### 🟡 Atenção

- `apps/api/src/module/event/useCases/event/updateEvent/updateEvent.controller.ts:40` (fora do diff, mas o
  diff mudou o que chega até ela): para o admin, `userId = body.userId || user.id.toValue()`. Antes desta
  branch, um `userId=''` vindo do admin parava em 400. Com o `@Transform` novo em `updateEvent.dto.ts`, o
  vazio vira `undefined` e a linha 40 troca o dono do evento para o próprio admin, sem aviso. A tela não
  manda `userId` vazio para o admin (o select vem preenchido com o dono e a página só envia `userId` quando
  há valor), então o caminho fica restrito a chamada direta à API por um admin. Não corrigi porque muda o
  comportamento do admin; está em "Decisões em aberto".
- `apps/api/src/shared/decorators/getRequester.decorator.ts:6-9`: `Requester` tem `user` e `event` opcionais
  ao mesmo tempo, então o tipo aceita `{}` e `{ user, event }`. Hoje os dois controllers que usam o decorator
  tratam com `?.` e o guard garante um dos dois. Para as specs de convidado que vão reaproveitar o
  decorator, uma união discriminada obrigaria cada controller a tratar os dois casos. Ficou como sugestão,
  sem mudança.

### 🟢 Sugestão / nit

- `listMemories.controller.ts:27-32` e `downloadMemories.controller.ts:22-27` repetem a mesma tradução de
  `Requester` para `userId`/`isAdmin`/`guestEventId`. Com o terceiro consumidor (specs `guest-identity` e
  `guest-challenges-ranking`), vale extrair um helper em `src/shared/decorators`. Duas cópias ainda não
  justificam.
- `updateBulkMemory.service.ts:35` confere o dono de todas as memórias e depois `updateMemory.service.ts:33`
  confere de novo, uma consulta de evento por memória (até 30). A redundância é barata e mantém o
  `updateMemory` seguro quando chamado sozinho.
- `findEventByIdForGuest.controller.e2e-spec.ts`: o unitário já prova a regra e o guard da rota não mudou.
  O handoff registra que o e2e entrou porque ficou barato. Não remove nada; fica como observação para a §6
  do checklist.

### ✅ OK

- **Guard dual** (`shared/guards/jwtUserOrEventAuth.guard.ts`): `authorization` tem precedência, header
  inválido não cai para o `event-token` (D11) e a ausência dos dois responde 401 `Autenticação necessária`
  pelo filtro. Instanciar `JwtAuthGuard`/`JwtEventAuthGuard` com `new` funciona porque as estratégias do
  passport são registradas por nome no módulo e o `AuthGuard` aceita opções vazias.
- **`@GetRequester()`**: o desvio do handoff procede. `JwtEventAuthGuard.handleRequest`
  (`jwtEventAuth.guard.ts:16-28`) grava o `Event` em `request.event` e devolve o mesmo `Event`, que o
  passport também põe em `request.user`. Decidir por `request.event` é o único critério confiável; o
  comentário no decorator explica o porquê sem citar o fluxo. Nenhum controller com `JwtEventAuthGuard` usa
  `@GetUser()` hoje (conferido com `rg`).
- **Dono do recurso** em todas as rotas do corte, 404 para recurso alheio, admin isento: `findEventById`,
  `deleteEvent` (dono conferido antes do status "em andamento"), `updateEventConfig` (evento conferido antes
  da config, sem revelar se a config existe), `findEventByIdForGuest` (id da URL tem de ser o do token),
  `findMemoryById`, `updateMemory`, `updateBulkMemory` (tudo conferido antes do primeiro update, porque a
  troca de arquivo no S3 não volta no rollback), `listMemories` (convidado forçado a `hidden: false`) e
  `downloadMemories` (posse conferida antes de ler o S3; convidado só baixa visível do próprio evento).
- Campos preenchidos pelo servidor (`userId`, `isAdmin`, `guestEventId`) têm `@ApiHideProperty()` e nenhum
  decorator de validação, então o `whitelist: true` de `@ValidatedBody/Query` (`validatedRequest.decorator.ts:12-16`)
  descarta o que o cliente mandar. Além disso, todo controller espalha o corpo **antes** de sobrescrever
  esses campos.
- `Event.isOwnedBy` devolve `false` para `userId` vazio ou ausente (`event.ts:190-192`), com unitário.
- Erros: classe por ação em `<ação>.error.ts`, estendendo `GenericErrors.NotFound`, mensagens em pt-BR
  iguais às que já existiam. Nenhum `GenericErrors` cru sobrou nos services tocados.
- Módulos: `EventRepositoryFactory` importado onde o `IEventRepository` passou a ser injetado;
  `updateBulkMemory.module.ts` provê o `MemoryRepository` que o service novo usa.
- **Correção do 400** (`updateEvent.dto.ts:13-17` + `editar/page.tsx:30-41`): o `@Transform` converte `''`
  em `undefined` antes do `@IsOptional`, que só ignora `null`/`undefined`. A tela tira `userId` e `status`
  do spread e só os devolve quando têm valor (`userId` só para admin). As duas pontas resolvem sozinhas, o
  que cobre a janela entre o deploy da API e o da Vercel.
- **e2e que trocaram o cenário feliz** (`deleteEvent`, `updateEventConfig`, `updateMemory`,
  `downloadMemories`): antes usavam evento de outra conta no caminho feliz, o que agora é exatamente o caso
  proibido. Passaram a usar evento do usuário autenticado e mantêm as mesmas asserções. Cada um ganhou o
  caso de outra conta, que confere o 404 e que o banco ficou intacto. Nenhuma asserção foi afrouxada.
- Unitários existentes (`deleteEvent`, `updateMemory`, `updateEventConfig`, `downloadMemories`) só ganharam
  `userId`/`isAdmin` na chamada e a classe de erro específica; cobertura de cada `throw` novo presente.
- `getAuthenticatedEvent.ts` passou a assinar com `JWT_EVENT_SECRET`, que é o segredo da estratégia
  `jwt-event`. No CI os dois segredos valem `ci-secret` (`ci.yml:107-109`), por isso o erro não aparecia lá.
- Comentários: só dois, ambos explicam o porquê (`getRequester.decorator.ts:14`,
  `updateBulkMemory.service.ts:34`). Nenhuma referência ao fluxo. Sem `console`.
- Contrato API ↔ Web: nenhum campo de resposta mudou; mudaram status (tabela da §3 do plano). Consumidores
  conferidos: `useFindEventById` (painel), `EventContext.tsx:59` (chama `/event/guest/:id` com o `sub` do
  próprio token), `useInfiniteMemoryQuery` (painel com `client`/Bearer, galeria com `eventClient`/`event-token`
  via `useApi()`), `useMemoryCrud` (download e update). O proxy `[...path]/route.ts` repassa os dois headers.
- Sem migration, sem variável de ambiente nova, sem dependência nova.
- Corte da spec: entregue, com o desvio de escopo D2–D4 (três rotas a mais) registrado no plano.

### 👁 Verificar no `/test`

Afirmações do handoff que a leitura de código não confirma. Ordem por risco.

1. **Galeria do convidado continua carregando e baixando** (sustenta o corte: o `GET /memory` e o download
   passaram a exigir token). Repro: entrar como convidado por `?t=<acesso>`, abrir `/evento/<slug>/fotos`,
   conferir no DevTools que `GET /api/v1/memory?eventId=...` sai com `event-token` e responde 200 só com
   visíveis; tocar "Baixar" num Polaroid e conferir que o `POST /memory/download` não responde 401/404 (sem
   S3 local, o esperado é 400 `Nenhum arquivo encontrado para download`, não 401).
2. **Suíte e2e completa verde** (handoff: 25 suítes, 79 testes). O `/review` não roda e2e. Repro:
   `pnpm db:up && pnpm --filter @qinstante/api test:e2e`. Atenção aos e2e do guard dual em `listMemories` e
   ao caso multipart com `userId=''` em `updateEvent`.
3. **Organizador comum salva a edição do evento** (o 400 que motivou a spec). Repro: logar como dono comum,
   mudar o nome em `/painel/eventos/<id>/editar`, salvar; o `FormData` do `PUT` não traz `userId`, a
   resposta é 200 e a lista mostra o nome novo.
4. **Admin edita evento de outra conta e troca o dono.** Repro: logar como admin, abrir o editar de um evento
   de terceiro, trocar o "Usuário responsável", salvar; 200 e o evento muda de dono. Repetir sem mexer no
   select e conferir que o dono **não** muda (ver decisão 1).
5. **Painel `detalhes` e `apresentar`** listam, ocultam e baixam como antes, com o token do dono. Repro:
   abrir as duas telas de um evento próprio; ocultar uma foto em `detalhes` e conferir que some da galeria do
   convidado e continua no painel.
6. **Organizador de outra conta** recebe a tela "Evento não encontrado" em `/painel/eventos/<id-alheio>`
   (antes via o evento). Repro: dois usuários comuns, abrir a URL do evento do outro.
7. **Convidado com token expirado** na galeria: o `eventClient` limpa o cookie e redireciona em 401. Antes o
   `GET /memory` respondia sem token; agora responde 401. Repro: apagar ou adulterar o cookie `eventToken`
   com a galeria aberta e recarregar; o comportamento deve ser o mesmo das outras rotas de convidado.
8. **`curl` de produção do `PRE-PRODUCTION.md` §3**, depois do deploy (fora do alcance do `/test` local).

## Lacunas de teste

| Lacuna (handoff) | Veredito |
|---|---|
| `JwtUserOrEventAuthGuard` sem unitário; coberto pelo e2e de `listMemories` | Continua aberta, aceitável: o objeto é HTTP e o e2e cobre os quatro ramos. Não pede unitário. |
| Sem e2e de `PUT /memory/bulk` e `GET /memory/:id` | Continua aberta, aceitável: guard não mudou (`JwtAuthGuard`) e a regra está nos unitários. |
| Admin no HTTP só em `GET /event/:id` | Continua aberta. Baixo risco: o `isAdmin` é calculado da mesma forma em todos os controllers. |
| Caminho admin com `userId=''` no `PUT /event/:id` | Nova, aberta. Depende da decisão 1. |

## Correções aplicadas

- `apps/api/CLAUDE.md`: a árvore de `shared/` passou a listar `@GetRequester` e `JwtUserOrEventAuth`, e a
  seção de autorização ganhou o aviso de que, em rota de convidado, `@GetUser()` devolve um `Event` (o
  passport grava o evento em `request.user`). É o que o próximo dev precisa saber para reaproveitar o
  decorator nas specs de convidado.

Nenhuma correção de código. Lint, typecheck e unit não precisaram ser refeitos por causa dela; rodei mesmo
assim para medir.

## Decisões em aberto

1. **Admin sem `userId` no `PUT /event/:id` vira dono do evento** (`updateEvent.controller.ts:40`).
   Recomendação: para o admin, usar `body.userId` sem cair para o próprio id
   (`const userId = isAdmin ? body.userId : user.id.toValue()`); o service já mantém o dono atual quando
   `userId` vem vazio (`updateEvent.service.ts:103`). Muda o comportamento do admin, por isso não apliquei.
   Pode entrar nesta branch ou numa correção separada.
2. **Formato do `Requester`** (união discriminada) antes das specs `guest-identity` e
   `guest-challenges-ranking`. Recomendação: decidir no `/analyze` da primeira delas, junto com o helper de
   tradução.

## Gates

| Comando | Resultado |
|---|---|
| `pnpm --filter @qinstante/api lint` | 0 erros |
| `pnpm --filter @qinstante/api typecheck` | sem erros |
| `pnpm --filter @qinstante/api test` | 36 suítes, 194 testes, todos passando |
| `pnpm --filter @qinstante/web lint` | 0 erros, 2 warnings que já existiam (`paginationTable`, `useQueryParams`) |
| `pnpm --filter @qinstante/web typecheck` | sem erros |

`test:e2e` não rodou aqui (é do `/test`).

## Plano de commits

Ordem: API → Web → docs → artefatos. Mensagens em inglês.

1. `test(api): sign guest e2e tokens with the event secret`
   - `apps/api/src/shared/test/helpers/getAuthenticatedEvent.ts`
2. `fix(api): return 404 when reading an event of another account`
   - `apps/api/src/module/event/domain/event/event.ts`
   - `apps/api/src/module/event/domain/event/event.spec.ts`
   - `apps/api/src/module/event/useCases/event/findEventById/findEventById.controller.ts`
   - `apps/api/src/module/event/useCases/event/findEventById/findEventById.service.ts`
   - `apps/api/src/module/event/useCases/event/findEventById/dto/findEventById.dto.ts`
   - `apps/api/src/module/event/useCases/event/findEventById/findEventById.error.ts`
   - `apps/api/src/module/event/useCases/event/findEventById/findEventById.service.spec.ts`
   - `apps/api/src/module/event/useCases/event/findEventById/findEventById.controller.e2e-spec.ts`
3. `fix(api): return 404 when deleting an event of another account`
   - `apps/api/src/module/event/useCases/event/deleteEvent/deleteEvent.controller.ts`
   - `apps/api/src/module/event/useCases/event/deleteEvent/deleteEvent.service.ts`
   - `apps/api/src/module/event/useCases/event/deleteEvent/dto/deleteEvent.dto.ts`
   - `apps/api/src/module/event/useCases/event/deleteEvent/deleteEvent.service.spec.ts`
   - `apps/api/src/module/event/useCases/event/deleteEvent/deleteEvent.controller.e2e-spec.ts`
4. `fix(api): check event ownership when updating an event config`
   - `apps/api/src/module/event/useCases/eventConfig/updateEventConfig/dto/updateEventConfig.dto.ts`
   - `apps/api/src/module/event/useCases/eventConfig/updateEventConfig/updateEventConfig.controller.ts`
   - `apps/api/src/module/event/useCases/eventConfig/updateEventConfig/updateEventConfig.module.ts`
   - `apps/api/src/module/event/useCases/eventConfig/updateEventConfig/updateEventConfig.service.ts`
   - `apps/api/src/module/event/useCases/eventConfig/updateEventConfig/updateEventConfig.error.ts`
   - `apps/api/src/module/event/useCases/eventConfig/updateEventConfig/updateEventConfig.service.spec.ts`
   - `apps/api/src/module/event/useCases/eventConfig/updateEventConfig/updateEventConfig.controller.e2e-spec.ts`
5. `fix(api): restrict guest event lookup to the event of the token`
   - `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.controller.ts`
   - `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.service.ts`
   - `apps/api/src/module/event/useCases/event/findEventByIdForGuest/dto/findEventByIdForGuest.dto.ts`
   - `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.error.ts`
   - `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.service.spec.ts`
   - `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.controller.e2e-spec.ts`
6. `fix(api): treat an empty userId as absent when updating an event`
   - `apps/api/src/module/event/useCases/event/updateEvent/dto/updateEvent.dto.ts`
   - `apps/api/src/module/event/useCases/event/updateEvent/updateEvent.controller.e2e-spec.ts`
7. `fix(api): check memory ownership when finding a memory by id`
   - `apps/api/src/module/event/useCases/memory/findMemoryById/findMemoryById.controller.ts`
   - `apps/api/src/module/event/useCases/memory/findMemoryById/findMemoryById.module.ts`
   - `apps/api/src/module/event/useCases/memory/findMemoryById/findMemoryById.service.ts`
   - `apps/api/src/module/event/useCases/memory/findMemoryById/dto/findMemoryById.dto.ts`
   - `apps/api/src/module/event/useCases/memory/findMemoryById/findMemoryById.error.ts`
   - `apps/api/src/module/event/useCases/memory/findMemoryById/findMemoryById.service.spec.ts`
8. `fix(api): check memory ownership when updating a memory`
   - `apps/api/src/module/event/useCases/memory/updateMemory/dto/updateMemory.dto.ts`
   - `apps/api/src/module/event/useCases/memory/updateMemory/updateMemory.controller.ts`
   - `apps/api/src/module/event/useCases/memory/updateMemory/updateMemory.module.ts`
   - `apps/api/src/module/event/useCases/memory/updateMemory/updateMemory.service.ts`
   - `apps/api/src/module/event/useCases/memory/updateMemory/updateMemory.error.ts`
   - `apps/api/src/module/event/useCases/memory/updateMemory/updateMemory.service.spec.ts`
   - `apps/api/src/module/event/useCases/memory/updateMemory/updateMemory.controller.e2e-spec.ts`
9. `fix(api): check memory ownership before a bulk update`
   - `apps/api/src/module/event/useCases/memory/updateBulkMemory/dto/updateBulkMemory.dto.ts`
   - `apps/api/src/module/event/useCases/memory/updateBulkMemory/updateBulkMemory.controller.ts`
   - `apps/api/src/module/event/useCases/memory/updateBulkMemory/updateBulkMemory.module.ts`
   - `apps/api/src/module/event/useCases/memory/updateBulkMemory/updateBulkMemory.service.ts`
   - `apps/api/src/module/event/useCases/memory/updateBulkMemory/updateBulkMemory.error.ts`
   - `apps/api/src/module/event/useCases/memory/updateBulkMemory/updateBulkMemory.service.spec.ts`
10. `feat(api): add a guard that accepts an organizer or a guest token`
   - `apps/api/src/shared/guards/jwtUserOrEventAuth.guard.ts`
   - `apps/api/src/shared/decorators/getRequester.decorator.ts`
   - `apps/api/src/shared/decorators/index.ts`
11. `fix(api): require auth and ownership to list memories`
   - `apps/api/src/module/event/useCases/memory/listMemories/dto/listMemories.dto.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.controller.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.module.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.service.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.error.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.service.spec.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.controller.e2e-spec.ts`
12. `fix(api): require auth and ownership to download memories`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/dto/downloadMemories.dto.ts`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.controller.ts`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.module.ts`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.service.ts`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.error.ts`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.service.spec.ts`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.controller.e2e-spec.ts`
13. `docs(api): document the organizer-or-guest guard and GetRequester`
   - `apps/api/CLAUDE.md`
14. `fix(web): stop sending empty userId and status when editing an event`
   - `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/editar/page.tsx`
15. `docs(repo): mark memory download authentication as resolved`
   - `docs/PRE-PRODUCTION.md`
16. **Após o `/test`:** `docs(features): event-memory-ownership-checks`
   - `docs/features/event-memory-ownership-checks/` (`STATE.md`, `analyze/plan.md`, `develop/handoff.md`,
     `review/review.md` e o que o `/test` acrescentar)

Varredura de segredo em `docs/features/event-memory-ownership-checks/`: só nomes de header
(`event-token`, `JWT_EVENT_SECRET`), nenhum valor. Refazer a varredura no commit 16, por causa do que o
`/test` gravar.

PR sugerida: `fix(api): enforce ownership on event and memory routes`, para a `main`, merge com `CI ok`
verde. O merge publica a API (deploy automático) e a Web (Vercel).

### Commits realizados

(preenchido pelo orquestrador)
