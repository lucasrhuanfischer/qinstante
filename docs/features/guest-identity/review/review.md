# Revisão — guest-identity

`/review` autônomo em 2026-12-10, no worktree `/home/user/qinstante-guest`. Diff revisado: `git diff HEAD`
mais os arquivos não rastreados. A correção `event-memory-ownership-checks`, já commitada na branch, ficou
fora.

## Branch

- `api/feat/guest-challenges-ranking`, reutilizada. É a branch desta feature e da
  `guest-challenges-ranking`, que vem depois no mesmo working tree (ver `STATE.md`).
- Regex de validação do nome: passou (`branch OK: api/feat/guest-challenges-ranking`). Nada renomeado nem
  criado.
- O `project` é `api` porque o slice começa na API, como manda a `git-commits.md`.

## Achados

| Sev. | Onde | Problema | Ação |
|---|---|---|---|
| 🟡 | `apps/api/prisma/schema/event.prisma:5`, `:29`; `billing.prisma:24` (`type @unique`) | Drift anterior a esta feature entre o schema e as migrations: `event_payment_id_key` e `plan_type_key` existem no schema e não nas migrations, e `event_slug_unique_active` é parcial (`WHERE deleted_at IS NULL`) na migration `20251001232056` e total no schema. Qualquer `migration:create` futuro vai propor esses três índices de novo, e o de slug sem o `WHERE`, o que quebraria a reutilização de slug de evento excluído. | Não corrigido (fora do escopo). Registrar no backlog: alinhar o schema às migrations (ou o contrário) numa migration própria. |
| 🟢 | `identifyEventGuest.controller.ts:28` | O `identify` grava sem `transactionManager.run`, ao contrário do padrão do repo para escrita. Está certo: dentro de transação, o 409 desfaria o incremento do contador e o limite de 5 tentativas nunca bloquearia. Quem viesse "corrigir" a convenção abriria a força bruta do nome. | Comentário de 2 linhas explicando o porquê (exceção 2 da `code-comments.md`). |
| 🟡 | `identifyEventGuest.service.ts:37-49` | Quem tem o QR pode cadastrar o telefone de outro convidado com um nome qualquer antes dele. O dono do telefone passa a receber 409 e não consegue participar, e não há caminho de recuperação no MVP (sem OTP, sem ação do organizador). O plano (§6) registra enumeração e criação em série, mas não este caso. | Decisão em aberto 1. Sem mudança de código. |
| 🟢 | `eventGuest.repository.ts:48-66` | A janela de 15 minutos é deslizante: cada tentativa bloqueada atualiza `last_reentry_attempt_at`. Quem insiste com o telefone de outra pessoa mantém a reentrada dela travada enquanto insistir. Só afeta reentrada em aparelho novo; o aparelho original continua com o token. | Registrado. Aceitável no MVP. |
| 🟢 | `identifyEventGuest.service.ts:46-52` | Se um convidado for excluído por soft delete, `findByEventAndPhone` não o acha, o `createIfAbsent` bate no índice único (que não filtra `deleted_at`) e o `guest` volta `null`; `validateReentry(null)` dá 500. Hoje nenhum fluxo exclui convidado. | Registrado para quando existir exclusão de convidado. |
| 🟢 | `memory.prisma` | `memory.guest_id` sem índice. Nada consulta por ele nesta spec; o ranking da `guest-challenges-ranking` vai agrupar por essa coluna. | Registrado para a próxima spec. |

Nada bloqueante.

### OK

- Migration `20261210180838_event_guest_table`: só `CREATE TABLE event_guest`, `ADD COLUMN memory.guest_id`
  (nula, sem default), o índice único `(event_id, phone)` e as duas FKs. Nenhum dos três índices do drift
  entrou. Nenhuma migration existente foi editada. É aditiva e segura para o `prisma migrate deploy` no start
  do container. O único custo é a validação da FK em `memory`, já tratada no item 9 do
  `docs/PRE-PRODUCTION.md` (conferir `count(*)` antes do merge; `NOT VALID` + `VALIDATE` se for grande).
- O índice único com `phone` nulo depois da anonimização não colide: no Postgres, `NULL` não se repete em
  índice único.
