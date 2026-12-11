# Plano — Identificação do convidado por nome e telefone, com reentrada

- **Spec:** [`specs/guest-identity.md`](../../../../specs/guest-identity.md) (`approved`). O corte de MVP e as regras de negócio
  vêm dela e não são rediscutidos aqui.
- **Branch:** `api/feat/guest-challenges-ranking`, que já traz a correção `event-memory-ownership-checks`
  (`JwtUserOrEventAuthGuard`, `@GetRequester()`, `Event.isOwnedBy`).
- **Próxima spec na mesma branch:** [`guest-challenges-ranking`](../../../../specs/guest-challenges-ranking.md). A identidade
  foi desenhada para servir a ela (id estável por evento, nome para o ranking, `disqualifiedAt`, telefone
  legível até a anonimização).
- **Modo:** `/analyze` autônomo, 2026-12-10. As decisões seguem `cycle-policy` → spec → padrão do repo
  (`event`) → menor raio. Cada uma está em "Decisões" com a alternativa descartada.

## Resumo

O convidado que quiser participar informa nome, telefone e um aceite. A API cria (ou reencontra) um
registro `event_guest` por evento e devolve um novo `event-token` que carrega o `guestId`. Toda foto enviada
com esse token grava `memory.guest_id`. A reentrada usa o mesmo formulário: telefone já cadastrado com o
mesmo nome (sem acento, maiúscula ou espaço extra) devolve a mesma identidade; com outro nome, recusa com 409
sem dizer de quem é o telefone. As tentativas por telefone ficam contadas no próprio registro do convidado:
a partir da sexta em 15 minutos, 429. O organizador desclassifica por uma rota da API. Um job diário apaga o
telefone dos convidados de eventos cujo acesso expirou. Na Web, um cartão na tela de envio abre o formulário
num modal; quem não se identifica envia foto como hoje.

---

## 1. Contexto

### 1.1 Objetivo e corte

Dar ao convidado uma identidade opcional, por evento, que sobrevive à troca de celular, para que desafios,
ranking e, mais tarde, "minhas fotos" saibam quem enviou cada foto.

Corte de MVP (spec, "Proposta"), mapeado para este plano:

| Item da spec | Onde entra |
|---|---|
| Nome + telefone + aceite não pré-marcado; o acesso passa a carregar a identidade | `POST /v1/event-guest/identify`, token com `guestId` (§4.2, §4.4) |
| Reentrada com o mesmo nome e telefone | mesma rota; comparação por `GuestName.matches` (§4.3) |
| Foto do identificado vinculada; anônima continua | `memory.guest_id` nulo por padrão; `createMemory` lê o `guestId` do token (§4.5) |
| Limite de tentativas por telefone | contador no `event_guest`, 5 tentativas em 15 min, 429 depois (§4.3) |
| Organizador desclassifica | `PUT /v1/event-guest/:id/disqualification` (§4.6) |
| Telefone anonimizado quando o acesso expira | job diário `anonymizeExpiredEventGuests` (§4.7) |

### 1.2 Fora do escopo (da spec, mantido)

- Verificação por código (WhatsApp/SMS) ou link por e-mail.
- "Minhas fotos" e apagar a própria foto.
- Página de política de privacidade (vira pendência no `PRE-PRODUCTION.md`, §11).
- Revogação pedida pelo convidado antes do fim do evento. Nenhuma rota de exclusão do telefone a pedido
  entra aqui (ver "Perguntas em aberto", 2).
- Galeria pública com autor: `MemoryDTO` **não** ganha `guestId` nem nome.

Também fica fora, por decisão deste plano:

- **Tela de desclassificação no painel.** A spec diz que a tela vem da `guest-challenges-ranking` (ranking do
  organizador). Aqui entra só a rota da API, coberta por teste. O service e o hook da Web nascem com a tela,
  na próxima spec, na mesma branch (D9).

### 1.3 Público e frentes

| Público | Frente | O que muda |
|---|---|---|
| Convidado | `(event)`, tela de envio `evento/[slug]/(pages)/page.tsx` | cartão "Participar" + modal com o formulário; token trocado após identificar |
| Organizador | nenhuma tela nesta spec | rota de desclassificação na API |
| Job | `apps/api` | anonimização diária |

- **Plano pago:** não depende. O convidado só chega à tela de envio com evento `published`/`in_progress`
  (`validateEventAccess.service.ts:46`), o que já exige pagamento.
- **Estado do evento:** identificar exige `endAt` no futuro (`EventEndAtGuard`, `eventEndAt.guard.ts:25`).
  Antes do `startAt` funciona, como o envio de foto hoje. Depois do `availableUntil` o token expira e o
  `validateEventAccess` recusa (`validateEventAccess.service.ts:41`).

### 1.4 Receita, dependências e custo

- Sem efeito direto em checkout ou plano.
- Sem serviço externo, sem dependência nova, sem variável de ambiente nova (D6).
- Custo: uma tabela pequena (um registro por convidado que participa) e uma coluna nula em `memory`. Sem
  custo de S3 a mais.

### 1.5 Fontes

Lidos: a spec, `specs/guest-challenges-ranking.md`, `specs/research/guest-gamification.md`,
`.claude/cycle-policy.md`, `docs/feature-analysis-guide.md`, `apps/api/CLAUDE.md`, `apps/web/CLAUDE.md`,
`AGENTS.md`, `specs/magic-link-rate-limit.md` (para convergir o 429) e o review da correção anterior
(`docs/features/event-memory-ownership-checks/review/review.md`, que está no checkout da branch de origem
daquela correção e não neste worktree).

Referências não lidas: nenhuma. A spec não aponta Figma, print nem card.

---

## 2. Dados (Prisma + Postgres)

### 2.1 Model novo `EventGuestModel` (`apps/api/prisma/schema/event.prisma`)

| Campo | Tipo | Null | Default | Por quê |
|---|---|---|---|---|
| `id` | `Uuid` | não | `uuid()` | padrão |
| `eventId` → `event_id` | `Uuid` | não | — | dono; identidade vale por evento |
| `name` | `String` | não | — | como o convidado digitou, com `trim` e espaços colapsados. Fica após a anonimização (ranking congelado) |
| `phone` | `String` | **sim** | — | só dígitos, DDD + número (10 ou 11). `NULL` depois da anonimização |
| `consentedAt` → `consented_at` | `Timestamptz` | não | — | prova do aceite (LGPD art. 8º) |
| `disqualifiedAt` → `disqualified_at` | `Timestamptz` | sim | — | desclassificação pelo organizador; nulo = participa |
| `reentryAttempts` → `reentry_attempts` | `Int` | não | `0` | tentativas de reentrada na janela atual |
| `lastReentryAttemptAt` → `last_reentry_attempt_at` | `Timestamptz` | sim | — | início/renovação da janela de 15 min |
| `anonymizedAt` → `anonymized_at` | `Timestamptz` | sim | — | quando o telefone foi apagado; evita retrabalho e serve de auditoria |
| `createdAt`/`updatedAt`/`deletedAt` | `Timestamptz` | | | padrão do repo |

