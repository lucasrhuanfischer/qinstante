# Revisão — guest-challenges-ranking

`/review` autônomo em 2026-12-10, no worktree `/home/user/qinstante-guest`. Escopo: `git diff HEAD` mais os
arquivos não rastreados. O resto da branch (a `guest-identity`) já foi revisado e commitado.

## Branch

- Nome: `api/feat/guest-challenges-ranking`, reutilizada (já é a branch desta feature, base `main`).
- Regex do padrão `<project>/<type>/<title>`: passou (`branch OK`). Nada renomeado nem criado.
- `project = api` porque o slice começa na API e atravessa a Web, como a regra de commits manda.

## Resumo

Nada bloqueante. A migration é aditiva e segura para o `prisma migrate deploy` automático. A autorização
está certa nas onze rotas: as do organizador conferem o dono e respondem 404 para evento alheio (admin
isento), e as do convidado usam o evento e o `guestId` do token. O ranking do convidado não expõe
`guestId` nem telefone. Uma correção aplicada (`UpdateMemoryDTO`). Os pontos de atenção são corridas raras
sem efeito no ranking e a verificação visual, que fica para o `/test`.

## Achados

| Sev. | Arquivo:linha | Problema | Ação |
|---|---|---|---|
| 🟡 | `apps/api/src/module/event/useCases/memory/updateMemory/dto/updateMemory.dto.ts:8` | `PartialType(CreateMemoryDTO)` herdava o `challengeId` novo: o Swagger do `PUT /v1/memory/:id` passava a anunciar um campo que o service ignora | Corrigido com `OmitType(CreateMemoryDTO, ['challengeId'])`. O pipe usa `whitelist: true` sem `forbidNonWhitelisted`, então um corpo antigo com o campo continua 200 (o campo é descartado) |
| 🟡 | `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx:104` | Com a flag desligada no meio da festa, o "Ver ranking" da galeria continua até o convidado recarregar (a flag vem do `EventDTO` do login) | Mantido. O modal já trata o caso ("Os desafios estão desligados."), e esconder o botão na hora exigiria polling ou nova consulta na galeria, que a D14 descarta. Registrado em "Decisões em aberto" |
| 🟢 | `apps/api/src/module/event/useCases/challenge/findCurrentChallenge/findCurrentChallenge.service.ts:78-85` | Duas primeiras visitas em paralelo sorteiam a fila duas vezes. O índice único `(guest_id, challenge_id)` + `skipDuplicates` garante uma linha por desafio, mas as posições podem misturar os dois sorteios e repetir número | Aceito. A ordem continua estável (`position`, depois `id`) e nenhum desafio some nem duplica. O e2e cobre a contagem de linhas |
| 🟢 | `apps/api/src/module/event/repositories/implementations/guestChallengeQueue.repository.ts:45-61` | `moveToEnd` lê o `max(position)` e grava `max + 1` sem lock. Dois "Pular" do mesmo desafio em paralelo gravam a mesma posição no mesmo registro (sem efeito); dois desafios diferentes em paralelo empatam e o `id` desempata | Aceito. O "Pular" leva o `id` do desafio na URL, então o clique duplo não pula o desafio seguinte; a Web ainda desabilita o botão durante a requisição |
| 🟢 | `apps/api/src/module/event/useCases/event/updateEvent/updateEvent.service.ts:62-64` e `createChallenge.service.ts:31-35` | Dois `PUT` simultâneos ligando a flag podem semear 20 desafios; dois `POST` simultâneos com 49 desafios passam do teto de 50 | Aceito. Só o organizador dispara, a partir de um formulário com botão em `isPending`; o custo de uma trava não se paga |
| 🟢 | `apps/web/src/shared/hooks/useGuestChallengeRanking.ts:10` | A chave `[GUEST_CHALLENGE_RANKING]` não leva o `guestId`. Quem abre o modal anônimo e depois se identifica vê o `me` antigo até o refetch | Aceito. O modal refaz a busca ao reabrir (dado sempre `stale`) e o envio de foto invalida a chave |
| 🟢 | `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventCard/index.tsx:47` | O modo `detailed` do `EventCard` (só ícones) não tem atalho para "Desafios" | Mantido como o plano pede: a ação está no menu do modo lista. Registrado em "Decisões em aberto" |