- `guestId` só vem do token. `@ValidatedBody` usa `whitelist: true`, então `guestId`, `session`, `event` e
  `eventId` mandados no corpo são descartados, e os dois controllers espalham o `body` primeiro e os campos
  do servidor depois (`createMemory.controller.ts:43-48`, `identifyEventGuest.controller.ts`).
- `eventId` do `identify` vem do token (`@GetEvent()`), não do corpo.
- Telefone fora das respostas: `EventGuestMapper.toDTO` não tem `phone`, contador nem `disqualifiedAt`; o
  `MemoryDTO` não ganhou `guestId`. Fora do log: `phone` em `SENSITIVE_KEYS`, e o `HttpExceptionFilter` só
  grava `{ statusCode, message }`, sem corpo. Nenhuma mensagem de erro repete o telefone.
- Contador atômico: o incremento é um `UPDATE ... SET reentry_attempts = reentry_attempts + 1` com
  `select`, e o zeramento da janela vencida é um `updateMany` condicional. Duas requisições simultâneas
  depois da janela não zeram o contador duas vezes, porque a primeira já move `last_reentry_attempt_at`.
- Anonimização usa a mesma regra do `ValidateEventAccess` (`availableUntil < startOfDay(now)`), e
  `availableUntil` é obrigatório no schema, então nenhum evento escapa por valor nulo.
- `JwtEventStrategy` com `passReqToCallback`: o `validate` ainda devolve o `Event`, e o `JwtEventAuthGuard`
  continua gravando `request.event` no `handleRequest`. O `@GetEvent()` e o `@GetRequester()` leem
  `request.event` e não mudam. O `JwtUserOrEventAuthGuard` instancia o mesmo `JwtEventAuthGuard`, então a
  sessão também é preenchida nas rotas de duas frentes. Tokens antigos sem `guestId` viram
  `guestId: null` na sessão.
- `createMemory`: `session?.guestId ?? undefined` não quebra quando a sessão falta.
- Desclassificação: `JwtAuthGuard`, posse por `isOwnedBy` (admin passa), evento ou convidado alheio
  responde 404. Escrita dentro de `transactionManager.run`.
- Resposta `{ data, meta }` montada no controller do `identify`: o interceptor repassa quando o objeto já
  tem `data` e `meta`, e o `signInByToken.controller.ts:20` faz o mesmo. Não é desvio.
- Web: chamada só por `EventGuestService` + `useApi()`; RHF + Yup + `HookFormInput`/`HookFormCheckbox`;
  `next/dynamic` com `ssr: false` carrega modal, formulário, schema e `Checkbox` só no primeiro toque em
  "Participar"; variantes `dark:` em todo elemento novo, com tokens do tema (`champagne`, `snow-white`,
  `matte-black`, `soft-gold-dark`, `error-*`); copy em pt-BR; `loading` + `disabled` + guarda de
  `isPending` contra duplo clique.
- Desvio 4 (`EventGuestService` também no `client.ts`): necessário. `useApi()` devolve a união dos dois
  clients e o acesso não compila sem o serviço nos dois. O `client.ts` aponta para a mesma rota; a rota
  exige `event-token`, então um organizador que chamasse por ali receberia 401.
- Desvio 6 (`hideActions` no `ui/Modal`): padrão `false`. O único outro consumidor
  (`eventos/(pages)/[id]/detalhes/page.tsx:186`) não passa a prop e mantém os botões.
- Nenhum comentário novo no código além do que esta revisão adicionou; nenhum `console.log`.
- Contrato: `EventGuestDTO` da Web bate com o `toDTO` (`id`, `eventId`, `name`, datas via `BaseDTO`);
  `IdentifyEventGuestResponse` bate com `{ data, meta: { token, returning } }`; `EventTokenPayload.guestId`
  opcional. A desclassificação não tem consumidor na Web por decisão do plano (D9).

## Correções aplicadas

- `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/identifyEventGuest.controller.ts:28-29`:
  comentário explicando por que o `identify` não roda em transação. Nenhuma mudança de comportamento.

## Raio de impacto

- `JwtEventStrategy` atinge toda rota de convidado (`JwtEventAuthGuard`) e as de duas frentes
  (`JwtUserOrEventAuthGuard`). Mudança aditiva: grava `request.eventSession` antes de validar o acesso.
