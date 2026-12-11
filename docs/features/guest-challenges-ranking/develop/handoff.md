# Handoff do `/develop` — guest-challenges-ranking

`/develop` autônomo em 2026-12-10, no worktree `/home/user/qinstante-guest`, branch
`api/feat/guest-challenges-ranking`. Nada commitado. As decisões D1–D19 do plano foram seguidas; os desvios
estão abaixo, cada um com o motivo.

## Blueprint → arquivos

Caminhos da API relativos a `apps/api/src/module/event/`; da Web, a `apps/web/src/`.

### `apps/api`

| Item | Arquivos |
|---|---|
| 1. Schema + migration | `apps/api/prisma/schema/event.prisma` (colunas no `EventModel`, `ChallengeModel`, `GuestChallengeQueueModel`, relações em `EventModel` e `EventGuestModel`), `apps/api/prisma/schema/memory.prisma` (`challengeId` + relação `SetNull`), `apps/api/prisma/migrations/20261210185029_challenges/migration.sql` |
| 2. Domínio | `domain/challenge/{challenge.ts, challenge.consts.ts, guestChallengeQueueItem.ts, challenge.spec.ts}`, `domain/challenge/services/{rankChallengeGuests.ts, shuffle.ts}` + specs; `domain/event/event.ts` (`challengesEnabled`, `challengePrize`, `challengeWindow`, tipo `ChallengeWindowState`) + `event.spec.ts`; `domain/eventGuest/guestName.ts` (`publicName`) + spec; `domain/memory/memory.ts` (`challengeId`) |
| 3. Repositórios, mappers, DTOs | `repositories/{challenge,guestChallengeQueue}.repository.interface.ts`, `repositories/implementations/{challenge,guestChallengeQueue}.repository.ts`, `repositories/memory.repository.interface.ts` + implementação (`findCompletedChallengeIds`, `listChallengeCompletions`), `repositories/eventGuest.repository.interface.ts` + implementação (`listByEvent`), `repositories/implementations/factories/event.repository.module.ts`, fakes em `repositories/tests/repositories/` e `repositories/tests/entities/` (`fakeChallenge`, `fakeGuestChallengeQueueItem`, `fakeMemory`), `mappers/{challenge,guestChallengeQueueItem}.mapper.ts`, `mappers/event.mapper.ts`, `mappers/memory.mapper.ts`, `dto/{challenge,challengeRanking}.dto.ts`, `dto/event.dto.ts` |
| 4. Semente + evento | `useCases/challenge/seedDefaultChallenges/` (service, module, spec); `useCases/event/createEvent/` (DTO, service, module, spec, e2e); `useCases/event/updateEvent/` (service, module, spec) |
| 5. CRUD do organizador | `useCases/challenge/{listChallenges, createChallenge, updateChallenge, deleteChallenge, updateChallengePrize}/` (controller, service, error, module, `dto/`, `.service.spec.ts`), `useCases/challenge/challenge.module.ts`, `useCases/eventApplication.module.ts` |
| 6. Convidado | `useCases/challenge/{findCurrentChallenge, skipChallenge}/` (+ `findCurrentChallenge.controller.e2e-spec.ts`, que cobre também o `skip`) |
| 7. `createMemory` | `useCases/memory/createMemory/` (DTO, service, module, spec, e2e) |
| 8. Rankings | `useCases/challenge/{getGuestChallengeRanking, getOrganizerChallengeRanking}/` (+ `getGuestChallengeRanking.controller.e2e-spec.ts`, que cobre também a rota do organizador) |

### `apps/web`