Nomes considerados: `EventGuestModel`/`event_guest` (escolhido: o registro é sempre do evento, e
`guest` sozinho colide com o `EventAccessTypeEnum.GUEST`) e `GuestModel`/`guest`. Para o contador:
`reentry_attempts` (escolhido) e `failed_attempts`, descartado porque a contagem inclui a tentativa certa
(§4.3).

Relações e índices:

- `event EventModel @relation(fields: [eventId], references: [id])` e `guests EventGuestModel[]` no
  `EventModel`.
- `@@unique([eventId, phone])`. Garante um convidado por telefone no evento. Telefones `NULL` (anonimizados)
  não colidem no Postgres. Não é índice parcial com `deleted_at` porque não há fluxo de exclusão (D4).
- O índice único já começa por `event_id`, então não há `@@index([eventId])` separado.
- `memories MemoryModel[]`.

### 2.2 Coluna nova em `MemoryModel` (`apps/api/prisma/schema/memory.prisma`)

- `guestId String? @map("guest_id") @db.Uuid` +
  `guest EventGuestModel? @relation(fields: [guestId], references: [id], onDelete: SetNull)`.
- Nula para toda memória existente e para toda foto anônima.
- **Sem índice** em `guest_id` nesta spec: nenhuma consulta desta entrega filtra por ele. A
  `guest-challenges-ranking` cria o índice se a consulta dela precisar (D5).
- `identifier` continua como está. É uma string livre que a Web nunca envia
  (`createMemory.dto.ts:9-11`); reaproveitá-la para o vínculo misturaria texto do cliente com chave
  estrangeira.

### 2.3 Consultas

| Consulta | Método | Índice |
|---|---|---|
| convidado por evento + telefone | `findByEventAndPhone(eventId, phone)` (`findFirst`, soft delete via `manager()`) | `event_guest_event_id_phone_key` |
| reservar tentativa de reentrada | `reserveReentryAttempt(id, now, windowStart)` (dois `update`, §4.3) | PK |
| zerar tentativas | `resetReentryAttempts(id)` | PK |
| criar sem estourar 500 em corrida | `createIfAbsent(guest)` (devolve `null` em `P2002`) | único |
| anonimizar expirados | `anonymizeExpired(referenceDate)` (`updateMany` com filtro na relação `event`) | sem índice novo; tabela pequena |

Sem paginação nesta spec. Listagem de convidados é da próxima.

### 2.4 Migration e deploy automático

Nome: `<timestamp>_event_guest_table` (gerada por `pnpm --filter @qinstante/api migration:create`). SQL
esperado:

```sql
-- CreateTable
CREATE TABLE "event_guest" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "consented_at" TIMESTAMPTZ NOT NULL,
    "disqualified_at" TIMESTAMPTZ,
    "reentry_attempts" INTEGER NOT NULL DEFAULT 0,
    "last_reentry_attempt_at" TIMESTAMPTZ,
    "anonymized_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "event_guest_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "memory" ADD COLUMN "guest_id" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "event_guest_event_id_phone_key" ON "event_guest"("event_id", "phone");

-- AddForeignKey
ALTER TABLE "event_guest" ADD CONSTRAINT "event_guest_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memory" ADD CONSTRAINT "memory_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "event_guest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
```

Impacto em produção:

- **Aditiva.** Tabela nova vazia e coluna nula. Nenhum dado existente muda; não há backfill.
- `ADD COLUMN` nulo sem default é só metadado no Postgres: não reescreve `memory`.
- O `ADD CONSTRAINT ... FOREIGN KEY` em `memory` toma lock `SHARE ROW EXCLUSIVE` e percorre a tabela para
  validar (todas as linhas com `guest_id` nulo). Bloqueia escrita em `memory` durante a varredura. Com o
  volume atual (milhares de linhas, não milhões) é questão de milissegundos a poucos segundos, e o deploy
  roda fora de festa. Se o `/develop` medir `memory` grande no Supabase, troca para `NOT VALID` +
  `VALIDATE CONSTRAINT` na mesma migration. Registrado em riscos.
- **Versão anterior da API** durante o deploy: não lê `event_guest` nem `memory.guest_id`; o Prisma Client
  antigo ignora coluna desconhecida. Convive.
- **Tokens antigos** (sem `guestId`) continuam válidos: o campo é opcional em todo lugar.
- Rollback: reverter o código basta. A migration pode ficar (tabela sem uso). Desfazer o schema seria
  migration nova (`DROP`), nunca edição desta.

---

## 3. Contrato API ↔ Web

### 3.1 Rotas

| Método e path | Guard | Entrada | Saída |
|---|---|---|---|
| `POST /v1/event-guest/identify` | `JwtEventAuthGuard` + `EventEndAtGuard` | `{ name, phone, acceptedTerms }` | `{ data: EventGuestDTO, meta: { token: EventTokenDTO, returning: boolean } }` |
| `PUT /v1/event-guest/:id/disqualification` | `JwtAuthGuard` | `{ disqualified: boolean }` | `{ data: { id } }` |
| `POST /v1/memory` (existente) | igual | igual | igual; a memória grava `guest_id` quando o token tem `guestId` |

Prefixo `/event-guest` e não `/event/guest/...`: `GET /event/guest/:id` já existe com `:id` = id do evento
(`findEventByIdForGuest`). Rota de convidado com `:id` de outra coisa no mesmo prefixo confundiria.

### 3.2 Exemplo — identificar

Requisição (header `event-token: <token anônimo>`):

```json
{ "name": "Ana Souza", "phone": "(11) 98888-7777", "acceptedTerms": true }
```

Resposta 201:

```json
{
  "data": {
    "id": "6f1c...",
    "eventId": "2b9e...",
    "name": "Ana Souza",
    "createdAt": "2026-12-10T21:03:00.000Z",
    "updatedAt": "2026-12-10T21:03:00.000Z",
    "deletedAt": null
  },
  "meta": {
    "token": { "accessToken": "<jwt com guestId>", "expiresIn": 2591000000, "expiresAt": 1797000000000 },
    "returning": false
  }
}
```

O controller devolve `{ data, meta }` pronto, como o `signInByToken.controller.ts:17-19`; o
`TransformResponseInterceptor` repassa esse formato. **Nunca** devolve o telefone.

### 3.3 Erros

