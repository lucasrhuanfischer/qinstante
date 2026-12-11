# Handoff do `/develop` — guest-identity

`/develop` autônomo em 2026-12-10, no worktree `/home/user/qinstante-guest`, branch
`api/feat/guest-challenges-ranking`. Nada commitado. As decisões D1–D15 do plano foram seguidas; os desvios
estão listados abaixo, cada um com o motivo.

## Blueprint → arquivos

### `apps/api`

| Item | Arquivos |
|---|---|
| 1. Schema + migration | `prisma/schema/event.prisma` (`EventGuestModel`, `guests` no `EventModel`), `prisma/schema/memory.prisma` (`guestId` + relação `onDelete: SetNull`), `prisma/migrations/20261210180838_event_guest_table/migration.sql` |
| 2. Erro 429 | `src/shared/core/logic/genericErrors.ts` (`TooManyRequests` + ramo em `getStatusCode`) |
| 3. Token e sessão | `src/shared/types/user/auth.ts` (`guestId?`, `EventSession`), `src/shared/services/jwt/jwt.interface.ts`, `.../nest-jwt/nestJwt.service.ts` (+ teste em `nestJwt.service.spec.ts`), `src/shared/strategies/jwtEvent.strategy.ts` (`passReqToCallback`), `src/shared/decorators/getEventSession.decorator.ts` + `index.ts`, `src/shared/test/helpers/getAuthenticatedEvent.ts` (3º parâmetro `guestId`) |
| 4. Domínio | `src/module/event/domain/eventGuest/{eventGuest.ts, guestName.ts, guestPhone.ts, eventGuest.consts.ts, guestName.spec.ts, guestPhone.spec.ts}`, `src/module/event/domain/memory/memory.ts` (`guestId`) |
| 5. Repositório + mapper | `repositories/eventGuest.repository.interface.ts`, `repositories/implementations/eventGuest.repository.ts`, `repositories/implementations/eventGuest.repository.e2e-spec.ts`, `repositories/implementations/factories/event.repository.module.ts` (provider + export), `repositories/tests/repositories/fakeEventGuest.repository.ts`, `repositories/tests/entities/fakeEventGuest.ts`, `mappers/eventGuest.mapper.ts`, `dto/eventGuest.dto.ts`, `mappers/memory.mapper.ts`, `repositories/tests/entities/fakeMemory.ts` |
| 6. `identifyEventGuest` | `useCases/eventGuest/identifyEventGuest/` (controller, service, error, module, `dto/`, `.service.spec.ts`, `.controller.e2e-spec.ts`), `useCases/eventGuest/eventGuest.module.ts`, `useCases/eventApplication.module.ts` |
| 7. `createMemory` | `dto/createMemory.dto.ts` (`guestId` oculto), `createMemory.controller.ts` (`@GetEventSession`, `...body` primeiro), `createMemory.service.ts`, `createMemory.service.spec.ts` |
| 8. `disqualifyEventGuest` | `useCases/eventGuest/disqualifyEventGuest/` (controller, service, error, module, `dto/`, `.service.spec.ts`) |
| 9. Anonimização | `useCases/eventGuest/anonymizeExpiredEventGuests/` (service, job às 00h10 de São Paulo, module, spec) |
| 10. Log | `src/shared/interceptors/logRequest.interceptor.ts` (`'phone'` em `SENSITIVE_KEYS`) |
| 11. Docs da API | `apps/api/CLAUDE.md` (`@GetEventSession` na árvore e na tabela de autorização) |

Caminhos dos itens 4 a 9 relativos a `apps/api/src/module/event/`.

### `apps/web`

| Item | Arquivos |
|---|---|
| 1. Tipos | `src/shared/types/dtos/user/auth.ts` (`guestId?`), `src/shared/types/dtos/event/eventGuest.ts` + `index.ts` |
| 2. Service | `src/lib/services/eventGuest/{service.ts, types.ts, schema.ts, index.ts}`, `src/lib/services/index.ts`, `src/lib/clients/event.ts`, `src/lib/clients/client.ts` |
| 3. Contexto | `src/shared/context/EventContext.tsx` (`guestId`, `applyEventToken`, reescaneio do QR) |
| 4. Hook | `src/shared/hooks/useIdentifyEventGuest.ts` + `index.ts` |
| 5. Form | `src/shared/components/form/checkbox/index.tsx`, `src/shared/components/hookForm/HookFormCheckbox/index.tsx`, os dois `index.tsx`; `src/shared/components/ui/modal/index.tsx` (prop `hideActions`) |
| 6. UI | `src/app/(event)/(private)/evento/[slug]/(components)/GuestIdentity/index.tsx`, `.../(components)/GuestIdentityForm/index.tsx`, `.../(pages)/page.tsx` |

### Docs

- `docs/PRE-PRODUCTION.md`: itens 8 (política de privacidade e controlador do dado) e 9 (lock da FK em
  `memory` no deploy, com a consulta de tamanho e o plano B `NOT VALID` + `VALIDATE`).