| Item | Arquivos |
|---|---|
| 1. Tipos | `shared/types/dtos/event/event.ts`, `shared/types/dtos/event/challenge.ts` + `index.ts`, `lib/services/event/types.ts`, `lib/services/memory/types.ts` |
| 2. Services | `lib/services/challenge/{service.ts, types.ts, schema.ts, index.ts}`, `lib/services/index.ts`, `lib/clients/client.ts`, `lib/clients/event.ts`, `lib/services/eventGuest/service.ts` (`disqualify`), `lib/services/event/schema.ts` |
| 3. Hooks | `shared/hooks/{useChallengeCrud, useOrganizerChallengeRanking, useCurrentChallenge, useGuestChallengeRanking}.ts` + `index.ts` |
| 4. Store | `shared/store/useMemory.ts` (`challenge`, `setChallenge`; `setImage` e `completeUpload` zeram) |
| 5. Painel | `eventos/(components)/EventForm/index.tsx`, `eventos/(pages)/cadastrar/page.tsx`, `eventos/(components)/EventCard/index.tsx`, `eventos/(pages)/[id]/desafios/` (`page.tsx`, `ChallengePrizeForm`, `ChallengeList`, `ChallengeFormModal`, `ChallengeRanking`), `(onboarding)/criar-evento/page.tsx`, `(onboarding)/criar-evento/(components)/GuestPreview.tsx` |
| 6. Convidado | `evento/[slug]/(components)/{CameraButton, GuestChallenges, ChallengeCard, RankingButton, RankingModal, MemoryPreview}/index.tsx`, `evento/[slug]/(pages)/page.tsx`, `evento/[slug]/(pages)/fotos/page.tsx` |

### Docs

- `docs/PRE-PRODUCTION.md`, item 9: título e texto passam a cobrir as duas FKs em `memory`
  (`memory_guest_id_fkey` e `memory_challenge_id_fkey`), com o mesmo plano B e a consulta de verificação
  para as duas.

## Migration

`apps/api/prisma/migrations/20261210185029_challenges/migration.sql`. Gerada com `prisma migrate diff
--from-migrations prisma/migrations --to-schema-datamodel prisma --shadow-database-url <banco vazio criado e
apagado só para isso> --script`. O diff trouxe os três índices de drift já conhecidos
(`event_payment_id_key`, `event_slug_unique_active` sem `WHERE`, `plan_type_key`), que tirei. O resto é o
SQL da §2.6 do plano, instrução por instrução:

- `event`: `challenge_prize TEXT` (nula) e `challenges_enabled BOOLEAN NOT NULL DEFAULT false`;
- `memory`: `challenge_id UUID` (nula, sem índice);
- `CREATE TABLE challenge` e `guest_challenge_queue`, índice `challenge_event_id_idx` e único
  `guest_challenge_queue_guest_id_challenge_id_key`;
- FKs: `challenge.event_id → event` (`RESTRICT`), `guest_challenge_queue.guest_id → event_guest` e
  `.challenge_id → challenge` (`CASCADE`), `memory.challenge_id → challenge` (`SET NULL`).

Aditiva, sem backfill. Aplicada só no banco local deste worktree (`qinstante_guest`, :5438) com
`pnpm db:migrate`; `_prisma_migrations` lista `20261210185029_challenges` e `\d challenge` mostra a tabela
com o índice e as duas FKs que a referenciam.

## Contrato

| Rota | Guard | Entrada | Saída (`data`) |
|---|---|---|---|
| `POST /v1/event` | `JwtAuthGuard` | + `challengesEnabled?` (ausente = `true`) | `EventDTO` + `challengesEnabled`, `challengePrize` |
| `PUT /v1/event/:id` | `JwtAuthGuard` | + `challengesEnabled?` (ausente = mantém) | `{ id }` |
| `GET /v1/event/:eventId/challenge` | `JwtAuthGuard` | — | `ChallengeDTO[]` |
| `POST /v1/event/:eventId/challenge` | `JwtAuthGuard` | `{ title }` | `ChallengeDTO` |
| `PUT /v1/event/:eventId/challenge/:id` | `JwtAuthGuard` | `{ title }` | `{ id }` |
| `DELETE /v1/event/:eventId/challenge/:id` | `JwtAuthGuard` | — | 204 |
| `PUT /v1/event/:eventId/challenge-prize` | `JwtAuthGuard` | `{ prize: string \| null }` | `{ id }` do evento |
| `GET /v1/event/:eventId/challenge-ranking` | `JwtAuthGuard` | — | `OrganizerChallengeRankingDTO` |
| `GET /v1/challenge/current` | `JwtEventAuthGuard` | — | `CurrentChallengeDTO` |
| `POST /v1/challenge/:id/skip` | `JwtEventAuthGuard` + `EventEndAtGuard` | — | `CurrentChallengeDTO` (o próximo), 200 |
| `GET /v1/challenge/ranking` | `JwtEventAuthGuard` | — | `GuestChallengeRankingDTO` |
| `POST /v1/memory` | iguais | + `challengeId?` (UUID) | `MemoryDTO` sem mudança |