### ✅ OK

- Migration `20261210185029_challenges`: só o que o schema novo pede. Os três índices de drift
  (`event_payment_id_key`, `event_slug_unique_active`, `plan_type_key`) ficaram de fora. `challenges_enabled
  BOOLEAN NOT NULL DEFAULT false` não reescreve a tabela no Postgres 11+ e deixa os eventos existentes
  desligados. `memory.challenge_id` é nula e sem índice (D13). Nenhuma migration antiga foi editada; a
  ordem depois de `20261210180838_event_guest_table` está certa (FK para `event_guest`).
- A FK `memory_challenge_id_fkey` varre `memory` com lock `SHARE ROW EXCLUSIVE`. Isso está no item 9 do
  `docs/PRE-PRODUCTION.md`, junto com a FK da `guest-identity`.
- `.prisma`, domínio, mapper (`toDomain`/`toPersistence`/`toDTO`) e DTO acompanham as colunas novas em
  `event` e `memory`.
- Dono do recurso: `listChallenges`, `createChallenge`, `updateChallenge`, `deleteChallenge`,
  `updateChallengePrize` e `getOrganizerChallengeRanking` buscam o evento e lançam `EventNotFound` (404)
  quando não é do usuário e ele não é admin. `update`/`delete` usam `findByIdAndEvent`, então desafio de
  outro evento dá 404.
- Convidado: `current`, `skip` e `ranking` leem `@GetEvent()` e `session.guestId`; nada vem da URL ou do
  corpo. `skip` tem `EventEndAtGuard`. `createMemory.resolveChallengeId` (`createMemory.service.ts:52-59`) só
  grava o vínculo com convidado identificado, flag ligada, janela ativa e desafio do evento do token
  (`findByIdAndEvent(dto.challengeId, dto.eventId)`); fora disso salva a foto sem vínculo.
- Ranking do convidado (`getGuestChallengeRanking.service.ts:43-53`): `{ position, name, points }` com
  `publicName` ("Ana S."), sem `guestId` e sem telefone. `findSelf` confere que o convidado é do evento e não
  está desclassificado.
- Ranking do organizador: telefone só com `position <= 3` entre os classificados
  (`getOrganizerChallengeRanking.service.ts:64`); desclassificado e sem pontos têm `phone: null`.
- Regra de pontuação (`memory.repository.ts:89-126`): `hidden: false`, `challenge.deletedAt: null`,
  `guest.deletedAt: null` e, no ranking do convidado, `guest.disqualifiedAt: null`. O soft delete de
  `memory` entra pelo `manager()` (o `BaseRepository` injeta `deletedAt: null` também em `groupBy`). Um
  ponto por par convidado × desafio, pelo `groupBy`. Desempate em `rankChallengeGuests.ts:31-36`: pontos
  desc, horário em que o convidado fechou a pontuação asc, `guestId` só para a ordem ser estável.
- Janela: `challengeWindow` (`event.ts:210-214`) usa o mesmo `endAt` do `EventEndAtGuard`. Depois do fim
  não entra ponto novo, mas ocultar, apagar e desclassificar continuam mexendo no ranking final (D12).
- Escrita em mais de um repositório dentro de `transactionManager.run`: `createEvent` e `updateEvent`
  (evento + semente) e os controllers do CRUD.
- Erros por `throw` de `GenericErrors`, mensagens em pt-BR, `error.ts` por ação. Comentários: dois, ambos
  com o porquê e sem citar o fluxo.
- Web: chamadas só por `ChallengeService` + `useApi()`; formulários com RHF + Yup + `HookForm*`; mutations
  com `isPending` no botão; `RankingModal` em `next/dynamic` com `ssr: false`, montado só depois do
  primeiro toque; nenhum `refetchInterval`. Copy em pt-BR.
- Desvio 6 conferido: `...(challenge && { challengeId: challenge.id })` em `(pages)/page.tsx:55` evita o
  `''` que o `formDataFromObject` geraria e o `@ValidatedUUID` recusaria.
- `setImage` zera `challenge` no store, mas o `CameraButton` chama `setImage` antes de `onImageCapture`
  (`CameraButton/index.tsx:113-122`, `162-171`), então a foto tirada pelo cartão mantém o desafio.
