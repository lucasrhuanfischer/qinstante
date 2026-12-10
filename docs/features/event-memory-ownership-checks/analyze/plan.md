# Plano — Checagem de dono nas rotas de evento e de memória, e edição de evento pelo organizador

- **Spec:** [`specs/event-memory-ownership-checks.md`](../../../../specs/event-memory-ownership-checks.md) (`approved`)
- **Branch:** `api/fix/event-memory-ownership-checks`, criada a partir da `origin/main` (`cbdd9c4`)
- **Modo:** `/analyze` autônomo. Decisões tomadas pela escada `cycle-policy → spec → padrão do repo → menor
  raio`; cada uma está na §11 com a alternativa descartada.
- **Base:** só a `main`. O código que existe apenas na branch `api/feat/trial-event-and-passwordless-auth`
  foi ignorado; o padrão dela (404 para recurso de outra conta, admin isento) foi reaproveitado.

---

## 0. O que mudou desde que a spec foi escrita

A spec foi auditada contra a `main` `239008f` em 2026-10-29. Entre aquele commit e o `cbdd9c4`, o PR #7
(`2cb46b4`) levou para a `main` parte do que a spec descreve como "só na branch do trial". Conferido no código
de hoje:

| Item da spec | Estado na `main` atual | Evidência |
|---|---|---|
| `DELETE /memory/:id` checa dono | **já entregue** | `deleteMemory.service.ts:29-35`, e2e `deleteMemory.controller.e2e-spec.ts:37-50` |
| `POST /memory/delete-bulk` checa dono | **já entregue** | `deleteBulkMemory.service.ts:44-46,66-71` |
| `PUT /event/:id` compara dono com quem chama | **já entregue** | `updateEvent.service.ts:37-41` (404 para não dono, admin isento) |
| `GET /event/:id` checa dono | falta | `findEventById.service.ts:13-21` |
| `GET /memory/:id`, `PUT /memory/:id`, `PUT /memory/bulk` | falta | `findMemoryById.service.ts:13-21`, `updateMemory.service.ts:21-26`, `updateBulkMemory.service.ts:16-31` |
| `GET /memory` sem guard | falta | `listMemories.controller.ts:13-18` (`@todo`) |
| `POST /memory/download` sem guard | falta | `downloadMemories.controller.ts:9-11` (`TODO(security)`) |
| 400 ao editar o próprio evento | **não reproduzido na `main`**; a leitura confirma a hipótese (§5.4) | `editar/page.tsx:36`, `formDataHelper.ts:21`, `createEvent.dto.ts:64-66` |

A recomendação do orquestrador de incluir o delete de memória já está atendida pela `main`. O que sobra do
mesmo padrão e **não está na spec** são três brechas que esta análise encontrou nas rotas de evento
(detalhe na §6.2 e decisões D2 a D4):

- `DELETE /event/:id` apaga evento de qualquer conta, desde que não esteja `IN_PROGRESS`
  (`deleteEvent.service.ts:15-27`, controller sem `@GetUser`). O e2e atual apaga evento de outra conta e
  espera 204 (`deleteEvent.controller.e2e-spec.ts:18-23`).
- `PUT /event/:eventId/config/:id` altera cores e mensagem de boas-vindas do evento de qualquer conta
  (`updateEventConfig.service.ts:17-24` só confere que a config pertence ao `eventId` da URL).
- `GET /event/guest/:id` devolve qualquer evento ao convidado de outro evento: o service ignora o evento
  do token (`findEventByIdForGuest.service.ts:13-21`).

---

## 1. Contexto

**Resumo.** Toda rota de evento e de memória passa a responder 404 para recurso que não é de quem chama
(admin isento), `GET /memory` e `POST /memory/download` passam a exigir login de organizador **ou** token de
convidado, e o organizador comum volta a salvar a edição do próprio evento pelo painel.

**Objetivos**

1. Fechar o IDOR (OWASP API1:2023, nota `specs/research/api-authorization-and-webhooks.md`) nas rotas de
   evento e de memória.
2. Impedir que o convidado veja ou baixe foto oculta, ou foto de outro evento.
3. Fazer o `PUT /event/:id` aceitar o corpo que o painel manda para o organizador comum.
4. Entregar um guard "organizador ou convidado" reaproveitável pelas specs `guest-identity` e
   `guest-challenges-ranking`, que vão pôr novas rotas de memória nas duas frentes.

**Fora do escopo** (da spec, mantido): `StripeWebhookGuard` no webhook; rate limit no upload e no auth;
auditoria de rotas fora de `event` e `memory` (usuário, plano, pagamento). Também fora: o service
`memoryService.findByIdForGuest` da Web chama `GET /memory/guest/:id`, rota que não existe na API
(`apps/web/src/lib/services/memory/service.ts:61-64`); nenhum componente usa o método. Fica como achado
para o backlog, sem diff aqui.

**Corte de MVP.** É o da spec, mais os três itens da §0 que repetem o mesmo defeito em `event`. Nenhuma tela
nova, nenhuma migration, nenhuma variável de ambiente.

**Apps e frentes.** `apps/api` (quase todo o diff). `apps/web`: só a tela de edição do evento em `(painel)`.
A galeria do convidado `(event)` e a apresentação `(painel)/…/apresentar` não mudam de código, mas mudam de
comportamento na API e entram no `/test`.

**Público.** Organizador (dono), outra conta comum, admin, convidado com `event-token`, convidado de outro
evento, visitante sem token. Webhook não é tocado.

**Receita/conversão.** Indireta: o organizador pagante deixa de ter evento e galeria expostos e volta a
conseguir editar o evento. Nada muda em plano, checkout ou trial.

**Plano pago e estado do evento.** A regra de dono não depende de plano nem de `endAt`. O convidado continua
limitado pelo que `ValidateEventAccess` já faz no token (`validateEventAccess.service.ts:40-46`: evento
`IN_PROGRESS`/`PUBLISHED` e dentro de `availableUntil`). Listar e baixar fotos **não** ganham
`EventEndAtGuard`: a galeria segue aberta depois do fim da festa até `availableUntil`, como hoje.