- `ITokenPayloadEvent` e `IGenerateEventTokenPayload` ganharam `guestId?`. O `signInByToken` não passa o
  campo e o token sai igual ao de antes.
- `CreateMemoryDTO` ganhou `guestId` oculto; `Memory`, `MemoryMapper` e `fakeMemory` acompanham.
- `GenericErrors.TooManyRequests` novo, com ramo 429 no `getStatusCode`.
- `ui/Modal` e os índices de `form`/`hookForm` na Web (aditivos).
- `EventContext` (todo o `(event)`): `applyEventToken` passa a gravar o cookie também no `signInByToken`, e
  o reescaneio do QR com o mesmo `tokenId`, `guestId` e token válido pula o `signInByToken`.
- Migration: ver "OK". O que ela faz no Supabase: cria `event_guest`, adiciona `memory.guest_id` nula e
  valida a FK lendo `memory` inteira.

## Verificar no `/test`

1. **Reescanear o QR mantém a identidade** (maior risco da Web; sustenta a promessa de reentrada sem
   redigitar). Repro: identificar-se, abrir de novo `/evento/<slug>?t=<mesmo tokenId>`; o cartão continua
   "Você está participando…" e o `?t=` some da URL sem recarregar em loop. Depois, apagar o cookie
   `eventToken` e repetir: cai no `signInByToken` como antes.
2. **A sessão chega ao handler via `passReqToCallback` no Fastify**. Repro: suíte `test:e2e` completa; o e2e
   do `identify` que envia foto com o token novo e confere `memory.guest_id`, e as rotas com
   `JwtUserOrEventAuthGuard` (`@GetRequester()`) seguem verdes.
3. **Telefone redigido no log**. Repro: com `NODE_ENV` diferente de `test`, chamar `identify` e consultar a
   linha mais recente da tabela `log`; `payload.body.phone` deve ser `"[REDACTED]"`. Repetir com um 409 e
   conferir que o log do erro só tem `statusCode` e `message`.
4. **Contador e 429 no banco real**. Repro: 5 chamadas com nome errado (409, contador 1..5), a 6ª com o nome
   certo dá 429; outro telefone no mesmo IP entra. Coberto pelo e2e; conferir que ele roda verde.
5. **Duplo clique em "Participar"**: uma requisição só na aba de rede.
6. **Cartão, modal, `Checkbox` (marcado, desmarcado, com erro) e `Alert` em claro e escuro, em 375 px**, com
   o teclado virtual aberto sem cobrir o botão. O `Modal` do antd depende do `ConfigProvider` para o tema
   escuro; conferir o fundo e o título do modal no escuro.
7. **Máscara do telefone**: digitar e apagar `11988887777` e `1133334444`; colar `+55 (11) 98888-7777`. O
   campo não deve travar nem perder dígito com o `onChange` do `HookFormInput` mais o `setValue`.
8. **Toast com o primeiro nome** e cartão mudando para "Você está participando…" sem recarregar.
9. **Desclassificação por `curl`**: Bearer do dono (200), de outro organizador (404), de admin (200),
   convidado inexistente (404).
10. **Job de anonimização**: rodar o service contra um evento com `availableUntil` anterior a hoje e conferir
    `phone` nulo, `anonymized_at` preenchido e `name` preservado.

## Lacunas de teste

| Lacuna | Veredito |
|---|---|
| Sem e2e da desclassificação | Continua aberta, por decisão do plano. O `/test` cobre por `curl` (item 9). |
| Cron `anonymizeExpiredEventGuests` não exercitado | Continua aberta. Service e `updateMany` têm teste; o agendamento não. |
| Web sem suíte | Fora de escopo (a Web não tem testes). |
| `ConsentRequired` sem caso no `identifyEventGuest.service.spec.ts` | Nova, aberta. O e2e cobre `acceptedTerms: false`, mas o unitário não tem o `throw`, como pede a §6 do checklist. |

## Decisões em aberto

1. **Telefone "tomado" por outra pessoa.** Quem tem o QR pode cadastrar o telefone de outro convidado antes
   dele, e o dono passa a receber 409 sem saída. Recomendação: aceitar no MVP (sem OTP, o custo de um SMS
   por convidado não cabe) e dar ao organizador, na `guest-challenges-ranking`, uma ação de liberar o
   telefone de um participante. Registrar como risco na spec.