| Situação | Classe | Base | Status | `message` |
|---|---|---|---|---|
| aceite ausente ou `false` | `IdentifyEventGuestErrors.ConsentRequired` | `InvalidParam` | 400 | `Para participar, marque que você concorda com o uso do seu telefone.` |
| telefone fora de 10/11 dígitos depois de normalizar | `GuestPhone` lança | `InvalidParam` | 400 | `Informe um telefone com DDD, como (11) 98888-7777.` |
| nome com menos de 2 ou mais de 60 caracteres | `GuestName` lança | `InvalidParam` | 400 | `Informe seu nome com 2 a 60 letras.` |
| telefone já no evento com outro nome | `IdentifyEventGuestErrors.NameMismatch` | `Conflict` | 409 | `Este telefone já está participando com outro nome. Confira como você escreveu seu nome.` |
| sexta tentativa em 15 min no mesmo telefone | `IdentifyEventGuestErrors.TooManyAttempts` | `TooManyRequests` (novo) | 429 | `Muitas tentativas com este telefone. Aguarde 15 minutos e tente de novo.` |
| evento passou do `endAt` | `EventEndAtGuard` | — | 403 | `Esse recurso só pode ser acessado enquanto o evento estiver em andamento` (existente) |
| sem token ou token inválido | `JwtEventAuthGuard` | — | 401 | existente |
| desclassificar convidado que não existe ou de evento alheio | `DisqualifyEventGuestErrors.NotFound` | `NotFound` | 404 | `Convidado não encontrado` |

A mensagem do 409 diz que o telefone já participa, mas não revela o nome cadastrado. É o que a spec pede
("não revela de quem é o telefone").

`GenericErrors.TooManyRequests` é novo (`genericErrors.ts`, mais um ramo em `getStatusCode` para
`HttpStatus.TOO_MANY_REQUESTS`). Retrocompatível. A `magic-link-rate-limit` também responde 429 e pode
reaproveitar a classe.

A Web só exibe a `message` nesses erros, então nenhum identificador estável é necessário (AGENTS.md, "Erros").

### 3.4 Quem quebra

- Nenhum consumidor existente. As rotas são novas; `MemoryDTO` não muda; o token ganha um campo opcional.
- `EventTokenPayload` da Web (`apps/web/src/shared/types/dtos/user/auth.ts:16-23`) ganha `guestId?: string`.
- Ordem de deploy: a API publica primeiro (merge). A Web antiga não chama as rotas novas e continua
  funcionando. Sem período de convivência especial.

---

## 4. API

### 4.1 Token do convidado com `guestId`

Hoje o payload do `event-token` leva `sub` (evento), `tokenId` (acesso), `type` e `slug`
(`shared/types/user/auth.ts:19-26`), e a estratégia devolve só o `Event`
(`jwtEvent.strategy.ts:24-26`). Nada do payload chega ao controller.

Mudanças:

1. `ITokenPayloadEvent` ganha `guestId?: string`. `IGenerateEventTokenPayload`
   (`jwt.interface.ts:7-11`) também; `NestJwtService.generateEventToken` só inclui a chave quando houver
   valor.
2. Tipo novo em `shared/types/user/auth.ts`:

   ```ts
   export interface EventSession {
     accessId: string;
     accessType: EventAccessTypeEnum;
     guestId: string | null;
   }
   ```

3. `JwtEventStrategy` passa a usar `passReqToCallback: true` e grava a sessão no request antes de validar o
   evento:

   ```ts
   async validate(request: FastifyRequest & { eventSession?: EventSession }, payload: ITokenPayloadEvent) {
     request.eventSession = { accessId: payload.tokenId, accessType: payload.type, guestId: payload.guestId ?? null };
     return this.validateEventAccess.execute(payload.sub);
   }
   ```

4. Decorator novo `@GetEventSession()` (`shared/decorators/getEventSession.decorator.ts`, exportado no
   `index.ts`), que lê `request.eventSession`.

A estratégia **não** consulta o `event_guest` a cada requisição. O token é assinado com `JWT_EVENT_SECRET`
e o `guestId` foi emitido para aquele `sub`; a FK de `memory.guest_id` garante a existência no banco. Isso
poupa uma consulta por foto enviada, no endpoint mais carregado da festa (D7).

### 4.2 `Requester`: decisão em aberto 2 do review anterior

Nenhuma rota desta spec atende às duas frentes: identificar é só do convidado, desclassificar só do
organizador, e o `createMemory` continua só do convidado. Então o `Requester`
(`getRequester.decorator.ts:6-9`) **não muda aqui**, e o helper de tradução também não nasce: continuam
duas cópias (`listMemories`, `downloadMemories`), abaixo do limite que o review pôs para extrair.

Fica fixado o formato para quando a primeira rota de duas frentes de uma spec de convidado precisar dele
(provável na `guest-challenges-ranking`, se o ranking do convidado e o do organizador dividirem rota):

```ts
export type Requester =
  | { kind: 'organizer'; user: User }
  | { kind: 'guest'; event: Event; session: EventSession };

export function toMemoryAccessScope(requester: Requester) {
  return requester.kind === 'guest'
    ? { guestEventId: requester.event.id.toValue(), userId: undefined, isAdmin: false }
    : { guestEventId: undefined, userId: requester.user.id.toValue(), isAdmin: requester.user.type.value === UserTypeEnum.ADMIN };
}
```

A conversão entra junto com essa rota, trocando as duas cópias atuais pelo helper no mesmo commit. A
recomendação para a próxima spec é rotas separadas para o ranking do convidado e o do organizador (os
payloads diferem: o do organizador mostra telefone do pódio), o que adia a conversão mais uma vez. Ver D8.

### 4.3 Domínio (`module/event/domain/eventGuest/`)

- `guestPhone.ts` — VO `GuestPhone`. `create(raw)` tira tudo que não é dígito; se sobrarem 12 ou 13
  dígitos começando com `55`, remove o `55`; se sobrar um `0` à frente de 11 dígitos, remove o `0`. Aceita
  só 10 ou 11 dígitos com DDD de `11` a `99`; senão `GenericErrors.InvalidParam` com a mensagem da §3.3.
  Só números brasileiros no MVP (D10).
- `guestName.ts` — VO `GuestName`. `create(raw)`: `trim`, colapsa espaços, exige 2 a 60 caracteres.
  `normalized` = `NFD`, sem diacríticos (`/\p{Diacritic}/gu`), minúsculas. `matches(other: GuestName)`
  compara os `normalized`.
- `eventGuest.ts` — entidade `EventGuest`, props `eventId`, `name: GuestName`, `phone?: GuestPhone`,
  `consentedAt`, `disqualifiedAt?`, `reentryAttempts`, `lastReentryAttemptAt?`, `anonymizedAt?` e as datas
  padrão. `create()` valida com `Guard.againstNullOrUndefinedBulk` (`eventId`, `name`, `consentedAt`).
  Métodos: `isDisqualified`, `disqualify(now)` (mantém a data se já estava desclassificado) e `requalify()`.
- `eventGuest.consts.ts` — `MAX_REENTRY_ATTEMPTS = 5`, `REENTRY_WINDOW_MINUTES = 15`.

**Contagem de tentativas.** Ler o contador, somar e gravar deixaria uma rajada de 100 requisições paralelas
passar inteira, porque todas leriam 0. Então a tentativa é **reservada antes** de comparar o nome, num
`UPDATE ... RETURNING` atômico:

1. `updateMany({ where: { id, OR: [{ lastReentryAttemptAt: null }, { lastReentryAttemptAt: { lt: windowStart } }] }, data: { reentryAttempts: 0 } })`
   zera a janela vencida.
2. `update({ where: { id }, data: { reentryAttempts: { increment: 1 }, lastReentryAttemptAt: now } })`
   devolve o número da tentativa.
3. Número `> MAX_REENTRY_ATTEMPTS` → 429 sem comparar o nome. Senão compara: bate → `resetReentryAttempts`
   e sucesso; não bate → 409.

Consequências, todas aceitas:

- A tentativa certa também conta, mas zera o contador ao acertar.
- Cada tentativa durante o bloqueio renova o `lastReentryAttemptAt`, então o bloqueio dura 15 minutos a
  partir da **última** tentativa. Quem insiste fica bloqueado; quem espera, volta.
- O contador é por registro de convidado, isto é, por telefone dentro do evento. Nunca por IP (regra da
  spec: o salão sai por um IP só).
- Telefone que ainda não existe no evento não tem tentativa: vira cadastro novo.
- Nada disso roda dentro de `transactionManager.run`. Se rodasse, o `throw` do 409/429 desfaria o
  incremento e o limite nunca subiria (D3).

### 4.4 Use case `identifyEventGuest` (`module/event/useCases/eventGuest/identifyEventGuest/`)

Arquivos: `identifyEventGuest.controller.ts`, `.service.ts`, `.error.ts`, `.module.ts`,
`dto/identifyEventGuest.dto.ts`, `dto/identifyEventGuest.response.dto.ts`, `.service.spec.ts`,
`.controller.e2e-spec.ts`. Módulo agregador novo `useCases/eventGuest/eventGuest.module.ts`, importado em
`eventApplication.module.ts`.

DTO de entrada:

```ts
export class IdentifyEventGuestDTO {
  @ValidatedString('nome')
  name: string;

  @ValidatedPhone()
  phone: string;

  @ValidatedBoolean('aceite')
  acceptedTerms: boolean;

  @ApiHideProperty() eventId: string;
  @ApiHideProperty() event?: Event;
  @ApiHideProperty() session: EventSession;
}
```

Controller (sem `transactionManager`, ver §4.3):

```ts
@Controller('/event-guest')
@ApiTags('event-guest')
@UseGuards(JwtEventAuthGuard, EventEndAtGuard)
export class IdentifyEventGuestController {
  constructor(private readonly useCase: IdentifyEventGuestService) {}

  @Post('/identify')
  async handle(
    @ValidatedBody() body: IdentifyEventGuestDTO,
    @GetEvent() event: Event,
    @GetEventSession() session: EventSession,
  ): Promise<IdentifyEventGuestResponseDTO> {
    const { guest, token, returning } = await this.useCase.execute({
      ...body,
      eventId: event.id.toValue(),
      event,
      session,
    });

    return { data: EventGuestMapper.toDTO(guest), meta: { token, returning } };
  }
}
```

Os campos do servidor vêm **depois** do `...body`; sem decorator de validação, o `whitelist` já os descarta.

`execute`:

1. `acceptedTerms !== true` → `ConsentRequired`.
2. `GuestName.create(name)`, `GuestPhone.create(phone)`.
3. `findByEventAndPhone(eventId, phone)`.
4. Não achou → `EventGuest.create({ ..., consentedAt: now, reentryAttempts: 0 })` e
   `createIfAbsent`. Se voltar `null` (outro pedido criou o mesmo telefone ao mesmo tempo), relê e segue
   pelo passo 5. `returning = false`.
5. Achou → reserva a tentativa (§4.3); 429 ou 409 conforme o caso; acertou → zera e `returning = true`.
6. Emite o token com `jwtService.generateEventToken({ id: eventId, tokenId: session.accessId,
   type: session.accessType, slug: event.slug.value, expiresAt: event.availableUntil.getTime(),
   guestId: guest.id.toValue() })`, igual ao `signInByToken.service.ts:34-40` mais o `guestId`.

Um convidado desclassificado pode se reidentificar e continua enviando foto. A desclassificação só tem efeito
na pontuação (próxima spec), e a resposta não diz que ele foi desclassificado.

Quem tem o token de acesso do tipo `owner` também pode se identificar (D11).

### 4.5 `createMemory` grava o vínculo

- `createMemory.dto.ts`: `@ApiHideProperty() guestId?: string`.
- `createMemory.controller.ts`: recebe `@GetEventSession() session` e passa `guestId: session.guestId ??
  undefined` **depois** do `...body` (hoje o `...body` vem por último, linha 44; inverter a ordem para
  o corpo nunca sobrescrever campo do servidor).
- `createMemory.service.ts`: `Memory.create({ ..., guestId: UniqueEntityID.createOrUndefined(dto.guestId) })`.
- `memory.ts`: prop `guestId?: UniqueEntityID` com getter. `memory.mapper.ts`: `toDomain`/`toPersistence`
  mapeiam `guestId`; `toDTO` **não** expõe.
- `fakeMemory.ts`: aceita `guestId` no override.

### 4.6 Use case `disqualifyEventGuest` (`useCases/eventGuest/disqualifyEventGuest/`)

- `PUT /v1/event-guest/:id/disqualification`, `JwtAuthGuard`, `@GetUser() user`, `@ValidatedParams('id')`.
- DTO: `@ValidatedBoolean('desclassificado') disqualified: boolean` + `@ApiHideProperty()` `id`, `userId`,
  `isAdmin`, preenchidos depois do `...body`.
- Service: `eventGuestRepo.findById(id)` → `eventRepo.findById(guest.eventId)` →
  `event.isOwnedBy(userId) || isAdmin`, senão `DisqualifyEventGuestErrors.NotFound` (404, não revela que
  existe). Depois `disqualified ? guest.disqualify(now) : guest.requalify()` e `eventGuestRepo.update`.
  Devolve `{ id }` (`UpdateResponseDTO`).
- Desfazer entra porque custa um `if` e corrige clique errado do organizador. A tela é da próxima spec.
- Controller com `transactionManager.run`, como o `updateMemory.controller.ts:47`.

### 4.7 Anonimização (`useCases/eventGuest/anonymizeExpiredEventGuests/`)

- `anonymizeExpiredEventGuests.service.ts`: `execute(now = new Date())` →
  `eventGuestRepo.anonymizeExpired(startOfDay(now))`. A data de corte é a mesma do
  `completeExpiredEvents.service.ts` e do `validateEventAccess.service.ts:41`: o acesso acaba quando
  `startOfDay(hoje) > availableUntil`.
- Repositório:

  ```ts
  async anonymizeExpired(referenceDate: Date): Promise<number> {
    const { count } = await this.manager().updateMany({
      where: {
        phone: { not: null },
        event: { OR: [{ availableUntil: { lt: referenceDate } }, { deletedAt: { not: null } }] },
      },
      data: { phone: null, anonymizedAt: new Date() },
    });
    return count;
  }
  ```

  Evento excluído também tem os telefones apagados: sem isso, o telefone de um evento removido ficaria para
  sempre.