**Dependências externas e custo.** Nenhuma. O download continua lendo do S3 pelo `IFileStoreService`; com
a rota fechada, o egress tende a cair.

### 1.1 Fontes

- Spec (lida por completo); `docs/features/trial-event-and-passwordless-auth/` **não existe** nesta branch,
  então o `report.md` citado pela spec não foi lido. Registrado em "Referências não lidas".
- Nota `specs/research/api-authorization-and-webhooks.md` citada pela spec (não relida; a regra que importa
  está transcrita na spec).

**Referências não lidas:** `docs/features/trial-event-and-passwordless-auth/test/report.md` (vive na branch
do trial, fora da `main`).

---

## 2. Dados (Prisma)

**N/A: sem migration.** As checagens usam colunas que já existem: `EventModel.userId` e
`MemoryModel.eventId`/`hidden`. Nenhuma consulta nova exige índice: as buscas são por id (PK) ou pelo
`eventId` que `listWithFiles` já filtra hoje.

Mudanças de repositório (sem schema):

- `IMemoryRepository.listWithFiles` não muda de assinatura; o service passa `hidden: false` para o
  convidado.
- Nenhum método novo. Ownership de memória usa `memoryRepo.findAllByIds`/`findCompleteById` +
  `eventRepo.findByIds`/`findById`, todos já existentes (`memory.repository.ts:28-45`,
  `base.repository.ts:78`).

---

## 3. Contrato API ↔ Web

Nenhum campo novo nem removido. Muda status de resposta:

| Rota | Antes | Depois |
|---|---|---|
| `GET /v1/event/:id` (outra conta) | 200 com o evento | 404 `Evento não encontrado` |
| `DELETE /v1/event/:id` (outra conta) | 204, evento apagado | 404 `Evento não encontrado` |
| `PUT /v1/event/:eventId/config/:id` (outra conta) | 200 | 404 `Configuração do evento não encontrada` |
| `GET /v1/event/guest/:id` (id ≠ evento do token) | 200 com o outro evento | 404 `Evento não encontrado` |
| `GET /v1/memory/:id` (outra conta) | 200 | 404 `Memória não encontrada` |
| `PUT /v1/memory/:id` (outra conta) | 200, memória alterada | 404 `Memória não encontrada` |
| `PUT /v1/memory/bulk` (alguma memória de outra conta) | 200, todas alteradas | 404 `Algumas memórias não foram encontradas, atualize a página e tente novamente`, nenhuma alterada |
| `GET /v1/memory` sem token | 200 com tudo, inclusive ocultas | 401 |
| `GET /v1/memory` organizador de outra conta | 200 | 404 `Evento não encontrado` |
| `GET /v1/memory` convidado, `eventId` ≠ evento do token | 200 | 404 `Evento não encontrado` |
| `GET /v1/memory?hidden=true` convidado do evento | 200 com as ocultas | 200 só com as visíveis (o filtro do convidado é forçado para `hidden=false`) |
| `POST /v1/memory/download` sem token | 200 com o arquivo | 401 |
| `POST /v1/memory/download` com memória alheia ou, para convidado, oculta | 200 com o arquivo | 404 `Memória não encontrada` |
| `PUT /v1/event/:id` multipart com `userId=''` (organizador comum) | 400 `usuário informado não é válido` | 200 (campo vazio tratado como ausente) |

**Quem consome na Web**

- `GET /event/:id`: `useFindEventById` (`apps/web/src/shared/hooks/useFindEventById.ts:6-20`) no layout de
  `/painel/eventos/[id]`, que já trata a ausência de evento com a tela "Evento não encontrado"
  (`[id]/layout.tsx:23-43`). Sem mudança.
- `GET /memory`: `useInfiniteMemoryQuery` em três telas. No painel (`detalhes`, `apresentar`) o `useApi()`
  devolve o `client`, que manda `Authorization: Bearer` (`apps/web/src/lib/clients/client.ts:56-69`); na
  galeria do convidado (`evento/[slug]/(pages)/fotos/page.tsx:30-36`) devolve o `eventClient`, que manda
  `event-token` (`apps/web/src/lib/clients/event.ts:156-167`), porque o prefixo da rota é `evento`
  (`useApi.ts:22-53`). Os dois headers já chegam à API: **nenhuma mudança na Web**.
- `POST /memory/download`: `useMemoryCrud().downloadMemoryMutation`, usado no painel
  (`detalhes/page.tsx:92`, `ActionBar`) e no Polaroid da galeria do convidado
  (`Pollaroid/index.tsx:157-163`). Mesmo raciocínio: o `useApi()` escolhe o client certo. Sem mudança.
- `PUT /memory/:id` e `/bulk`: só o painel (`useMemoryCrud.ts:69-79`).
- `GET /event/guest/:id`: `EventContext.tsx:59`, chamado com o id do evento do próprio convidado.

**Ordem de deploy.** A API publica no merge; a Web, pela Vercel. Como a Web não muda nada que dependa da API
nova (a correção da tela de edição funciona com a API velha e a nova), qualquer ordem serve. A tolerância a
`userId=''` na API (D6) cobre o intervalo em que a Web antiga ainda está publicada.

**Erro com identificador estável:** N/A. A Web não reage de forma específica a nenhum destes erros; ela
mostra a `message` ou, no caso do evento, a tela de "não encontrado".

---

## 4. API

### 4.1 Guard dual: `JwtUserOrEventAuthGuard` (reaproveitável)

Hoje cada rota aceita um público só (`jwtAuth.guard.ts`, `jwtEventAuth.guard.ts`). `GET /memory` e
`POST /memory/download` atendem os dois, e as specs `guest-identity` e `guest-challenges-ranking` vão
precisar da mesma coisa.

Regra do guard, em `apps/api/src/shared/guards/jwtUserOrEventAuth.guard.ts`:

1. Header `authorization` presente → delega ao `JwtAuthGuard` (preenche `request.user`). Token inválido → 401,
   sem tentar o do convidado.
2. Senão, header `event-token` presente → delega ao `JwtEventAuthGuard` (preenche `request.event`).
3. Nenhum dos dois → 401 `Autenticação necessária`.