Formas dos DTOs iguais à §3.2 do plano. `EventDTO` ganhou dois campos e chega também ao convidado pelo
`sign-in-by-token` e pelo `GET /event/guest/:id`, que é de onde a Web lê a flag.

Consumidores na Web: `ChallengeService` (registrado nos dois clients) → `useChallengeCrud`,
`useOrganizerChallengeRanking` (página `desafios`), `useCurrentChallenge` (`ChallengeCard`),
`useGuestChallengeRanking` (`RankingModal`). `EventGuestService.disqualify` ganhou o primeiro consumidor, a
tabela do ranking do organizador. `CreateMemoryRequest.challengeId` sai da tela de envio.

## Erros novos

| Classe | Base | Status | Mensagem |
|---|---|---|---|
| `<Ação>Errors.EventNotFound` (listChallenges, createChallenge, updateChallenge, deleteChallenge, updateChallengePrize, getOrganizerChallengeRanking) | `NotFound` | 404 | `Evento não encontrado` |
| `UpdateChallengeErrors.ChallengeNotFound`, `DeleteChallengeErrors.ChallengeNotFound`, `SkipChallengeErrors.ChallengeNotFound` | `NotFound` | 404 | `Desafio não encontrado` |
| `Challenge.create` / `rename` | `InvalidParam` | 400 | `O desafio deve ter de 3 a 120 caracteres.` |
| `CreateChallengeErrors.LimitReached` | `InvalidParam` | 400 | `Cada evento pode ter no máximo 50 desafios.` |
| `UpdateChallengePrizeDTO` (pipe) | — | 400 | `O prêmio pode ter no máximo 280 caracteres.` |
| `SkipChallengeErrors.NotActive` | `InvalidParam` | 400 | `Os desafios não estão disponíveis agora.` |
| `SkipChallengeErrors.GuestNotIdentified` | `InvalidParam` | 400 | `Informe seu nome e telefone para participar dos desafios.` |

A Web só mostra a `message` no `errorAlert`. O "Pular" mantém o desafio atual na tela quando falha.

## Desvios do plano

1. **Sem `migration:create`.** Mesmo motivo da `guest-identity`: `prisma migrate dev` não roda sem TTY. O SQL
   veio do `migrate diff` contra um banco vazio e passou pelo corte do drift.
2. **e2e do `skip` e do ranking do organizador dentro de outros arquivos.** O plano listava só
   `findCurrentChallenge.controller.e2e-spec.ts` e `getGuestChallengeRanking.controller.e2e-spec.ts`. O
   `skip` (posição no banco, 403 depois do `endAt`, 400 para anônimo) ficou no primeiro, e duas chamadas ao
   `GET /v1/event/:eventId/challenge-ranking` (ordem com desclassificado e telefone do pódio; 404 para outro
   organizador) ficaram no segundo. Elas usam o mesmo cenário do Postgres e provam o filtro
   `includeDisqualified` na consulta real, que o unitário não alcança.
3. **`ChallengeWindowState` mora em `domain/event/event.ts`**, não no DTO. O `challengeWindow()` da entidade
   devolve esse tipo e o domínio não deve importar DTO.
4. **Switch com texto visível, não `helperText`.** O `Switch` de `form/` mostra o `helperText` só como
   tooltip, que não abre no toque do celular. No `EventForm` e no `criar-evento` o texto explicativo vai
   num parágrafo abaixo do switch, dentro de um bloco com borda (`border-gray-200` / `dark:border-white/15`).