## Migration

`apps/api/prisma/migrations/20261210180838_event_guest_table/migration.sql`. Aditiva: `CREATE TABLE
event_guest`, `ALTER TABLE memory ADD COLUMN guest_id UUID` (nula, sem default), índice único
`event_guest_event_id_phone_key (event_id, phone)`, FK `event_guest.event_id → event` (`RESTRICT`) e FK
`memory.guest_id → event_guest` (`SET NULL`). O SQL é o mesmo da §2.4 do plano. Sem backfill.

Aplicada só no banco local deste worktree (`qinstante_guest`, :5438) com `pnpm db:migrate`; `\d event_guest`
no `psql` mostra a tabela.

## Contrato

| Rota | Guard | Entrada | Saída |
|---|---|---|---|
| `POST /v1/event-guest/identify` | `JwtEventAuthGuard` + `EventEndAtGuard` | `{ name, phone, acceptedTerms }` | `{ data: EventGuestDTO, meta: { token, returning } }`, 201 |
| `PUT /v1/event-guest/:id/disqualification` | `JwtAuthGuard` | `{ disqualified: boolean }` | `{ data: { id } }` |
| `POST /v1/memory` | igual | igual | igual; grava `memory.guest_id` quando o token traz `guestId` |

- `EventGuestDTO` = `BaseEntityDTO` + `eventId` + `name`. Sem telefone, sem `disqualifiedAt`, sem contador.
- `MemoryDTO` não mudou (D14).
- O `event-token` ganha `guestId` opcional. Tokens antigos continuam válidos.
- Web: `EventGuestService.identify` (registrado nos dois clients), `IdentifyEventGuestRequest/Response`,
  `EventGuestDTO`, `EventTokenPayload.guestId`. Consumidor: `useIdentifyEventGuest` →
  `GuestIdentityForm`. A desclassificação ainda não tem consumidor na Web (D9).

## Erros novos

| Classe | Base | Status | Mensagem |
|---|---|---|---|
| `IdentifyEventGuestErrors.ConsentRequired` | `InvalidParam` | 400 | `Para participar, marque que você concorda com o uso do seu telefone.` |
| `IdentifyEventGuestErrors.NameMismatch` | `Conflict` | 409 | `Este telefone já está participando com outro nome. Confira como você escreveu seu nome.` |
| `IdentifyEventGuestErrors.TooManyAttempts` | `TooManyRequests` (novo) | 429 | `Muitas tentativas com este telefone. Aguarde 15 minutos e tente de novo.` |
| `GuestPhone` / `@ValidatedPhone` | `InvalidParam` / pipe | 400 | `Informe um telefone com DDD, como (11) 98888-7777.` |
| `GuestName` | `InvalidParam` | 400 | `Informe seu nome com 2 a 60 letras.` |
| `DisqualifyEventGuestErrors.NotFound` | `NotFound` | 404 | `Convidado não encontrado` |

A Web só exibe a `message`: num `Alert` dentro do modal e no toast (`errorAlert`).

## Desvios do plano

1. **Migration escrita a partir do diff, não pelo `migration:create`.** `prisma migrate dev --create-only`
   recusa rodar sem terminal interativo. O `prisma migrate diff` do banco local para o schema trouxe, além do
   que esta feature pede, três índices que existem no schema e não nas migrations (`event_payment_id_key`,
   `event_slug_unique_active` sem o `WHERE` parcial, `plan_type_key`). Esses três ficaram fora; a migration
   tem só as instruções da §2.4. Quem rodar `migration:create` depois vai ver esse drift aparecer de novo
   (achado para o backlog, não mexi).
2. **Mensagens no pipe.** `@ValidatedPhone` e `@ValidatedBoolean('aceite')` recebem as mensagens da §3.3.
   Sem isso, telefone ausente ou fora de 10–15 dígitos e aceite ausente cairiam nas mensagens genéricas dos
   decorators.
3. **`GuestPhone` também tira o `0` de 11 dígitos** (`0` + fixo com DDD), além do caso de 12 dígitos do
   plano. Nenhum DDD começa com `0`, então não há ambiguidade.
4. **Service registrado também no `client.ts`.** `useApi()` devolve a união dos dois clients; acessar
   `eventGuestService` só existente no `eventClient` não compila. O plano previa o `client.ts` só na próxima
   spec.
5. **Máscara de telefone própria** (`maskPhone` dentro do `GuestIdentityForm`). O `formatPhone` existente
   preenche a máscara com `_` enquanto o convidado digita.
6. **`Modal` de `ui/` ganhou `hideActions`** (padrão `false`, sem efeito nos usos atuais). O modal sempre
   desenhava "Fechar"/"Confirmar", e o formulário tem o próprio botão "Participar".
7. **O `next/dynamic` carrega modal e formulário juntos.** O `GuestIdentityForm` contém o `Modal`, então
   antd `Modal`, `Checkbox`, RHF e o schema Yup só baixam quando o convidado toca em "Participar".