Composição por instância (`new JwtAuthGuard()`, `new JwtEventAuthGuard()`), não por
`AuthGuard([JWT_DEFAULT_STRATEGY, JWT_EVENT_STRATEGY])`: com várias estratégias o passport grava o resultado
sempre em `request.user`, e um `Event` cairia no lugar onde o `@GetUser()` espera um `User`. Compondo os dois
guards, `@GetUser()` e `@GetEvent()` continuam significando o que significam hoje.

`EventEndAtGuard` continua compatível: ele lê `request.event` e pode ser empilhado depois do guard dual nas
rotas futuras que só valem durante a festa. Nesse caso ele precisa deixar passar quando `request.event` não
existe e `request.user` existe (organizador); isso fica para a spec que precisar, não entra aqui.

### 4.2 Quem chama: `@GetRequester()` e os campos do DTO

Novo decorator `apps/api/src/shared/decorators/getRequester.decorator.ts` que devolve
`{ user?: User; event?: Event }` a partir do request. O controller traduz isso para os campos ocultos que o
repo já usa em `deleteMemory`/`deleteBulkMemory`:

```ts
@ApiHideProperty() userId?: string;
@ApiHideProperty() isAdmin?: boolean;
@ApiHideProperty() guestEventId?: string;   // novo: id do evento do token do convidado
```

O service decide pela presença de `guestEventId` (convidado) ou `userId` (organizador). Esse é o contrato
que as specs seguintes reaproveitam: guard dual + `@GetRequester()` + os três campos.

### 4.3 Regra de dono reutilizável

A comparação `event.userId.toValue() === userId` já aparece em quatro lugares (`updateEvent.service.ts:37`,
`deleteMemory.service.ts:32`, `deleteBulkMemory.service.ts:70`, `syncEventPayment`) e este plano soma mais
oito. Pela política ("3+ lugares → componente compartilhado"), ela vira um método puro da entidade:

```ts
// apps/api/src/module/event/domain/event/event.ts
public isOwnedBy(userId?: string): boolean {
  return !!userId && this.userId.toValue() === userId;
}
```

Os usos já existentes **não** são reescritos (mudança mínima); os novos usam o método. As checagens de
memória precisam do evento de cada memória; o padrão é o do `deleteBulkMemory.service.ts:66-71`
(`eventRepo.findByIds` com os `eventId` distintos).

### 4.4 Rota a rota

| Rota | Guard | Regra no service |
|---|---|---|
| `GET /event/:id` | `JwtAuthGuard` (já) | não admin e `!event.isOwnedBy(userId)` → `NotFound('Evento não encontrado')` |
| `PUT /event/:id` | `JwtAuthGuard` (já) | dono já checado; só a tolerância a `userId=''` no DTO (D6) |
| `DELETE /event/:id` | `JwtAuthGuard` (já) | não admin e não dono → `DeleteEventErrors.NotFoundError` (404). Checagem **antes** da de `IN_PROGRESS` |
| `PUT /event/:eventId/config/:id` | `JwtAuthGuard` (já) | carrega o evento; não admin e não dono → `NotFound('Configuração do evento não encontrada')` (mesma mensagem do caso existente) |
| `GET /event/guest/:id` | `JwtEventAuthGuard` (já) | `id !== event do token` → `NotFound('Evento não encontrado')` |
| `GET /memory/:id` | `JwtAuthGuard` (já) | memória existe; não admin e evento não é do usuário → `NotFound('Memória não encontrada')` |
| `PUT /memory/:id` | `JwtAuthGuard` (já) | igual ao anterior, antes de qualquer escrita ou troca de arquivo |
| `PUT /memory/bulk` | `JwtAuthGuard` (já) | checa **todas** antes de alterar qualquer uma; alguma alheia ou inexistente → `NotFound('Algumas memórias não foram encontradas, atualize a página e tente novamente')`. Mesma mensagem do `deleteBulkMemory` |
| `GET /memory` | **novo** `JwtUserOrEventAuthGuard` | organizador: evento existe e (admin ou dono), senão `NotFound('Evento não encontrado')`; filtros como hoje. Convidado: `eventId` ≠ `guestEventId` → mesmo 404; `hidden` forçado para `false` |
| `POST /memory/download` | **novo** `JwtUserOrEventAuthGuard` | organizador: todas as memórias de eventos dele (ou admin). Convidado: todas do evento do token e `hidden=false`. Falhou → `NotFound('Memória não encontrada')`. Checagem antes de abrir qualquer stream do S3 |

Pontos de atenção:

- **Atualização em massa sem escrita parcial.** Hoje `updateBulkMemory` chama `updateMemory.execute` em
  loop (`updateBulkMemory.service.ts:25-28`). Se a checagem ficar só dentro do `updateMemory`, a memória 1
  é alterada e a 2 estoura 404 no meio. O controller já roda tudo em `transactionManager.run`
  (`updateBulkMemory.controller.ts:26`), então a transação desfaria a escrita no banco, mas não a troca de
  arquivo no S3. Por isso a checagem em lote vem **antes** do loop, no `updateBulkMemory.service`, e o
  `updateMemory` também checa (ele é rota própria).
- **Download parcial hoje.** `findAllForDownload` devolve só os ids que existem, e o service baixa o que
  achou (`downloadMemories.service.ts:58-68`). Esse comportamento continua para id inexistente (sem
  mudança de contrato). A regra nova só olha as memórias encontradas: se **alguma** for de evento alheio
  (ou, para convidado, oculta), a requisição inteira responde 404. Assim ninguém monta um ZIP misturando
  fotos próprias com fotos de outro evento.
- **Mensagens.** Seguem a regra da spec ("Evento não encontrado", "Memória não encontrada") e reaproveitam
  as frases que já existem no módulo.
- **Admin.** Passa em todas as checagens do organizador. O admin não tem `event-token`, então não cai na
  regra do convidado.

### 4.5 Erros novos