- Dark mode lido classe a classe nas superfícies novas: borda `border-soft-gold/40` →
  `dark:border-soft-gold-dark/50`, fundo `bg-snow-white` → `dark:bg-matte-black`, texto `text-matte-black`
  → `dark:text-snow-white`, blocos dos switches `border-gray-200` → `dark:border-white/15`, skeletons
  `bg-gray-200` → `dark:bg-white/10`. Nenhuma cor sem par `dark:`. O switch é o `AntdSwitch` com o
  `darkAlgorithm` do `ConfigProvider`.

## Correções aplicadas

- `apps/api/src/module/event/useCases/memory/updateMemory/dto/updateMemory.dto.ts`: `extends
  PartialType(OmitType(CreateMemoryDTO, ['challengeId'] as const))`, com `OmitType` importado de
  `@nestjs/swagger`. O `updateMemory.service` e o `updateBulkMemory` não leem `challengeId`; o vínculo da
  foto com o desafio não muda por edição.

## Raio de impacto

- `EventDTO` ganhou `challengesEnabled` e `challengePrize`. Chegam ao organizador e ao convidado
  (`sign-in-by-token`, `GET /event/guest/:id`). Web atualizada em `shared/types/dtos/event/event.ts`. O
  prêmio é público por natureza.
- `POST /v1/event` e `PUT /v1/event/:id` aceitam `challengesEnabled`; ausente no `POST` vira `true`, ausente
  no `PUT` mantém o valor. A Web publicada hoje não envia o campo, então evento criado pela Web antiga
  durante a janela entre o deploy da API e o da Vercel nasce com desafios ligados e semeados. É o padrão
  desejado para evento novo.
- O formulário de edição reenvia o evento inteiro, inclusive `challengePrize`; o `UpdateEventDTO` não tem
  esse campo e o `whitelist` descarta. O prêmio só muda pela rota própria (D17).
- `POST /v1/memory` aceita `challengeId` opcional; a resposta não muda.
- `PUT /v1/memory/:id`: deixa de anunciar `challengeId` no Swagger (correção acima).
- `EventGuestService.disqualify` passa a ter consumidor (`ChallengeRanking`), contra a rota
  `PUT /v1/event-guest/:id/disqualification` que já existia.
- Componente compartilhado alterado: só o `CameraButton`, com a prop `label` opcional (o padrão mantém o
  texto antigo).

## Verificar no `/test`

Prioridade de risco, do maior para o menor.

1. **Foto pelo cartão pontua e a pelo botão principal não.** Repro: convidado identificado, flag ligada,
   evento em andamento. Tirar a foto pelo "Tirar a foto do desafio", conferir "Foto do desafio: …" na
   prévia e, no envio, `challengeId` no `FormData` (aba de rede). Depois tirar pelo botão principal: sem
   `challengeId`. Sem S3, inserir `memory` com `guest_id` e `challenge_id` no banco local e abrir o ranking.
2. **Contraste no escuro, em 375 px:** switch desligado no `cadastrar`, `editar` e `criar-evento` (trilho
   visível?), borda do bloco do switch, `ChallengeCard`, "Ver ranking" sobre o `champagne-dark` da
   galeria, linhas da tabela antd do ranking do organizador e selo "Desclassificado", `PopConfirm`. Medir,
   não só olhar o print.
3. **Clique duplo em "Pular":** uma requisição só na aba de rede, e o desafio seguinte não é pulado.
4. **`RankingModal` carregado sob demanda:** o chunk não aparece no carregamento de `/evento/[slug]`, só
   no primeiro toque em "Ver ranking". Nenhuma requisição periódica com a página parada por 60 s.
5. **Switch no `editar`** reflete o valor salvo; salvar sem mexer mantém a flag e o prêmio.
6. **Desligar a flag no meio da festa:** o cartão some na próxima resposta do `current`; o "Ver ranking"
   da galeria fica até recarregar e o modal mostra "Os desafios estão desligados." (comportamento aceito,
   ver decisão b).
7. **Tabela do ranking do organizador** rola na horizontal em 375 px (`scroll.x = 560`) sem estourar o
   `Container`.