- `anonymizeExpiredEventGuests.job.ts`: `@Cron('10 0 * * *', { name: 'anonymizeExpiredEventGuests',
  timeZone: 'America/Sao_Paulo' })`, logando a contagem como o job existente. Job próprio, cinco minutos
  depois do `completeExpiredEvents` (D12).
- Idempotente: a segunda execução não acha telefone não nulo.

### 4.8 Log sem telefone

O `LogRequestInterceptor` grava o corpo das requisições na tabela de log (`logRequest.interceptor.ts:68-72`,
`LogModel.metadata`). Sem ajuste, todo telefone digitado ficaria no log e a anonimização não apagaria nada.
Adicionar `'phone'` a `SENSITIVE_KEYS` (`logRequest.interceptor.ts:16-24`). O `HttpExceptionFilter` não loga
corpo (`httpException.filter.ts:50-58`). A resposta de `identify` não tem telefone, e o token já é mascarado
pela chave `accesstoken`.

### 4.9 Repositório, mapper e DTO de saída

- `repositories/eventGuest.repository.interface.ts`:

  ```ts
  export interface IEventGuestRepository extends IBaseRepository<EventGuest> {
    findByEventAndPhone(eventId: GenericId, phone: string): SingleEntityResponse<EventGuest>;
    createIfAbsent(guest: EventGuest): SingleEntityResponse<EventGuest>;
    reserveReentryAttempt(id: GenericId, now: Date, windowStart: Date): Promise<number>;
    resetReentryAttempts(id: GenericId): Promise<void>;
    anonymizeExpired(referenceDate: Date): Promise<number>;
  }
  export const IEventGuestRepositorySymbol = Symbol('IEventGuestRepository');
  ```

- `implementations/eventGuest.repository.ts`: `BaseRepository<'eventGuestModel', ...>`,
  `usesSoftDelete = true`, tudo por `this.manager()`. `createIfAbsent` captura
  `Prisma.PrismaClientKnownRequestError` com `code === 'P2002'` e devolve `null`.
- Registrar em `implementations/factories/event.repository.module.ts`.
- `tests/repositories/fakeEventGuest.repository.ts` (métodos novos como `jest.fn()`) e
  `tests/entities/fakeEventGuest.ts` (`fakeEventGuest`, `insertFakeEventGuest`).
- `mappers/eventGuest.mapper.ts`: `toDomain`, `toPersistence` (telefone `phone?.value ?? null`), `toDTO`.
- `dto/eventGuest.dto.ts`: `EventGuestDTO extends BaseEntityDTO { eventId; name }`. Sem telefone, sem
  `disqualifiedAt`, sem contador. A próxima spec cria os DTOs de ranking com o que precisar mostrar.

### 4.10 Helper de teste

`shared/test/helpers/getAuthenticatedEvent.ts` ganha um parâmetro opcional `guestId`, incluído no payload
assinado.

---

## 5. Web (`apps/web`)

### 5.1 Tipos e service

- `shared/types/dtos/user/auth.ts`: `EventTokenPayload.guestId?: string`.
- `shared/types/dtos/event/eventGuest.ts`: `EventGuestDTO extends BaseDTO { eventId: string; name: string }`,
  exportado em `shared/types/dtos/event/index.ts`.
- `lib/services/eventGuest/types.ts`:

  ```ts
  export interface IdentifyEventGuestRequest { name: string; phone: string; acceptedTerms: boolean }
  export interface IdentifyEventGuestResponse {
      data: EventGuestDTO;
      meta: { token: EventTokenDTO; returning: boolean };
  }
  ```

- `lib/services/eventGuest/service.ts`: `EventGuestService extends BaseService`, `baseUrl = '/event-guest'`,
  `identify(dto)` → `POST /identify`. Exportado em `lib/services/index.ts` e registrado **só** em
  `lib/clients/event.ts` (público convidado). O `client.ts` recebe o service na próxima spec, com a
  desclassificação.
- `lib/services/eventGuest/schema.ts` (Yup):
  - `name`: obrigatório, `trim`, 2 a 60, `Informe seu nome com 2 a 60 letras.`;
  - `phone`: obrigatório, só dígitos com 10 ou 11, `Informe um telefone com DDD, como (11) 98888-7777.`;
  - `acceptedTerms`: `oneOf([true], 'Para participar, marque que você concorda com o uso do seu telefone.')`.

### 5.2 Contexto do convidado (`shared/context/EventContext.tsx`)

- Expor `guestId?: string`, lido do payload do cookie `eventToken` (`getTokenPayload`, já usado na linha 99).
- Expor `applyEventToken(token: EventTokenDTO)`: grava o cookie (`setCookie('eventToken', ...)`, como na
  linha 49) e atualiza o `guestId` em estado. A gravação do cookie do convidado fica num lugar só.
- **Reescanear o QR não pode apagar a identidade.** Hoje `?t=` sempre chama `signInByToken` e troca o cookie
  por um token anônimo (linhas 104-112). Novo: se o cookie existe, tem `guestId` e o `tokenId` dele é igual
  ao `t` da URL, pula o `signInByToken`, segue pelo caminho do cookie e limpa o `?t=` da URL. Sem isso, o
  convidado que escaneia o QR de novo na festa perde a identidade e precisa digitar tudo outra vez.

### 5.3 Hook

`shared/hooks/useIdentifyEventGuest.ts`: mutation via `useApi()` →
`client.eventGuestService.identify`. `onSuccess`: `applyEventToken(meta.token)` e
`successAlert(returning ? 'Que bom te ver de novo, ${primeiroNome}!' : 'Pronto, ${primeiroNome}! Você está participando.')`.
`onError`: o formulário mostra `handleClientError(error)` num `Alert` e também no `errorAlert`. Sem query
para invalidar.

### 5.4 Componentes de formulário

Não existe checkbox nos `HookForm*` (`shared/components/hookForm/`). Criar, no padrão do `switch`:

- `shared/components/form/checkbox/index.tsx` — envolve `antd` `Checkbox`, recebe `label`/`children` e
  `error`, com variantes `dark:`.
- `shared/components/hookForm/HookFormCheckbox/index.tsx` — `Controller` repassando `checked`/`onChange` e
  `fieldState.error`. Exportar nos dois `index.tsx`.

### 5.5 UI na frente `(event)`

Árvore:

```
app/(event)/(private)/evento/[slug]/
  (components)/GuestIdentity/index.tsx       ← cartão na tela de envio
  (components)/GuestIdentityForm/index.tsx   ← formulário (carregado sob demanda)
  (pages)/page.tsx                           ← inclui <GuestIdentity /> abaixo do PhotoSelector
```