| Classe | Arquivo | Base | Status | Mensagem |
|---|---|---|---|---|
| `FindEventByIdErrors.NotFound` | `findEventById/findEventById.error.ts` (novo) | `GenericErrors.NotFound` | 404 | `Evento não encontrado` |
| `FindEventByIdForGuestErrors.NotFound` | `findEventByIdForGuest/findEventByIdForGuest.error.ts` (novo) | `NotFound` | 404 | `Evento não encontrado` |
| `UpdateEventConfigErrors.NotFound` | `updateEventConfig/updateEventConfig.error.ts` (novo) | `NotFound` | 404 | `Configuração do evento não encontrada` |
| `FindMemoryByIdErrors.MemoryNotFound` | `findMemoryById/findMemoryById.error.ts` (novo) | `NotFound` | 404 | `Memória não encontrada` |
| `UpdateMemoryErrors.MemoryNotFound` | `updateMemory/updateMemory.error.ts` (novo) | `NotFound` | 404 | `Memória não encontrada` |
| `UpdateBulkMemoryErrors.MemoriesNotFound` / `.MaxMemoryIdsToUpdateExceeded` | `updateBulkMemory/updateBulkMemory.error.ts` (novo) | `NotFound` / `InvalidParam` | 404 / 400 | frase do `deleteBulkMemory` / frase atual do limite de 30 |
| `ListMemoriesErrors.EventNotFound` | `listMemories/listMemories.error.ts` (novo) | `NotFound` | 404 | `Evento não encontrado` |
| `DownloadMemoriesErrors.MemoryNotFound` | `downloadMemories.error.ts` (existe; classe nova) | `NotFound` | 404 | `Memória não encontrada` |
| 401 do guard dual | `jwtUserOrEventAuth.guard.ts` | `UnauthorizedException` | 401 | `Autenticação necessária` |

Os `GenericErrors.NotFound(...)` inline de hoje (`findEventById.service.ts:17`, `findMemoryById.service.ts:17`,
`updateMemory.service.ts:25`, `updateEventConfig.service.ts:23`) migram para as classes acima, como manda o
`apps/api/CLAUDE.md`. Mensagem e status não mudam.

---

## 5. Front-end

### 5.1 Galeria do convidado, apresentação e painel

Sem mudança de código (§3). O risco está no comportamento: se o guard dual rejeitar o `event-token`, a
galeria quebra no meio da festa. Isso é coberto por e2e (§7) e pela passada do `/test` (§8).

### 5.2 Sessão expirada em rota pública

`GET /memory` sem token passa a responder 401. O `client.ts:76-92` limpa os cookies e dispara
`auth:session-expired` em qualquer 401. Nenhuma tela pública chama `GET /memory` sem token hoje (o
`useInfiniteMemoryQuery` só roda no painel e na galeria do convidado), então o caminho não é exercitado. Não
há mudança; fica no `/test` como verificação de não regressão.

### 5.3 Dark mode, mobile, SEO

N/A: nenhuma superfície nova.

### 5.4 O 400 ao editar o próprio evento

Cadeia, por leitura do código da `main`:

1. `editar/page.tsx:51` faz `reset` com `userId: undefined` para quem não é admin.
2. `editar/page.tsx:36` monta o payload com `userId: data.userId ?? undefined`: a **chave** `userId` existe,
   com valor `undefined`. A linha 39 só sobrescreve para admin.
3. `formDataHelper.ts:21` transforma `null`/`undefined` em `''` e faz `formData.append('userId', '')`.
4. `createEvent.dto.ts:64-66` valida `userId` com `@IsOptional()` + `@ValidatedUUID('usuário')`.
   `IsOptional` só pula `null` e `undefined`; `''` vai para o `IsUUID`, que falha com
   `usuário informado não é válido` (`validatedTypes.decorator.ts:104-106`).
5. O `ValidationPipe` responde 400 antes do controller, que zeraria o `userId` do não admin
   (`updateEvent.controller.ts:40-44`).

O mesmo vale para `status` (`editar/page.tsx:37`): para organizador comum o `reset({...event})` preenche o
status atual, então hoje não quebra, mas a chave sai vazia se o evento vier sem status.

O `/develop` **reproduz antes de corrigir**, na `main` desta branch, por e2e: `PUT /v1/event/:id` multipart
com `name`, `startAt`, `endAt` e `userId=''`, token de organizador comum dono do evento → espera-se 400
`usuário informado não é válido`. Se **não** reproduzir, a correção da Web e da API desta seção sai do diff,
o achado volta para a spec do trial e isso é registrado no `handoff.md`.

Correção (D5, D6):

- **Web**, `editar/page.tsx`: tirar as linhas 36 e 37. As linhas 39 e 40 já incluem `userId` e `status`
  quando têm valor. O payload do organizador comum deixa de levar as chaves vazias. `buildFormData` não é
  tocado (raio: todo formulário com `FormData`).
- **API**, `UpdateEventDTO`: redeclarar `userId` com `@Transform` que converte `''` em `undefined` antes do
  `@IsOptional`. Só o update muda; o `CreateEventDTO` fica como está. Isso deixa a API tolerante à Web
  antiga durante o deploy e a qualquer outro cliente que mande o campo vazio.

---

## 6. Autorização e segurança

### 6.1 Camadas

A regra mora só na API (guard + service). O `proxy.ts` e o `EventContext` da Web não mudam: esconder
botão nunca foi a proteção.

### 6.2 Matriz de acesso depois da mudança

| Rota | Sem token | Organizador dono | Outra conta | Admin | Convidado do evento | Convidado de outro evento |
|---|---|---|---|---|---|---|
| `GET /event/:id` | 401 | 200 | 404 | 200 | 401 | 401 |
| `PUT /event/:id` | 401 | 200 | 404 (já) | 200 | 401 | 401 |
| `DELETE /event/:id` | 401 | 204 | 404 | 204 | 401 | 401 |
| `PUT /event/:eventId/config/:id` | 401 | 200 | 404 | 200 | 401 | 401 |
| `GET /event/guest/:id` | 401 | 401 | 401 | 401 | 200 | 404 |
| `GET /memory/:id` | 401 | 200 | 404 | 200 | 401 | 401 |
| `PUT /memory/:id` e `/bulk` | 401 | 200 | 404 | 200 | 401 | 401 |
| `GET /memory?eventId=` | 401 | 200 (tudo) | 404 | 200 (tudo) | 200 (só visíveis) | 404 |
| `POST /memory/download` | 401 | 200 | 404 | 200 | 200 (só visíveis) | 404 |

