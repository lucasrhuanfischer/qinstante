# Handoff do `/develop`: checagem de dono nas rotas de evento e de memória

- **Plano:** [`analyze/plan.md`](../analyze/plan.md), decisões D1 a D12 seguidas.
- **Branch:** `api/fix/event-memory-ownership-checks`. Nada commitado; tudo está no working tree.
- **Sem migration, sem variável de ambiente.**

## ⚠️ Desvio que corrige o plano

**`@GetRequester()` não pode devolver `{ user, event }` cru.** O plano (§4.1 e §10.2) supõe que compor os
dois guards mantém `request.user` como `User`. Não mantém: o `AuthGuard` do `@nestjs/passport` grava o valor
retornado por `handleRequest` em `request.user` também no fluxo do convidado. O `JwtEventAuthGuard` põe o
`Event` em `request.event` e o passport põe o mesmo `Event` em `request.user`.

Com o decorator do plano, o controller lia `user?.type.value` de um `Event` e a rota respondia **500** para
todo convidado. Instrumento: `listMemories.controller.e2e-spec.ts`, primeira execução, casos do
`event-token` com `500`; o log temporário no `HttpExceptionFilter` mostrou
`TypeError: Cannot read properties of undefined (reading 'value')` em `listMemories.controller.ts:30`.

Correção: o decorator devolve `{ event }` quando `request.event` existe e `{ user }` caso contrário
(`apps/api/src/shared/decorators/getRequester.decorator.ts`). O comentário no arquivo explica o motivo.
Isso vale para as specs `guest-identity` e `guest-challenges-ranking`, que vão reaproveitar o decorator.

Efeito colateral já existente, fora do diff: em qualquer rota só com `JwtEventAuthGuard`, um `@GetUser()`
devolveria o `Event`. Nenhum controller com `JwtEventAuthGuard` usa `@GetUser()` hoje
(`grep -rl JwtEventAuthGuard --include=*.controller.ts | xargs grep -l GetUser` sem resultado).

## Reprodução do 400 (§5.4)

Reproduzido antes de corrigir. `updateEvent.controller.e2e-spec.ts`, caso "should accept the panel
multipart payload with an empty userId from a common owner": `PUT /v1/event/:id` multipart com `name`,
`startAt`, `endAt` e `userId=''`, token do dono comum →
`400 {"message":["usuário informado não é válido"],"statusCode":400}` (resposta capturada com um
`console.warn` temporário no teste, já removido). Depois do `@Transform` no `UpdateEventDTO`, o mesmo caso
responde 200 e o nome muda no banco.

O caso usa `startAt` = hoje e `endAt` = hoje + 2 dias. Com as datas do evento fake (`endAt` aleatório no
próximo ano), a API responde 400 pela regra dos 7 dias, que é outro erro.

## Blueprint → arquivos

Raiz: `apps/api/src`.

| Item | Arquivos |
|---|---|
| Guard dual | `shared/guards/jwtUserOrEventAuth.guard.ts` (novo) |
| `@GetRequester()` | `shared/decorators/getRequester.decorator.ts` (novo), export em `shared/decorators/index.ts` |
| `Event.isOwnedBy` | `module/event/domain/event/event.ts`, `event.spec.ts` (novo) |
| Helper de e2e (D12) | `shared/test/helpers/getAuthenticatedEvent.ts`: assina com `JWT_EVENT_SECRET`; parâmetros opcionais `eventId` e `ownerId` |
| `GET /event/:id` | `useCases/event/findEventById/`: `dto/findEventById.dto.ts`, `findEventById.error.ts`, `.service.spec.ts`, `.controller.e2e-spec.ts` (novos); service e controller alterados |
| `DELETE /event/:id` | `useCases/event/deleteEvent/`: `dto/deleteEvent.dto.ts` (novo); service, controller, spec e e2e alterados |
| `PUT /event/:eventId/config/:id` | `useCases/eventConfig/updateEventConfig/`: `updateEventConfig.error.ts` (novo); dto, service, controller, module, spec e e2e alterados |
| `GET /event/guest/:id` | `useCases/event/findEventByIdForGuest/`: `dto/findEventByIdForGuest.dto.ts`, `.error.ts`, `.service.spec.ts`, `.controller.e2e-spec.ts` (novos); service e controller alterados |
| `PUT /event/:id` (D6) | `useCases/event/updateEvent/dto/updateEvent.dto.ts`; e2e com a reprodução e o caso de outra conta |
| `GET /memory/:id` | `useCases/memory/findMemoryById/`: `dto/findMemoryById.dto.ts`, `.error.ts`, `.service.spec.ts` (novos); service, controller e module alterados |
| `PUT /memory/:id` | `useCases/memory/updateMemory/`: `updateMemory.error.ts` (novo); dto, service, controller, module, spec e e2e alterados |
| `PUT /memory/bulk` (D9) | `useCases/memory/updateBulkMemory/`: `.error.ts`, `.service.spec.ts` (novos); dto, service, controller e module alterados |
| `GET /memory` | `useCases/memory/listMemories/`: `.error.ts`, `.service.spec.ts`, `.controller.e2e-spec.ts` (novos); dto, service, controller e module alterados |
| `POST /memory/download` (D7, D10) | `useCases/memory/downloadMemories/`: error (classe `MemoryNotFound`), dto, service, controller, module, spec e e2e (reescrito) |
| Web (D5) | `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/editar/page.tsx` |
| Docs | `docs/PRE-PRODUCTION.md` §3 (marcado como resolvido no código, verificação pós-deploy), `apps/api/CLAUDE.md` (linha do guard dual na tabela de autorização; aviso do download sem guard removido) |