- `GuestIdentity`:
  - sem `guestId`: texto curto "Quer participar dos desafios e do ranking? Informe seu nome e telefone." e
    botão "Participar", que abre o `Modal` de `shared/components/ui`;
  - com `guestId`: uma linha "Você está participando com seu nome e telefone." Sem nome na tela depois do
    recarregamento: o token não leva o nome (D13);
  - escondido enquanto `isUploading`, para não disputar espaço com a prévia da foto.
- `GuestIdentityForm`, importado com `next/dynamic` dentro do modal (o JS do formulário e do `Checkbox` só
  baixa para quem toca em "Participar"):

  | Campo | Componente | Detalhe |
  |---|---|---|
  | Nome | `HookFormInput` | `autoComplete="name"`, `label="Seu nome"` |
  | Telefone | `HookFormInput` | `inputMode="tel"`, `autoComplete="tel"`, máscara aplicada no `onChange` com `formatPhone` sobre os dígitos (máx. 11) |
  | Aceite | `HookFormCheckbox` | desmarcado no `defaultValues` |

  Texto do aceite (da spec): "Concordo que meu telefone seja usado para me identificar no ranking e para eu
  voltar a participar se trocar de celular. Se eu ficar entre os três primeiros, os organizadores verão meu
  telefone para combinar o prêmio. O telefone é apagado quando o acesso ao evento acaba."
  Uma linha abaixo explica a reentrada: "Já participou em outro celular? Use o mesmo nome e telefone."
  Botão "Participar" com `loading={isPending}` e bloqueio de duplo clique; erro da API num `Alert` acima do
  botão. Fecha o modal no sucesso.
- O telefone vai à API com a máscara; o `@ValidatedPhone` e o `GuestPhone` tiram o que não é dígito.

O texto do cartão cita desafios e ranking, que chegam com a `guest-challenges-ranking` na mesma branch. Se
esta spec fosse para a `main` sozinha, o cartão prometeria algo que não existe (ver riscos).

### 5.6 Dark mode, mobile e performance

- Superfícies novas para o QA conferir em claro e escuro: cartão `GuestIdentity`, modal do formulário,
  `Checkbox` (caixa, marca, texto do aceite, estado de erro), `Alert` de erro dentro do modal.
- 375 px primeiro: o modal ocupa a largura útil, o teclado virtual não pode cobrir o botão "Participar".
- Custo na tela de envio: o cartão é estático e leve; formulário, schema Yup e `Checkbox` só carregam ao
  abrir o modal. Nenhuma requisição a mais no carregamento: o estado vem do cookie. Uma requisição a mais por
  identificação.

---

## 6. Autorização, segurança e LGPD

- `identify` exige `event-token` válido do evento (`JwtEventAuthGuard`) e evento antes do `endAt`. O
  `eventId` vem do token, nunca do corpo: um convidado não cria identidade em outro evento.
- O `guestId` só entra no token emitido pela própria API; o corpo do `createMemory` não consegue informá-lo
  (whitelist, e o controller põe os campos do servidor por último).
- Desclassificação: `JwtAuthGuard` + posse por `Event.isOwnedBy`; evento alheio responde 404.
- Telefone nunca sai em resposta, log ou mensagem de erro (§3.3, §4.8).
- LGPD: aceite não pré-marcado com finalidade escrita (art. 8º, §4º); `consented_at` guardado; telefone
  apagado ao fim do acesso (art. 15, I, e art. 16); ranking e organizador recebem o mínimo (próxima spec).
  O nome continua depois da anonimização, como decidido na spec.
- **Enumeração.** Quem tem o QR consegue descobrir se um telefone já participa do evento (409) e criar
  identidades em série com telefones inventados. Nenhum dos dois rouba pontos: para assumir uma identidade é
  preciso o nome, e o nome tem limite de tentativas. Criação em série tem o mesmo risco do envio de foto sem
  limite, já registrado na `magic-link-rate-limit`. Fica em riscos.
- Menores de idade: sem regra de idade no MVP, como a spec registra.

---

## 7. Testes

| Arquivo | Nível | Cobre |
|---|---|---|
| `domain/eventGuest/guestPhone.spec.ts` | unit | máscara, `+55`, `0` inicial, 9, 10, 11, 12 dígitos, DDD inválido |
| `domain/eventGuest/guestName.spec.ts` | unit | `trim`, espaços colapsados, limites 2/60, `matches` ignorando acento, maiúscula e espaço extra ("  JOSÉ  da silva" × "jose da silva") |
| `identifyEventGuest.service.spec.ts` | unit, fakes | cadastro novo; reentrada com nome igual (`returning: true`, contador zerado); 409 com nome diferente; 429 quando `reserveReentryAttempt` devolve 6; corrida (`createIfAbsent` devolve `null` e o service segue pela reentrada); `ConsentRequired`; token emitido com `guestId`, `tokenId` e `type` da sessão |
| `identifyEventGuest.controller.e2e-spec.ts` | e2e | o que o unitário não prova: `@ValidatedPhone` e `ValidationPipe` no HTTP; índice único real; **o contador persiste depois do 409** (prova que não há transação desfazendo o incremento); 6ª tentativa → 429 e outro telefone no mesmo evento continua entrando; 403 depois do `endAt`; 401 sem token; o token devolvido, usado no `POST /v1/memory` com o S3 mockado (`jest.spyOn(S3StorageService.prototype, 'upload')`, como em `createMemory.controller.e2e-spec.ts:42`), grava `memory.guest_id` |
| `createMemory.service.spec.ts` | unit | com `guestId` grava o vínculo; sem `guestId` grava `undefined` (fluxo anônimo igual) |
| `disqualifyEventGuest.service.spec.ts` | unit | dono desclassifica; desfaz; admin em evento alheio; outro organizador → 404; convidado inexistente → 404 |
| `anonymizeExpiredEventGuests.service.spec.ts` | unit | chama o repositório com `startOfDay(now)` |
| `eventGuest.repository.e2e-spec.ts` | e2e (Postgres) | o `updateMany` com filtro na relação `event` apaga o telefone de evento com acesso vencido e de evento excluído, preserva nome, não toca em evento vigente, e a segunda execução devolve 0. Prova a consulta Prisma real, que o fake não prova |

Sem e2e para a desclassificação: o guard é o `JwtAuthGuard` de sempre e a regra está no unitário.

A Web não tem testes automatizados; o que a protege são os critérios e a passada do `/test`.

---

## 8. O que o `/test` vai percorrer

Ambiente: API, Web e Postgres locais. Evento `qa-guest-identity` `in_progress`, com `endAt` amanhã, e o
acesso de convidado dele (`?t=<id do event_access>`). Telefones de teste inventados (`11 90000-0001` etc.).

Fluxos (mobile 375 px primeiro, depois desktop; claro e escuro):

1. **Identificar.** Entrar por `?t=`, tocar "Participar", enviar sem marcar o aceite (erro do Yup), marcar e
   enviar. Esperado: alerta de sucesso com o primeiro nome, cartão muda para "Você está participando",
   cookie `eventToken` novo com `guestId` no payload, linha em `event_guest` com telefone só em dígitos.