Fora da matriz: `GET /event/slug/:slug` segue público de propósito (é a porta de entrada do convidado).

### 6.3 LGPD

O ganho é direto: foto oculta deixa de sair para qualquer um com o id do evento, e o ZIP deixa de ser
público. A spec deixa como "a pesquisar" o que a ANPD diz sobre incidente por falha de controle de acesso;
isso continua fora deste plano.

### 6.4 Exposição até o merge

Tudo isto está em produção. Pela decisão do usuário (base na `main`), não há espera pela branch do trial.
Quando ela for mergeada, os conflitos esperados ficam em `deleteMemory`/`deleteBulkMemory` (a `main` já
tem a mesma regra) e em `updateEvent` (DTO).

---

## 7. Testes

Unit (`*.service.spec.ts`, fakes) cobre regra de negócio e cada `throw`. e2e só onde o objeto é HTTP: o guard
novo montado no Fastify, o `ValidationPipe` com multipart e a consulta real com `hidden`.

### 7.1 Unit

| Arquivo | Casos |
|---|---|
| `findEventById.service.spec.ts` (novo) | dono 200; outra conta `NotFound`; admin vê de outro; inexistente `NotFound` |
| `deleteEvent.service.spec.ts` (existe) | + outra conta `NotFound` sem chamar `delete`; admin apaga de outro; checagem de dono antes de `IN_PROGRESS` |
| `updateEventConfig.service.spec.ts` (novo) | dono; outra conta; admin; config de outro evento (regra atual) |
| `findEventByIdForGuest.service.spec.ts` (novo) | id igual ao do token; id diferente `NotFound` |
| `findMemoryById.service.spec.ts` (novo) | dono; outra conta; admin; inexistente |
| `updateMemory.service.spec.ts` (existe) | + outra conta `MemoryNotFound` sem chamar `replaceFileService` nem `update`; admin |
| `updateBulkMemory.service.spec.ts` (novo) | todas do dono; uma alheia → `MemoriesNotFound` e **nenhum** `update` chamado; id inexistente; acima de 30; admin |
| `listMemories.service.spec.ts` (novo) | dono com `hidden=true`; outra conta `EventNotFound`; admin; convidado do evento recebe só visíveis mesmo pedindo `hidden=true`; convidado com `eventId` de outro evento `EventNotFound` |
| `downloadMemories.service.spec.ts` (existe) | + organizador com memória alheia `MemoryNotFound` sem chamar `getFile`; convidado com memória oculta; convidado com memória de outro evento; admin |
| `event.spec.ts` ou junto do service | `isOwnedBy` com id igual, diferente e `undefined` |

### 7.2 e2e

| Arquivo | O que prova que o unitário não prova |
|---|---|
| `listMemories.controller.e2e-spec.ts` (novo) | guard dual no HTTP: sem token 401; Bearer do dono 200 com ocultas; Bearer de outra conta 404; `event-token` do evento 200 sem ocultas com `?hidden=true` (consulta Prisma real); `event-token` de outro evento 404; header `authorization` inválido não cai para o `event-token` (401) |
| `downloadMemories.controller.e2e-spec.ts` (existe, reescrever) | sem token 401; convidado de outro evento 404; dono 200 com S3 mockado (`S3StorageService.prototype.getFile`). Hoje o teste usa memórias de evento alheio e espera 201: passa a usar evento do usuário autenticado |
| `findEventById.controller.e2e-spec.ts` (novo) | dono 200, outra conta 404, admin 200, `event-token` 401 |
| `deleteEvent.controller.e2e-spec.ts` (existe) | o caso atual apaga evento alheio e espera 204: passa a usar evento do dono; + outra conta 404 com o evento intacto no banco |
| `updateEvent.controller.e2e-spec.ts` (existe, hoje com o único caso desligado em `:39-41`) | **reprodução do 400**: multipart do painel com `userId=''` por organizador comum dono → 200 depois da correção; outra conta 404 com o evento intacto. O caso desligado continua como está (fora do escopo) |
| `updateMemory.controller.e2e-spec.ts` (existe) | os dois casos usam `insertFakeMemory()` sem `eventId`, ou seja, evento de outra conta (`fakeMemory.ts:32-35`): passam a criar a memória num evento do usuário autenticado; + outra conta 404 |

Helper de teste: `getAuthenticatedEvent.ts:17-19` assina o token do convidado com `JWT_SECRET`, mas a
estratégia valida com `JWT_EVENT_SECRET` (`configuration.ts:16`, `jwtEvent.strategy.ts:198`). No CI os três
segredos valem `ci-secret` (`.github/workflows/ci.yml:107-109`), por isso passa lá; no `.env` local eles são
diferentes e todo e2e de convidado daria 401. O helper passa a usar `JWT_EVENT_SECRET` e ganha um parâmetro
opcional de evento (ou um `generateEventToken(eventId)`), para o caso "convidado de outro evento".

Comandos: `pnpm --filter @qinstante/api test`, `pnpm test:e2e` (Postgres local de pé).

---

## 8. O que o `/test` vai percorrer

**Limite do ambiente:** o `.env` local tem as chaves da AWS vazias. Upload de memória (`POST /memory`) e o
conteúdo do download dependem do S3. As memórias de QA entram por seed no Postgres local (linha em
`memory_model` + `file_model` com `url` apontando para imagem de teste pública ou do próprio repo), não pela
câmera do convidado.