5. **Prêmio no ranking do convidado e do organizador usa `||`**, não `??`: string vazia gravada por fora
   também vira `null`.
6. **`challengeId` só entra no `mutate` quando há desafio.** O `formDataFromObject` transforma `undefined` em
   string vazia, e `''` não passa pelo `@IsOptional` + `@ValidatedUUID` da API (seria 400 em toda foto
   comum). A tela de envio espalha `...(challenge && { challengeId })`.
7. **`RankingButton` na galeria leva fundo próprio** (`bg-snow-white` / `dark:bg-matte-black`) porque o `Box`
   secundário da galeria é `champagne`, e a borda dourada sozinha some nesse fundo.

## Decisões em aberto e pendências

- As cinco perguntas do plano continuam em aberto (ocultar depois do fim, foto pela galeria, apagar o
  telefone a pedido, teto de 50, métrica de sucesso). Segui as recomendações.
- `UpdateMemoryDTO` estende `PartialType(CreateMemoryDTO)`, então o `PUT /v1/memory/:id` passa a aceitar
  `challengeId` no corpo. O `updateMemory.service` ignora o campo (o vínculo não muda), mas ele aparece no
  Swagger dessa rota. Não mexi para não refatorar fora da tarefa; vale um `OmitType` no `/review` se o
  revisor achar que confunde.
- A flag que a frente do convidado lê vem do `EventDTO` carregado no login do convidado. Se o organizador
  desligar os desafios no meio da festa, o cartão some na próxima resposta do `current` (`enabled: false`),
  mas o botão "Ver ranking" da galeria continua até o convidado recarregar; o modal então mostra "Os
  desafios estão desligados.". O fluxo 13 do plano espera que o botão suma; com isso fica para recarga.
- O `EventCard` no modo `detailed` (só ícones de QR e editar) não ganhou atalho para "Desafios". A ação está
  no menu do modo de lista, como o plano pede.
- Pendência externa: item 9 do `docs/PRE-PRODUCTION.md` (tamanho de `memory` antes do merge).

## Validação