8. **Convidado anônimo:** flag ligada mostra "Participar"; flag desligada não mostra cartão nem
   "Participar" (D16).
9. Fluxos 1 a 13 da §8 do plano.

## Lacunas de teste

- Sem e2e do CRUD do organizador e do prêmio: **continua aberta** por decisão do plano. Guard e posse estão
  no unitário; o guard é o de sempre.
- `updateEvent` ligando a flag e semeando só tem unitário: **continua aberta**. Um e2e em
  `updateEvent.controller.e2e-spec.ts` fecharia a prova de que o `PUT` multipart com `"true"` liga e semeia.
- `UpdateMemoryDTO` sem `challengeId`: **nova, baixa**. Nenhum teste confere que o campo é descartado; o
  `getGuestChallengeRanking` e2e já prova que o `PUT` mantém o `memory.challenge_id`.
- Web sem suíte: fora de escopo, coberto pelo `/test`.

## Decisões em aberto

- **(a) `UpdateMemoryDTO` com `challengeId`:** resolvida aqui com `OmitType`.
- **(b) "Ver ranking" da galeria depois de desligar a flag:** mantido até a recarga. Recomendação: deixar
  como está. Esconder na hora pediria uma consulta extra na galeria ou polling, e o modal já explica o
  estado.
- **(c) Atalho para "Desafios" no `EventCard` `detailed`:** não adicionado. Recomendação: avaliar depois
  do `/test`, se a navegação pelo menu da lista se mostrar escondida.
- As cinco perguntas do plano (ocultar depois do fim, foto pela galeria, apagar o telefone a pedido, teto
  de 50, métrica de sucesso) seguem abertas, com as recomendações adotadas.
- Pendência externa: item 9 do `docs/PRE-PRODUCTION.md` (tamanho de `memory` no Supabase antes do merge).

## Lint, typecheck e testes

| App | Comando | Resultado |
|---|---|---|
| API | `pnpm --filter @qinstante/api lint` | 0 erros, 0 avisos |
| API | `pnpm --filter @qinstante/api typecheck` | ok |
| API | `pnpm --filter @qinstante/api test` | 54 suítes, 333 testes, todos passando |
| Web | `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos já existentes (`paginationTable`, `useQueryParams`) |
| Web | `pnpm --filter @qinstante/web typecheck` | ok |

O e2e não rodou aqui; fica para o `/test`.

## Plano de commits

Ordem: migration → API → Web → docs. Todos na `api/feat/guest-challenges-ranking`. Caminhos da API
relativos a `apps/api/src/module/event/`, os da Web a `apps/web/src/`.

1. `feat(api): add challenge tables, event challenge flags and memory challenge link`
   `apps/api/prisma/schema/event.prisma`, `apps/api/prisma/schema/memory.prisma`,
   `apps/api/prisma/migrations/20261210185029_challenges/migration.sql`
2. `feat(api): add challenge domain, repositories and ranking rule`
   domínio, mappers, DTOs de saída, repositórios, fakes e specs de domínio
3. `feat(api): seed default challenges when an event turns challenges on`
   `seedDefaultChallenges/`, `createEvent/`, `updateEvent/`
4. `feat(api): let organizers manage challenges and the prize`
   `listChallenges/`, `createChallenge/`, `updateChallenge/`, `deleteChallenge/`, `updateChallengePrize/`
5. `feat(api): serve the current challenge and skip for guests`
   `findCurrentChallenge/`, `skipChallenge/`
6. `feat(api): link guest photos to a challenge`
   `createMemory/`, `updateMemory/dto/updateMemory.dto.ts`
7. `feat(api): add guest and organizer challenge rankings`
   `getGuestChallengeRanking/`, `getOrganizerChallengeRanking/`, `challenge.module.ts`,
   `eventApplication.module.ts`
8. `feat(web): add challenge types, service and hooks`
9. `feat(web): add challenges toggle and organizer challenges page`
10. `feat(web): show the challenge card and ranking to guests`
11. `docs(repo): cover the challenge foreign key in pre-production item 9`
12. `docs(features): guest-challenges-ranking` (depois do `/test`)

A lista exata de arquivos por commit está no retorno do `/review`. Commits realizados: _(preencher depois
de commitar)_