| # | Fluxo | Frente | Como produzir | Observável |
|---|---|---|---|---|
| 1 | Organizador comum edita o próprio evento pelo painel e salva | `(painel)` | conta `qa-ownership-owner@example.com`, evento `qa-ownership` | sem alerta de erro; redireciona para `/painel/eventos`; nome novo na lista. **Rodar antes da correção** se possível, para registrar o 400 |
| 2 | Outra conta abre `/painel/eventos/<id do evento alheio>/editar` | `(painel)` | segunda conta `qa-ownership-other@example.com` | tela "Evento não encontrado"; `PUT` por `curl` com o token dessa conta → 404, evento intacto |
| 3 | Dono abre `detalhes`, oculta uma foto, mostra de novo, seleciona e baixa | `(painel)` | seed com 3 memórias, 1 oculta | grade carrega; ocultar/mostrar funciona; download: 🔒 sem S3 (esperado erro `Nenhum arquivo encontrado para download` **depois** da checagem, não 401/404) |
| 4 | Dono abre `apresentar` | `(painel)` | mesmo seed | fotos visíveis aparecem; a oculta não |
| 5 | Convidado abre a galeria `/evento/<slug>/fotos` | `(event)` | link de acesso do evento (`?t=`) | só as 2 visíveis; botão "Baixar" do Polaroid chega à API com `event-token` e não recebe 401/404 (conteúdo 🔒 sem S3) |
| 6 | `curl` sem token em `GET /v1/memory?eventId=<id>&hidden=true` | API | — | 401 |
| 7 | `curl` com `event-token` do evento A em `GET /v1/memory?eventId=<B>` e `POST /v1/memory/download` com memória de B | API | segundo evento `qa-ownership-b` | 404 nos dois |
| 8 | `curl` com `event-token` do evento A em `GET /v1/memory?eventId=<A>&hidden=true` | API | — | só visíveis |
| 9 | Admin abre evento de terceiro no painel e edita | `(painel)` | conta admin de dev | 200, edição salva |
| 10 | `DELETE /v1/event/<id>` e `PUT /v1/event/<id>/config/<cid>` com token de outra conta | API | — | 404, nada muda |

Combinações: fluxos 1 a 5 em 375 px e 1440 px, light e dark. Não há superfície nova; o tema serve para
confirmar que nada regrediu na grade e no modal.

🔒 **Não verificável localmente:** conteúdo do ZIP e da foto baixada (sem bucket); upload pelo convidado.
O e2e com `getFile` mockado cobre o caminho feliz do download.

---

## 9. Critérios de aceite (rascunho para o `/test`)

O `/test` gera o `criterios-aceite.md` no formato §9.1 a partir daqui:

1. Outra conta recebe 404 em `GET`, `PUT` e `DELETE /event/:id` e em `PUT /event/:eventId/config/:id`, e o
   evento não muda; admin acessa e altera qualquer evento.
2. Outra conta recebe 404 em `GET /memory/:id`, `PUT /memory/:id` e `PUT /memory/bulk`; no bulk, nenhuma
   memória muda quando uma delas é alheia.
3. `GET /memory` e `POST /memory/download` sem token respondem 401.
4. Convidado lista só fotos visíveis do evento do token, mesmo pedindo `hidden=true`; com `eventId` de outro
   evento recebe 404.
5. Convidado não baixa foto oculta nem de outro evento (404); baixa foto visível do próprio evento.
6. Convidado com token do evento A recebe 404 em `GET /event/guest/<B>`.
7. Organizador comum salva a edição do próprio evento pelo painel, sem 400; o `PUT` multipart com
   `userId=''` responde 200.
8. Painel (detalhes, apresentar, ocultar, baixar) e galeria do convidado continuam funcionando para o dono e
   para o convidado do evento.

---

## 10. Blueprint técnico

### 10.1 Ordem de implementação e de commit

1. `apps/api` — guard dual + decorator + `Event.isOwnedBy` + correção do helper de e2e.
2. `apps/api` — rotas de evento (`findEventById`, `deleteEvent`, `updateEventConfig`,
   `findEventByIdForGuest`) com specs.
3. `apps/api` — rotas de memória (`findMemoryById`, `updateMemory`, `updateBulkMemory`) com specs.
4. `apps/api` — `listMemories` e `downloadMemories` com o guard dual, specs e e2e.
5. `apps/api` — reprodução do 400 (e2e) e tolerância a `userId=''` no `UpdateEventDTO`.
6. `apps/web` — `editar/page.tsx`.
7. Docs — `docs/PRE-PRODUCTION.md` §3 (pendência resolvida) e o aviso de `apps/api/CLAUDE.md:123`.
8. `docs/features/event-memory-ownership-checks/` por último.

Sem schema, migration, mapper ou DTO de saída novos.

### 10.2 Guard

```ts
// apps/api/src/shared/guards/jwtUserOrEventAuth.guard.ts
@Injectable()
export class JwtUserOrEventAuthGuard implements CanActivate {
  private readonly userGuard = new JwtAuthGuard();
  private readonly eventGuard = new JwtEventAuthGuard();

  canActivate(context: ExecutionContext) {
    const { headers } = context.switchToHttp().getRequest();

    if (headers.authorization) {
      return this.userGuard.canActivate(context);
    }

    if (headers['event-token']) {
      return this.eventGuard.canActivate(context);
    }

    throw new UnauthorizedException('Autenticação necessária');
  }
}
```

```ts
// apps/api/src/shared/decorators/getRequester.decorator.ts
export interface Requester {
  user?: User;
  event?: Event;
}

export const GetRequester = createParamDecorator((_: unknown, ctx: ExecutionContext): Requester => {
  const { user, event } = ctx.switchToHttp().getRequest();

  return { user, event };
});
```

Exportar o decorator em `shared/decorators/index.ts`. Unit do guard opcional (o e2e de `listMemories` prova
o comportamento no Fastify).

### 10.3 `listMemories`

```diff
 // listMemories.controller.ts
 @Controller('/memory')
 @ApiTags('memory')
-/**
- * @todo set guard after custom guard is implemented (...)
- */
+@UseGuards(JwtUserOrEventAuthGuard)
 export class ListMemoriesController {
   @Get()
   @ApiListResponse(MemoryDTO)
-  async handle(@ValidatedQuery() query?: ListMemoriesDTO) {
-    const result = await this.useCase.execute(query);
+  async handle(@GetRequester() { user, event }: Requester, @ValidatedQuery() query?: ListMemoriesDTO) {
+    const result = await this.useCase.execute({
+      ...query,
+      userId: user?.id.toValue(),
+      isAdmin: user?.type.value === UserTypeEnum.ADMIN,
+      guestEventId: event?.id.toValue(),
+    });
```