| App | Comando | Resultado |
|---|---|---|
| API | `pnpm --filter @qinstante/api lint` | 0 erros |
| API | `pnpm --filter @qinstante/api typecheck` | ok |
| API | `pnpm --filter @qinstante/api test` | 54 suítes, 333 testes, todos passando |
| API | `pnpm --filter @qinstante/api test:e2e` | 29 suítes, 114 testes, todos passando |
| Web | `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos já existentes (`paginationTable`, `useQueryParams`) |
| Web | `pnpm --filter @qinstante/web typecheck` | ok |

O que os testes provam (os nomes estão nos `it`):

- `getGuestChallengeRanking.controller.e2e-spec.ts`: no Postgres real, duas fotos do mesmo desafio valem 1,
  foto oculta, foto apagada, desafio removido e foto anônima não contam, desclassificado fica fora; a
  resposta é exatamente `top: [Ana S. 2, Bruno 1]`, `me: { position: 2, points: 1 }`, sem `phone`, sem
  `guestId`, dentro de `{ data }`; 401 sem token. `PUT /v1/memory/:id` com `hidden=true` derruba o ponto e
  mantém `memory.challenge_id`; com `hidden=false` o ponto volta. Anônimo e desclassificado recebem
  `me: null`. Rota do organizador: ordem classificados → desclassificado (3 pontos, `position: null`),
  telefone só no pódio; 404 para outro organizador.
- `findCurrentChallenge.controller.e2e-spec.ts`: dois `GET current` em paralelo na primeira visita gravam
  uma linha por desafio (5 linhas, 5 ids distintos); depois do `endAt`, `state: 'finished'` e
  `challenge: null`; o `skip` grava `position` maior que todas as outras e devolve outro desafio; 403 depois
  do `endAt`; 400 com a mensagem de identificação para token anônimo.
- `createMemory.controller.e2e-spec.ts` (S3 mockado): token identificado + desafio do evento grava
  `memory.challenge_id` e a resposta não expõe `challengeId`; desafio de outro evento grava `NULL` e
  responde 201; `challengeId` que não é UUID dá 400.
- `createEvent.controller.e2e-spec.ts`: evento novo responde `challengesEnabled: true`,
  `challengePrize: null` e tem os 10 títulos padrão em `challenge`, na ordem da lista; com
  `challengesEnabled=false` grava `false` e nenhum desafio.
- Unitários cobrem posse (dono, admin, outro organizador → 404), `ChallengeNotFound` por evento, limite de
  50, prêmio vazio/`null`/ausente → `null`, semear só na primeira vez (inclusive com removidos), ligar na
  edição semeia e edição sem a flag preserva flag e prêmio, fila sorteada inteira na primeira visita, desafio
  novo depois do maior `position`, cumpridos pulados, removido ignorado, `createMemory` sem vínculo em cada
  caso inválido, `publicName` com acento ("Ana Évora" → "Ana É.").
- Smoke: API subida na porta 4100 e derrubada pelo PGID. `/docs-json` lista as sete rotas novas.
  `sign-in-by-token` com o acesso de QA `22222222-…-0001` devolve `challengesEnabled: false` (evento anterior
  à migration); com esse token, `GET /v1/challenge/current` e `/ranking` respondem `enabled: false` sem
  dados do jogo; sem token, 401.

## A verificar no `/test`

Nada da Web foi aberto no browser. Sem instrumento, então tudo isto fica para o QA, em 375 px, claro e
escuro:

- Switch "Desafios e ranking para os convidados" no `cadastrar` (vem ligado), no `editar` (reflete o
  evento) e no passo "Personalizar" do `criar-evento`; borda do bloco visível no escuro; linha
  "Desafios: Ligados/Desligados" na revisão; cartão "Desafio: …" na `GuestPreview` ao ligar e desligar.
- Página `desafios` (menu do evento → "Desafios"): alerta de desafios desligados com link, formulário do
  prêmio, lista com contador "N de 50", modal de criar/editar com erro do Yup (2 caracteres), popconfirm de
  remover, tabela do ranking com selo "Desclassificado" e botão "Desclassificar/Readmitir". A tabela é antd
  com `scroll.x = 560`: conferir rolagem horizontal no celular e contraste das linhas no escuro.
- `ChallengeCard` em cada estado: carregando (bloco `animate-pulse`), `not_started` ("Os desafios começam em
  …"), ativo ("Desafio N de M", "Tirar a foto do desafio", "Pular"), todos cumpridos, sem desafios.
- Foto pelo cartão mostra "Foto do desafio: …" na prévia; foto pelos botões principais não mostra. O envio
  real depende de bucket S3 (🔒); o vínculo está provado no e2e.
- Duplo clique em "Pular": o botão fica `disabled` enquanto a requisição está pendente. Conferir na aba de
  rede que sai uma requisição só.
- `RankingModal`: só baixa no primeiro toque (conferir no painel de rede que o chunk não vem no carregamento
  da página), título "Ranking final" depois do fim, destaque da própria linha, "Sua posição: 14º…",
  "Você ainda não pontuou.", estado vazio, botão "Atualizar". Sem requisição periódica.
- Galeria `/fotos`: botão "Ver ranking" só com a flag ligada; contraste do botão sobre o fundo
  `champagne-dark` no escuro.
- Convidado anônimo com flag ligada vê o "Participar"; com flag desligada não vê nem cartão nem
  "Participar" (D16).
- Fluxos 1 a 13 da §8 do plano. Para pontuar sem S3, inserir `memory` com `guest_id` e `challenge_id` direto
  no banco `qinstante_guest`.

## Lacunas de teste conhecidas

- Sem e2e do CRUD do organizador e do prêmio (decisão do plano; guard de sempre e regra no unitário).
- O caminho `updateEvent` que liga a flag e semeia só tem unitário; o `createEvent` tem e2e.
- A Web não tem suíte de testes.