2. **Reentrada.** Janela anônima, mesmo `?t=`, "Participar" com "ana souza" e o telefone com outra máscara.
   Esperado: "Que bom te ver de novo", mesmo `guestId` no token.
3. **Nome diferente.** Mesmo telefone, outro nome. Esperado: 409 e a mensagem da §3.3, sem o nome
   cadastrado.
4. **Bloqueio.** Repetir o passo 3 até a sexta tentativa: 429 com a mensagem de 15 minutos. Em seguida,
   outro telefone novo no mesmo navegador (mesmo IP) se identifica normalmente.
5. **Reescanear o QR.** Identificado, abrir de novo a URL com `?t=`. Esperado: continua identificado.
6. **Anônimo igual a hoje.** Sem identificar, a tela de envio funciona como antes. O envio real de foto é 🔒
   sem bucket S3 de dev (ver §11); o vínculo foto ↔ convidado fica provado pelo e2e.
7. **Evento encerrado.** Evento com `endAt` no passado: a tela redireciona para `/fotos` (comportamento
   atual) e `POST /v1/event-guest/identify` direto responde 403.
8. **Desclassificar (só API).** `PUT /v1/event-guest/:id/disqualification` com o token do dono → 200 e
   `disqualified_at` preenchido; com token de outro organizador → 404; `disqualified: false` limpa o campo.
9. **Anonimização.** Evento com `availableUntil` anteontem; rodar o service (ou chamar o job) e conferir no
   Postgres que `phone` é `NULL`, `anonymized_at` preenchido e `name` intacto.
10. **Log.** Depois do passo 1, a última linha de `log` da rota `identify` mostra `phone: "[REDACTED]"`.

Superfícies visuais: cartão, modal, `Checkbox` (marcado, desmarcado, com erro), `Alert` de erro, teclado
virtual aberto sobre o formulário.

Não observável sem infra externa: envio real de foto (S3), virando 🔒.

## 9. Critérios de aceite

O `/test` gera o `criterios-aceite.md` no formato §9.1 a partir das seções 3, 4, 7 e 8. Casos que não podem
faltar: aceite ausente × `false` × `true`; telefone com máscara, com `+55`, com 9 e 12 dígitos; nome só com
espaços; nome igual com acento e caixa diferentes; telefone de outro nome (409 sem vazar o nome); sexta
tentativa (429) e outro telefone no mesmo IP liberado; duplo clique em "Participar" (uma requisição, uma
linha); token de outro evento; evento após `endAt` (403); QR escaneado de novo; desclassificação por dono,
admin, outro organizador e convidado (401 com `event-token` no lugar do Bearer); anonimização idempotente;
foto anônima sem `guest_id`.

---

## 10. Blueprint e ordem de implementação/commit

### 10.1 `apps/api`

1. **Schema + migration** — `prisma/schema/event.prisma` (`EventGuestModel`, `guests` no `EventModel`),
   `prisma/schema/memory.prisma` (`guestId`, relação), `prisma/migrations/<ts>_event_guest_table/migration.sql`
   (§2.4). Revisar o SQL gerado contra o esperado.
2. **Erro 429** — `shared/core/logic/genericErrors.ts` (`TooManyRequests` + `getStatusCode`).
3. **Token e sessão** — `shared/types/user/auth.ts` (`guestId?`, `EventSession`),
   `shared/services/jwt/jwt.interface.ts`, `.../nest-jwt/nestJwt.service.ts`,
   `shared/strategies/jwtEvent.strategy.ts` (`passReqToCallback`), `shared/decorators/getEventSession.decorator.ts`
   + `index.ts`, `shared/test/helpers/getAuthenticatedEvent.ts`, `shared/test/services/fakeJwtService.ts`
   se precisar.
4. **Domínio** — `domain/eventGuest/{eventGuest.ts, guestName.ts, guestPhone.ts, eventGuest.consts.ts}` +
   specs dos VOs; `domain/memory/memory.ts` (`guestId`).
5. **Repositório + mapper** — interface, implementação, factory, fakes, `mappers/eventGuest.mapper.ts`,
   `dto/eventGuest.dto.ts`, `mappers/memory.mapper.ts`, `tests/entities/fakeMemory.ts`,
   `eventGuest.repository.e2e-spec.ts`.
6. **Use case `identifyEventGuest`** + `eventGuest.module.ts` + import em `eventApplication.module.ts`.
7. **`createMemory`** — dto, controller (ordem do spread), service, spec.
8. **Use case `disqualifyEventGuest`**.
9. **`anonymizeExpiredEventGuests`** — service, job, module, spec.
10. **Log** — `shared/interceptors/logRequest.interceptor.ts` (`'phone'` em `SENSITIVE_KEYS`).
11. **Docs** — `apps/api/CLAUDE.md`: na tabela de autorização, `@GetEventSession()` (sessão do convidado:
    `accessId`, `accessType`, `guestId`); na árvore de `decorators/`, o nome novo.

Commits sugeridos (o `/review` decide): migration + schema; 429 + token/sessão; domínio + repositório +
mapper; `identifyEventGuest`; `createMemory`; `disqualifyEventGuest`; anonimização; log; docs.

### 10.2 `apps/web`

1. Tipos: `shared/types/dtos/user/auth.ts`, `shared/types/dtos/event/eventGuest.ts` + `index.ts`.
2. Service: `lib/services/eventGuest/{service.ts, types.ts, schema.ts, index.ts}`, `lib/services/index.ts`,
   `lib/clients/event.ts`.
3. Contexto: `shared/context/EventContext.tsx` (`guestId`, `applyEventToken`, reescaneio do QR).
4. Hook: `shared/hooks/useIdentifyEventGuest.ts` + `shared/hooks/index.ts`.
5. Form: `shared/components/form/checkbox/`, `shared/components/hookForm/HookFormCheckbox/` + `index.tsx`
   dos dois.
6. UI: `(components)/GuestIdentity/`, `(components)/GuestIdentityForm/`, `(pages)/page.tsx`.

Pseudo-diff do contexto:

```tsx
 interface EventContextData {
     isEventAuthenticated: boolean;
     authenticating: boolean;
     event?: EventDTO;
     isFinished: boolean;
+    guestId?: string;
+    applyEventToken: (token: EventTokenDTO) => void;
 }
 ...
+    const [guestId, setGuestId] = useState<string | undefined>();
+    const applyEventToken = useCallback((token: EventTokenDTO) => {
+        setCookie('eventToken', token.accessToken, token.expiresIn);
+        setGuestId(getTokenPayload<EventTokenPayload>(token.accessToken)?.guestId);
+    }, []);
 ...
-        const { sub } = getTokenPayload<EventTokenPayload>(cookieEventToken) || {};
+        const { sub, tokenId, guestId: cookieGuestId } = getTokenPayload<EventTokenPayload>(cookieEventToken) || {};
+        setGuestId(cookieGuestId);
 ...
-            if (tokenByParams) {
+            const keepsIdentity = tokenByParams && cookieGuestId && tokenId === tokenByParams;
+            if (tokenByParams && !keepsIdentity) {
                 await signInByTokenMutation.mutateAsync(tokenByParams, { ... });
                 return;
             }
+            if (keepsIdentity) window.history.replaceState({}, '', pathname);
```