```ts
// listMemories.service.ts
async execute({ eventId, userId, isAdmin, guestEventId, ...params }: ListMemoriesDTO) {
  if (guestEventId) {
    if (guestEventId !== eventId) throw new ListMemoriesErrors.EventNotFound();

    return this.memoryRepo.listWithFiles(eventId, { ...params, hidden: false });
  }

  if (!isAdmin) {
    const event = await this.eventRepo.findById(eventId);

    if (!event?.isOwnedBy(userId)) throw new ListMemoriesErrors.EventNotFound();
  }

  return this.memoryRepo.listWithFiles(eventId, params);
}
```

`ListMemoriesModule` passa a importar o `EventRepositoryFactory` (já usado em `findEventById.module.ts:6-9`).
`ListMemoriesDTO` ganha os três campos `@ApiHideProperty()`.

Exemplo, convidado:

```http
GET /v1/memory?eventId=6f1c…&hidden=true&page=1&limit=20
event-token: <token do evento 6f1c…>
```

```json
{
  "data": [{ "id": "a1…", "eventId": "6f1c…", "hidden": false, "file": { "url": "https://…" } }],
  "meta": { "total": 2, "page": 1, "limit": 20, "pages": 1, "hasNextPage": false }
}
```

Sem token: `401 { "message": "Autenticação necessária", "statusCode": 401 }`.

### 10.4 `downloadMemories`

```diff
 @Controller('/memory/download')
 @ApiTags('memory')
-// TODO(security): rota sem guard — ...
+@UseGuards(JwtUserOrEventAuthGuard)
 export class DownloadMemoriesController {
   @Post()
-  async handle(@ValidatedBody() body: DownloadMemoriesDTO) {
-    const { stream, contentType, filename } = await this.useCase.execute(body);
+  async handle(@GetRequester() { user, event }: Requester, @ValidatedBody() body: DownloadMemoriesDTO) {
+    const { stream, contentType, filename } = await this.useCase.execute({
+      ...body,
+      userId: user?.id.toValue(),
+      isAdmin: user?.type.value === UserTypeEnum.ADMIN,
+      guestEventId: event?.id.toValue(),
+    });
```

```ts
// downloadMemories.service.ts, logo depois do filledArray(memories)
await this.assertCanDownload(memories, dto);

private async assertCanDownload(memories: Memory[], { userId, isAdmin, guestEventId }: DownloadMemoriesDTO) {
  if (guestEventId) {
    const allVisibleFromGuestEvent = memories.every(
      (memory) => memory.eventId.toValue() === guestEventId && !memory.hidden,
    );

    if (!allVisibleFromGuestEvent) throw new DownloadMemoriesErrors.MemoryNotFound();

    return;
  }

  if (isAdmin) return;

  const eventIds = [...new Set(memories.map(({ eventId }) => eventId.toValue()))];
  const events = await this.eventRepo.findByIds(eventIds);
  const ownsAll = events.length === eventIds.length && events.every((event) => event.isOwnedBy(userId));

  if (!ownsAll) throw new DownloadMemoriesErrors.MemoryNotFound();
}
```

O `registerLogService` recebe `payload: { ...dto }` (`downloadMemories.service.ts:113`): com os campos novos,
o log passa a levar `userId`/`guestEventId`, que são ids internos, não PII nem token. Aceitável.

### 10.5 Memória do organizador

```ts
// updateMemory.service.ts — depois de achar a memória, antes de Memory.create
if (!dto.isAdmin) {
  const event = await this.eventRepo.findById(currentMemory.eventId);

  if (!event?.isOwnedBy(dto.userId)) throw new UpdateMemoryErrors.MemoryNotFound();
}
```

`UpdateMemoryDTO` ganha `userId?`/`isAdmin?` com `@ApiHideProperty()`; o controller passa
`@GetUser()`. Como `UpdateBulkMemoryMemoryDTO` estende `UpdateMemoryDTO`, o `whitelist` não deixa o cliente
injetar `userId`/`isAdmin` por item: os campos não têm decorator de validação e são removidos do body
(`validatedRequest.decorator.ts:11-13`). O `updateBulkMemory.service` os preenche a partir do usuário
autenticado, item por item, depois da checagem em lote:

```ts
// updateBulkMemory.service.ts
async execute({ memories, userId, isAdmin }: UpdateBulkMemoryDTO) {
  if (memories.length > LIMIT_MEMORY_IDS_TO_UPDATE) throw new UpdateBulkMemoryErrors.MaxMemoryIdsToUpdateExceeded(...);

  const ids = memories.map(({ id }) => id);
  const found = await this.memoryRepo.findAllByIds(ids);

  if (found.length !== ids.length) throw new UpdateBulkMemoryErrors.MemoriesNotFound();
  if (!isAdmin && !(await this.ownsAllEvents(found, userId))) throw new UpdateBulkMemoryErrors.MemoriesNotFound();

  for (const memory of memories) {
    updatedIds.push(await this.updateMemory.execute({ ...memory, userId, isAdmin }));
  }
}
```

`UpdateBulkMemoryDTO` ganha `userId?`/`isAdmin?` com `@ApiHideProperty()` no nível de cima, e o
`updateBulkMemory.controller.ts` passa a receber `@GetUser()` para preenchê-los, como o
`deleteBulkMemory.controller.ts:28-33` já faz.

`findMemoryById` segue o mesmo desenho do `updateMemory`, com `@GetUser()` no controller. Os modules de
`updateMemory`, `updateBulkMemory` e `findMemoryById` passam a importar `EventRepositoryFactory` e
`MemoryRepositoryFactory` conforme o que cada service injeta.

### 10.6 Evento

```ts
// findEventById.service.ts
async execute({ id, userId, isAdmin }: FindEventByIdDTO) {
  const event = await this.eventRepo.findCompleteById(id);

  if (!event || (!isAdmin && !event.isOwnedBy(userId))) throw new FindEventByIdErrors.NotFound();

  return event;
}
```