8. **Reescaneio do QR exige token não expirado.** Além de `tokenId === t` e `guestId` no cookie, o contexto
   checa `isTokenExpired`; com o token vencido, segue o `signInByToken` como antes.
9. **`File` importado no `createMemory.controller.ts`.** Com o `...body` movido para o início do objeto, o
   tipo do parâmetro `file` caía no `File` do DOM e o typecheck quebrava. O import de
   `@nest-lab/fastify-multer` corrige o tipo; o comportamento não muda.

## Decisões em aberto e pendências

- As quatro perguntas do plano continuam em aberto (telefone estrangeiro, revogação antes do fim do evento,
  texto do cartão dependente da `guest-challenges-ranking`, aviso ao desclassificado).
- Pendências externas registradas em `docs/PRE-PRODUCTION.md` (itens 8 e 9).
- Achado fora do escopo, não corrigido: `setCookie('eventToken', token, token.expiresIn)` multiplica por
  1000 um valor que a API já manda em milissegundos, e o cookie vive 1000 vezes mais que o JWT. Já era
  assim; o `applyEventToken` manteve a chamada.

## Validação

| App | Comando | Resultado |
|---|---|---|
| API | `pnpm --filter @qinstante/api lint` | 0 erros |
| API | `pnpm --filter @qinstante/api typecheck` | ok |
| API | `pnpm --filter @qinstante/api test` | 41 suítes, 243 testes, todos passando |
| API | `pnpm --filter @qinstante/api test:e2e` | 27 suítes, 98 testes, todos passando |
| Web | `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos já existentes (`paginationTable`, `useQueryParams`) |
| Web | `pnpm --filter @qinstante/web typecheck` | ok |

O que os testes provam (os nomes estão nos `it`):

- `identifyEventGuest.controller.e2e-spec.ts`: 401 sem token; cadastro com telefone gravado só em dígitos
  e ausente da resposta; token com `guestId`, mesmo `sub` e mesmo `tokenId`; reentrada com acento, caixa e
  máscara diferentes devolve o mesmo id; 400 para aceite ausente, aceite `false`, telefone curto, sem
  telefone, DDD `10` e nome em branco; o contador vale 1..5 no banco depois de cada 409 e a sexta tentativa
  dá 429 mesmo com o nome certo; outro telefone no mesmo evento continua entrando; janela vencida libera e
  zera o contador; dois pedidos simultâneos com o mesmo telefone geram um registro só; 403 depois do `endAt`;
  foto enviada com o token novo grava `memory.guest_id` (S3 mockado) e a resposta não expõe `guestId`; foto
  anônima fica com `guest_id` nulo.
- `eventGuest.repository.e2e-spec.ts`: o `updateMany` com filtro na relação apaga o telefone de evento com
  acesso vencido e de evento excluído, preserva o nome, não toca em evento vigente nem no último dia de
  acesso, e a segunda execução devolve 0; dez `reserveReentryAttempt` em paralelo devolvem 1 a 10.
- Smoke: API subida na porta 4100 (e derrubada pelo PID). `/docs-json` lista
  `/v1/event-guest/identify` e `/v1/event-guest/{id}/disqualification`, e
  `curl -X POST localhost:4100/v1/event-guest/identify -d '{}'` responde 401.

## A verificar no `/test`

Nada da Web foi aberto no browser. Sem instrumento, então tudo isto fica para o QA:

- Cartão "Participar" abaixo do `PhotoSelector`, modal, `Checkbox` (marcado, desmarcado, com erro) e `Alert`
  de erro em claro e escuro, em 375 px, com o teclado virtual aberto sem cobrir o botão.
- O cartão some durante o envio de foto (`hidden={isUploading}`).
- Fluxos 1 a 7 da §8 do plano no browser, em especial: toast com o primeiro nome; cartão muda para "Você
  está participando…" sem recarregar; reescanear o QR mantém a identidade; janela anônima com o mesmo
  telefone e "ana souza" volta como a mesma pessoa.
- Duplo clique em "Participar": uma requisição só (o botão fica `disabled` + `loading` e o `onSubmit`
  ignora enquanto `isPending`).
- Desclassificação (§8, passo 8) por `curl` com Bearer do dono, de outro organizador e de admin; não há e2e
  dessa rota, por decisão do plano.
- Log: depois de um `identify`, a linha da tabela `log` mostra `phone: "[REDACTED]"`. Não medi; o
  interceptor tem desvio para ambiente de teste.
- Job de anonimização: só o repositório foi provado. Rodar o service contra um evento com `availableUntil`
  vencido (§8, passo 9).

## Lacunas de teste conhecidas

- Sem e2e da desclassificação (decisão do plano).
- O cron `anonymizeExpiredEventGuests` não é exercitado; o service e o `updateMany` são.
- A Web não tem suíte de testes.