2. **Drift de índices schema × migrations.** Recomendação: spec técnica no backlog para alinhar o
   `@@unique([slug])` ao índice parcial existente (o Prisma não representa índice parcial; o caminho é tirar
   a declaração do schema e manter só a migration) e criar, em migration própria, os índices
   `event_payment_id_key` e `plan_type_key` depois de conferir duplicatas em produção.

As quatro perguntas do plano (telefone estrangeiro, revogação antes do fim, texto do cartão, aviso ao
desclassificado) seguem em aberto, sem mudança desta revisão.

## Lint e typecheck

| App | Comando | Resultado |
|---|---|---|
| API | `pnpm --filter @qinstante/api lint` | 0 erros (rodado de novo depois da correção) |
| API | `pnpm --filter @qinstante/api typecheck` | ok (rodado de novo depois da correção) |
| API | `pnpm --filter @qinstante/api test` | 41 suítes, 243 testes, todos passando |
| Web | `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos já existentes (`paginationTable`, `useQueryParams`) |
| Web | `pnpm --filter @qinstante/web typecheck` | ok |

`test:e2e` não rodou aqui; é do `/test`.

## Plano de commits

Ordem pensada para cada commit compilar sozinho. O registro do `EventGuestModule` vai no último commit da
API, porque o módulo agregador importa os três use cases.

1. `feat(api): add event_guest table and memory guest_id column`
   - `apps/api/prisma/schema/event.prisma`
   - `apps/api/prisma/schema/memory.prisma`
   - `apps/api/prisma/migrations/20261210180838_event_guest_table/migration.sql`
2. `feat(api): add event guest domain with name and phone value objects`
   - `apps/api/src/module/event/domain/eventGuest/eventGuest.ts`
   - `apps/api/src/module/event/domain/eventGuest/eventGuest.consts.ts`
   - `apps/api/src/module/event/domain/eventGuest/guestName.ts`
   - `apps/api/src/module/event/domain/eventGuest/guestName.spec.ts`
   - `apps/api/src/module/event/domain/eventGuest/guestPhone.ts`
   - `apps/api/src/module/event/domain/eventGuest/guestPhone.spec.ts`
3. `feat(api): add event guest repository and mapper`
   - `apps/api/src/module/event/dto/eventGuest.dto.ts`
   - `apps/api/src/module/event/mappers/eventGuest.mapper.ts`
   - `apps/api/src/module/event/repositories/eventGuest.repository.interface.ts`
   - `apps/api/src/module/event/repositories/implementations/eventGuest.repository.ts`
   - `apps/api/src/module/event/repositories/implementations/eventGuest.repository.e2e-spec.ts`
   - `apps/api/src/module/event/repositories/implementations/factories/event.repository.module.ts`
   - `apps/api/src/module/event/repositories/tests/entities/fakeEventGuest.ts`
   - `apps/api/src/module/event/repositories/tests/repositories/fakeEventGuest.repository.ts`
4. `feat(api): carry the guest id in the event token and expose the event session`
   - `apps/api/src/shared/types/user/auth.ts`
   - `apps/api/src/shared/services/jwt/jwt.interface.ts`
   - `apps/api/src/shared/services/jwt/implementations/nest-jwt/nestJwt.service.ts`
   - `apps/api/src/shared/services/jwt/implementations/nest-jwt/nestJwt.service.spec.ts`
   - `apps/api/src/shared/strategies/jwtEvent.strategy.ts`
   - `apps/api/src/shared/decorators/getEventSession.decorator.ts`
   - `apps/api/src/shared/decorators/index.ts`
   - `apps/api/src/shared/test/helpers/getAuthenticatedEvent.ts`
   - `apps/api/CLAUDE.md`
5. `feat(api): link uploaded memories to the identified guest`
   - `apps/api/src/module/event/domain/memory/memory.ts`
   - `apps/api/src/module/event/mappers/memory.mapper.ts`
   - `apps/api/src/module/event/repositories/tests/entities/fakeMemory.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/createMemory.controller.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/createMemory.service.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/createMemory.service.spec.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/dto/createMemory.dto.ts`
6. `fix(api): redact phone numbers from request logs`
   - `apps/api/src/shared/interceptors/logRequest.interceptor.ts`
7. `feat(api): let organizers disqualify an event guest`
   - `apps/api/src/module/event/useCases/eventGuest/disqualifyEventGuest/disqualifyEventGuest.controller.ts`
   - `apps/api/src/module/event/useCases/eventGuest/disqualifyEventGuest/disqualifyEventGuest.error.ts`
   - `apps/api/src/module/event/useCases/eventGuest/disqualifyEventGuest/disqualifyEventGuest.module.ts`
   - `apps/api/src/module/event/useCases/eventGuest/disqualifyEventGuest/disqualifyEventGuest.service.ts`
   - `apps/api/src/module/event/useCases/eventGuest/disqualifyEventGuest/disqualifyEventGuest.service.spec.ts`
   - `apps/api/src/module/event/useCases/eventGuest/disqualifyEventGuest/dto/disqualifyEventGuest.dto.ts`
8. `feat(api): anonymize guest phones after event access ends`
   - `apps/api/src/module/event/useCases/eventGuest/anonymizeExpiredEventGuests/anonymizeExpiredEventGuests.job.ts`
   - `apps/api/src/module/event/useCases/eventGuest/anonymizeExpiredEventGuests/anonymizeExpiredEventGuests.module.ts`
   - `apps/api/src/module/event/useCases/eventGuest/anonymizeExpiredEventGuests/anonymizeExpiredEventGuests.service.ts`
   - `apps/api/src/module/event/useCases/eventGuest/anonymizeExpiredEventGuests/anonymizeExpiredEventGuests.service.spec.ts`
9. `feat(api): add guest identification with phone-based reentry`
   - `apps/api/src/shared/core/logic/genericErrors.ts`
   - `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/identifyEventGuest.controller.ts`
   - `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/identifyEventGuest.controller.e2e-spec.ts`
   - `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/identifyEventGuest.error.ts`
   - `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/identifyEventGuest.module.ts`
   - `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/identifyEventGuest.service.ts`
   - `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/identifyEventGuest.service.spec.ts`
   - `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/dto/identifyEventGuest.dto.ts`
   - `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/dto/identifyEventGuest.response.dto.ts`
   - `apps/api/src/module/event/useCases/eventGuest/eventGuest.module.ts`
   - `apps/api/src/module/event/useCases/eventApplication.module.ts`
10. `feat(web): add event guest service and types`
    - `apps/web/src/shared/types/dtos/user/auth.ts`
    - `apps/web/src/shared/types/dtos/event/eventGuest.ts`
    - `apps/web/src/shared/types/dtos/event/index.ts`
    - `apps/web/src/lib/services/eventGuest/index.ts`
    - `apps/web/src/lib/services/eventGuest/schema.ts`
    - `apps/web/src/lib/services/eventGuest/service.ts`
    - `apps/web/src/lib/services/eventGuest/types.ts`
    - `apps/web/src/lib/services/index.ts`
    - `apps/web/src/lib/clients/client.ts`
    - `apps/web/src/lib/clients/event.ts`
11. `feat(web): add checkbox form fields and optional modal actions`
    - `apps/web/src/shared/components/form/checkbox/index.tsx`
    - `apps/web/src/shared/components/form/index.tsx`
    - `apps/web/src/shared/components/hookForm/HookFormCheckbox/index.tsx`
    - `apps/web/src/shared/components/hookForm/index.tsx`
    - `apps/web/src/shared/components/ui/modal/index.tsx`
12. `feat(web): keep the guest identity in the event session`
    - `apps/web/src/shared/context/EventContext.tsx`
    - `apps/web/src/shared/hooks/useIdentifyEventGuest.ts`
    - `apps/web/src/shared/hooks/index.ts`
13. `feat(web): let guests join with name and phone on the upload screen`
    - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestIdentity/index.tsx`
    - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestIdentityForm/index.tsx`
    - `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/page.tsx`
14. `docs(repo): add guest identity pre-production items`
    - `docs/PRE-PRODUCTION.md`
15. `docs(features): guest-identity` (depois do `/test`)
    - `docs/features/guest-identity/`

Título de PR sugerido, se esta spec subir junto com a `guest-challenges-ranking`:
`feat(api): guest identity, challenges and ranking`, para a `main`, com `CI ok` verde.

### Commits realizados

_(preenchido pelo orquestrador)_