`deleteEvent` igual, com a checagem de dono antes da de `IN_PROGRESS` (assim outra conta não descobre se o
evento está em andamento). `updateEventConfig`: injeta `IEventRepository`, carrega o evento pelo `eventId`
da URL e aplica a mesma regra; o module importa o `EventRepositoryFactory`. `findEventByIdForGuest`: o
controller passa `@GetEvent()` e o service compara `id` com o id do evento do token antes de buscar.

Para cada um, um DTO interno com `@ApiHideProperty()` (`id`, `userId`, `isAdmin`), no padrão de
`deleteMemory/dto/deleteMemory.dto.ts`.

### 10.7 `UpdateEventDTO`

```diff
 export class UpdateEventDTO extends PartialType(CreateEventDTO) {
   @ApiHideProperty()
   id: string;
+
+  @IsOptional()
+  @Transform(({ value }) => (value === '' ? undefined : value))
+  @ValidatedUUID('usuário')
+  userId?: string;
```

Conferir no e2e que o `@Transform` roda antes do `@IsOptional` com o `ValidationPipe({ transform: true })`
(o class-transformer aplica o transform ao instanciar, e só depois o class-validator valida).

### 10.8 Web

```diff
 // apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/editar/page.tsx
             updateEventMutation.mutate({
                 ...data,
                 slug: isAdmin ? data.slug : event.slug,
                 id: event.id,
                 startAt: data.dates[0]!,
                 endAt: data.dates[1]!,
-                userId: data.userId ?? undefined,
-                status: data.status ? (data.status as EventStatusEnum) : undefined,
                 image: data?.image?.[0]?.originFileObj,
                 ...(isAdmin && data.userId && { userId: data.userId }),
                 ...(data.status && { status: data.status as EventStatusEnum }),
             });
```

Atenção: `...data` ainda traz `userId` do formulário. Para o organizador comum ele vem `undefined` do
`reset` (linha 51), e o `buildFormData` o converteria em `''`. O `/develop` confere o objeto final:
se `userId` continuar presente como chave, a remoção precisa ser explícita
(`const { userId, status, ...rest } = data`) antes do spread. O mesmo vale para `status`.

### 10.9 Docs

- `docs/PRE-PRODUCTION.md` §3: marcar como resolvido no código (guard dual), com o `curl` de verificação já
  escrito lá. Não é ação manual.
- `apps/api/CLAUDE.md:123`: trocar o aviso do download sem guard pela linha do guard dual na tabela de
  autorização (`organizador ou convidado | JwtUserOrEventAuthGuard | @GetRequester()`).

### 10.10 Variáveis de ambiente

Nenhuma.

### 10.11 Pré-requisitos manuais de infra

Nenhum.

---

## 11. Decisões tomadas no modo autônomo

| # | Decisão | Alternativa descartada | Por quê |
|---|---|---|---|
| D1 | Uma rota por recurso (`GET /memory`, `POST /memory/download`) com guard dual | Rotas separadas por frente (`/memory/guest`, `/memory/download/guest`) | A Web já chama as rotas certas pelos dois clients sem mudança; rota nova obrigaria mexer em service, hook e telas. As specs seguintes reaproveitam o guard. A spec deixou a escolha para o `/analyze` |
| D2 | Incluir `DELETE /event/:id` no corte | Deixar como achado no backlog | Mesmo recurso, mesmo defeito, mais grave que os da spec (apaga o evento). A spec chama "rotas de evento" e põe fora só rotas fora de `event`/`memory`. Desvio pequeno, registrado |
| D3 | Incluir `PUT /event/:eventId/config/:id` | Achado | Mesmo motivo; a Web não usa a rota, então o risco de regressão é zero |
| D4 | Incluir `GET /event/guest/:id` | Achado | A spec diz "o convidado só acessa o evento do próprio token"; esta é a rota pela qual ele lê o evento |
| D5 | Corrigir o 400 na tela de edição | Corrigir no `buildFormData` | Pedido do usuário e risco da spec: o helper atende todo formulário com `FormData` |
| D6 | Também tolerar `userId=''` no `UpdateEventDTO` | Só a Web | API e Web publicam separadas; a API velha com a Web nova funciona, mas a Web velha com a API nova não, e o painel ficaria quebrado até a Vercel publicar. Raio: só o update |
| D7 | Convidado mantém o download, limitado a foto visível do próprio evento | Tirar o download do convidado | Recomendação da spec; tirar é decisão de produto |
| D8 | `Event.isOwnedBy` na entidade; usos antigos intactos | Helper em use case interno, ou reescrever os usos antigos | Regra pura cabe no domínio; reescrever o que já funciona é refatoração fora da tarefa |
| D9 | Bulk checa todas antes de alterar qualquer uma | Checagem só dentro do `updateMemory` | Evita troca de arquivo no S3 que a transação não desfaz |
| D10 | Download com memória alheia derruba a requisição inteira (404) | Baixar só as próprias e ignorar as outras | Mesmo padrão do `deleteBulkMemory`; ignorar em silêncio esconde a tentativa |
| D11 | Header `authorization` tem precedência no guard dual; token inválido não cai para o `event-token` | Tentar as duas estratégias em sequência | Regra previsível; nenhum client da Web manda os dois headers |
| D12 | Corrigir o segredo do `getAuthenticatedEvent` | Manter e rodar e2e de convidado só no CI | Sem a correção, o e2e de convidado falha localmente e o `/test` não reproduz o CI |

## 12. Perguntas em aberto

Nenhuma bloqueia o `/develop`. Ficam para o usuário confirmar no relatório:

1. **D2–D4 (escopo).** Incluir `DELETE /event/:id`, `PUT /event/:eventId/config/:id` e
   `GET /event/guest/:id`, que a spec não lista. **Recomendação:** incluir (adotado).
2. **D6.** Tolerar `userId=''` também na API, além da Web. **Recomendação:** sim (adotado).
3. **Spec desatualizada.** A §"O que já existe no repo" da spec diz que o delete de memória e a checagem de
   dono do `PUT /event/:id` só existem na branch do trial; na `main` de hoje já existem. **Recomendação:**
   o `/spec --sync` corrige ao arquivar a spec; nada a fazer agora.
4. **`memoryService.findByIdForGuest` da Web chama rota inexistente.** **Recomendação:** achado no backlog,
   fora deste diff.