O `onSuccess` do `signInByTokenMutation` passa a usar `applyEventToken(token)` no lugar do `setCookie` direto,
o que também zera o `guestId` ao entrar anônimo por outro QR.

### 10.3 Docs

- `docs/PRE-PRODUCTION.md`: item novo "Política de privacidade antes de ligar a identificação do convidado
  em produção" (LGPD art. 9º; a spec permite seguir sem a página, mas a pendência fica registrada), com a
  pergunta do controlador do dado para o advogado.
- `docs/features/guest-identity/` entra como último commit.

### 10.4 Variáveis de ambiente

Nenhuma. Os tetos (5 tentativas, 15 minutos) são constantes de domínio (D6).

---

## 11. Pré-requisitos de infra e pendências

| Item | Tipo | Bloqueia |
|---|---|---|
| Bucket S3 de dev (o `.env` local aponta para produção, achado do `BACKLOG.md`) | infra, manual | só o envio real de foto no `/test` (🔒); o vínculo é provado pelo e2e com S3 mockado |
| Política de privacidade do site | produto/jurídico, `PRE-PRODUCTION.md` | não bloqueia o merge; recomendado antes de divulgar o recurso |
| Controlador do dado do convidado | advogado | não bloqueia o código |
| Tamanho de `memory` no Supabase antes do deploy | conferência | decide entre FK direta e `NOT VALID` (§2.4) |

Nenhuma variável nova no `API_ENV_FILE` nem na Vercel.

---

## Decisões

| # | Decisão | Alternativa descartada | Por quê |
|---|---|---|---|
| D1 | Uma rota `identify` para cadastro e reentrada, com o aceite exigido sempre | duas rotas (`register`, `reenter`) e aceite só no cadastro | um formulário só no celular; refazer o aceite não custa nada e mantém o texto à vista |
| D2 | Limite guardado no próprio `event_guest` (contador + data), sem dependência | `@nestjs/throttler`/`@fastify/rate-limit`; cache em memória (`NestCacheService`) | `cycle-policy` §2 veda dependência nova sem passar pelo relatório; o cache em memória perde o estado em todo deploy; o limite é por telefone, e o telefone já tem linha própria |
| D3 | Tentativa reservada com `UPDATE` atômico antes de comparar o nome, fora de transação | ler-somar-gravar; incremento dentro de `transactionManager.run` | o primeiro deixa rajada paralela passar; o segundo desfaz o incremento no `throw` |
| D4 | `@@unique([eventId, phone])` simples | índice parcial `WHERE deleted_at IS NULL`, como o `event_slug_unique_active` | não há exclusão de convidado; índice parcial exigiria editar o SQL à mão e o Prisma não o representa |
| D5 | `memory.guest_id` sem índice | índice agora | nenhuma consulta desta spec usa; índice em `memory` tem custo de lock no deploy; a próxima spec cria se precisar |
| D6 | 5 tentativas / 15 min como constantes | variáveis de ambiente | menor raio; mudar é um commit; a spec diz "talvez" |
| D7 | Estratégia confia no `guestId` do token, sem consulta por requisição | validar o convidado a cada requisição | token assinado, FK no banco, e o `POST /memory` é o caminho mais carregado da festa |
| D8 | `Requester` não muda; formato de união discriminada e `toMemoryAccessScope` fixados para a primeira rota de duas frentes | converter agora | nenhuma rota desta spec usa o `Requester`; o review pediu decidir aqui, e a decisão é o formato e o gatilho |
| D9 | Desclassificação só na API nesta spec | tela mínima de convidados no painel | a spec põe a tela na `guest-challenges-ranking`; uma lista agora seria refeita com o ranking |
| D10 | Só telefone brasileiro (10/11 dígitos) | aceitar 10 a 15 dígitos como o `@ValidatedPhone` | a chave precisa de normalização única; a máscara da Web é brasileira; convidado estrangeiro fica como pergunta |
| D11 | Token de acesso `owner` também pode se identificar | restringir a `guest` | sem caso de abuso; restringir é uma checagem e uma mensagem a mais sem pedido da spec |
| D12 | Job próprio às 00h10, separado do `completeExpiredEvents` | chamar dentro do job existente | uma falha num não impede o outro; nenhum arquivo existente muda |
| D13 | Token leva só `guestId`; a tela mostra "Você está participando" sem nome após recarregar | nome no JWT; rota `GET /event-guest/me` | nome no JWT espalha dado pessoal por cookie e proxy; a rota custa uma requisição por carregamento; a próxima spec mostra o nome no ranking |
| D14 | `MemoryDTO` não expõe `guestId` | expor | a galeria pública fica sem autor (spec); um id estável deixaria qualquer convidado agrupar fotos por pessoa |
| D15 | `phone` em `SENSITIVE_KEYS` do log | nada | sem isso, o telefone sobrevive à anonimização na tabela de log |

## Riscos

- **Esta spec sozinha na `main`.** O cartão fala em desafios e ranking. Como as duas specs estão na mesma
  branch, o merge vai junto. Se for separar, o texto do cartão precisa ser trocado antes.
- **FK em `memory` no deploy** (§2.4). Conferir o tamanho da tabela; se grande, `NOT VALID` + `VALIDATE`.
- **Enumeração de telefone e criação em série** (§6). Sem limite por IP nem por evento na criação.
- **Sem política de privacidade** (§11).
- **Crianças** sem regra de idade (spec).
- **Telefone estrangeiro** recusado (D10).
- **Prisma `updateMany` com filtro em relação**: suportado pelo `WhereInput`, mas provado só no
  `eventGuest.repository.e2e-spec.ts`. Se falhar, a alternativa é buscar os `event_id` expirados e filtrar
  por `eventId: { in }`.

## Perguntas em aberto

1. **Telefone de outro país.** Convidado estrangeiro não consegue se identificar (D10). Recomendação: manter
   só Brasil no MVP e reabrir se aparecer pedido.
2. **Revogação antes do fim do evento** (spec, pergunta 2). A spec recomenda que o organizador apague o
   telefone a pedido, mas isso não está no corte. Recomendação: deixar para a spec de ranking, onde o
   organizador já vê a lista de participantes; uma ação "apagar telefone" lá custa pouco.
3. **Texto do cartão** depende da `guest-challenges-ranking` sair junto. Recomendação: manter o texto e não
   separar o merge das duas specs.
4. **Desclassificado avisado?** O convidado desclassificado não recebe aviso. Recomendação: não avisar no MVP;
   o ranking simplesmente não o mostra.