## Contrato

Nenhum campo novo ou removido na resposta. Mudam os status, exatamente como a tabela da §3 do plano. Os
campos novos nos DTOs de entrada (`userId`, `isAdmin`, `guestEventId`) são `@ApiHideProperty()`, sem
decorator de validação: o `whitelist` do `ValidationPipe` descarta o que o cliente mandar e o controller
preenche a partir do token.

Web: só a tela de edição muda. O payload do organizador comum deixa de levar as chaves `userId` e `status`
vazias (`const { userId, status, ...fields } = data` antes do spread). Para o admin, `userId` e `status`
continuam indo quando têm valor. Tipos e services da Web não mudam.

## Erros novos

Todos 404, mensagens iguais às que já existiam no módulo:

| Classe | Mensagem |
|---|---|
| `FindEventByIdErrors.NotFound`, `FindEventByIdForGuestErrors.NotFound`, `ListMemoriesErrors.EventNotFound` | `Evento não encontrado` |
| `UpdateEventConfigErrors.NotFound` | `Configuração do evento não encontrada` |
| `FindMemoryByIdErrors.MemoryNotFound`, `UpdateMemoryErrors.MemoryNotFound`, `DownloadMemoriesErrors.MemoryNotFound` | `Memória não encontrada` |
| `UpdateBulkMemoryErrors.MemoriesNotFound` | `Algumas memórias não foram encontradas, atualize a página e tente novamente` |
| `UpdateBulkMemoryErrors.MaxMemoryIdsToUpdateExceeded` (400) | frase do limite de 30, inalterada |
| guard dual (401) | `Autenticação necessária` |

A Web não reage a nenhum deles de forma específica.

## Outros desvios menores

- `updateBulkMemory` remove ids repetidos antes de comparar com o que o banco achou. Sem isso, um id
  repetido no corpo viraria 404 falso.
- `updateEventConfig` confere o dono do evento **antes** de buscar a config, para não revelar se a config
  existe.
- O DTO de entrada do `findMemoryById` se chama `FindMemoryByIdInputDTO`, porque `FindMemoryByIdDTO` já é o
  DTO de resposta.
- Os e2e existentes de `updateEventConfig`, `updateMemory`, `deleteEvent` e `downloadMemories` usavam
  evento de outra conta no caminho feliz; passaram a usar evento do usuário autenticado.
- Fora do blueprint: e2e de `GET /event/guest/:id` (dois casos), porque o helper corrigido tornou o teste
  barato.

## Validação

| Comando | Resultado |
|---|---|
| `pnpm --filter @qinstante/api lint` | 0 erros (depois de `lint:fix`) |
| `pnpm --filter @qinstante/api typecheck` | sem erros |
| `pnpm --filter @qinstante/api test` | 36 suítes, 194 testes, todos passando |
| `pnpm --filter @qinstante/api test:e2e` (Postgres local `:5438`) | 25 suítes, 79 testes, todos passando |
| `pnpm --filter @qinstante/web lint` | 0 erros, 2 warnings que já existiam (`paginationTable`, `useQueryParams`) |
| `pnpm --filter @qinstante/web typecheck` | sem erros |

Não subi API nem Web; o HTTP foi exercitado pelos e2e. Nenhum processo ficou de pé.

## A verificar no `/test`

- **Tela de edição salva para o organizador comum** (fluxo 1 do plano). Só li o código: o payload não tem
  mais as chaves vazias. Repro: logar como dono comum, editar o nome em `/painel/eventos/<id>/editar`,
  salvar; no DevTools, o `FormData` do `PUT` não traz `userId`, a resposta é 200 e a lista mostra o nome
  novo.
- **Admin edita evento de terceiro e troca o dono pelo painel** (fluxo 9). O spread condicional mantém o
  `userId` para o admin, mas não medi.
- **Galeria do convidado e botão "Baixar" do Polaroid** com `event-token` (fluxo 5). O e2e prova a API; a
  passada no browser prova que o `useApi()` manda o header certo.
- **Painel `detalhes` e `apresentar`** continuam listando e ocultando fotos (fluxos 3 e 4). Sem S3, o
  download do dono deve falhar com `Nenhum arquivo encontrado para download`, e não com 401 ou 404.
- **`curl` de produção do `PRE-PRODUCTION.md` §3** depois do deploy.

## Lacunas de teste conhecidas

- `JwtUserOrEventAuthGuard` não tem unit; o comportamento está coberto pelo e2e de `listMemories` (sem
  token 401, Bearer, `event-token`, Bearer inválido com `event-token` válido → 401).
- Não há e2e de `PUT /memory/bulk` nem de `GET /memory/:id`; os unitários cobrem a regra.
- Admin no HTTP só está coberto em `GET /event/:id`; nas demais rotas, só no unit.
