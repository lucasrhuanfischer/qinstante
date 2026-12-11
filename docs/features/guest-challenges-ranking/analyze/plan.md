# Plano — Desafios fotográficos e ranking para os convidados

- **Spec:** [`specs/guest-challenges-ranking.md`](../../../../specs/guest-challenges-ranking.md) (`approved`). Problema, corte de MVP
  e regras de negócio vêm dela e não são rediscutidos aqui.
- **Branch:** `api/feat/guest-challenges-ranking`. Já traz a `event-memory-ownership-checks` (commitada) e a
  [`guest-identity`](../../guest-identity/analyze/plan.md) (no working tree, em revisão): tabela `event_guest`,
  `memory.guest_id`, `guestId` no `event-token`, `@GetEventSession()`, `POST /v1/event-guest/identify`,
  `PUT /v1/event-guest/:id/disqualification` e o cartão `GuestIdentity`.
- **Modo:** `/analyze` autônomo, 2026-12-10. Decisões pela ordem `cycle-policy` → spec → padrão do repo
  (`event`) → menor raio. Cada uma está em "Decisões" com a alternativa descartada.

## Resumo

O evento ganha duas colunas: `challenges_enabled` (nasce `false` para quem já existe, e a API grava `true`
em evento novo) e `challenge_prize`. Quando o recurso é ligado pela primeira vez, o evento recebe os 10
desafios padrão. Duas tabelas novas: `challenge` (os desafios do evento) e `guest_challenge_queue` (a ordem
sorteada de cada convidado). A foto ganha `memory.challenge_id`.

Pontos não são gravados em lugar nenhum. O ranking é calculado na hora a partir das fotos: cada par
convidado × desafio com pelo menos uma foto visível, não apagada, de desafio ativo, vale 1 ponto, e o
desempate usa o horário da foto que completou a pontuação. Ocultar, apagar, remover desafio e desclassificar
derrubam o ponto sem código extra, porque o cálculo já filtra esses casos.

Na Web: um switch no `EventForm` e no assistente `criar-evento`; uma tela `desafios` no menu do evento
(prêmio, CRUD de desafios, ranking com telefone do pódio e desclassificação); na tela do convidado, o cartão
do desafio atual com "Tirar a foto do desafio" e "Pular", e um modal de ranking carregado sob demanda, também
acessível pela galeria depois do fim do evento.

---

## 1. Contexto

### 1.1 Objetivo e corte

Chamar o convidado de volta durante a festa, com um desafio por vez, e mostrar um ranking com o prêmio dos
noivos.

| Item do corte (spec) | Onde entra |
|---|---|
| Flag no onboarding, no formulário e na edição; ligada em evento novo | `event.challenges_enabled`, `createEvent`/`updateEvent` (§4.3), switch no `EventForm` e no `criar-evento` (§5.5) |
| 10 desafios padrão ao ligar pela primeira vez; tela com CRUD e texto do prêmio | `seedDefaultChallenges` (§4.4), CRUD do organizador (§4.5), `updateChallengePrize` (§4.6), tela `desafios` (§5.6) |
| Convidado identificado vê um desafio por vez durante o evento | `GET /v1/challenge/current` (§4.7), `ChallengeCard` (§5.7) |
| Envia a foto, ganha 1 ponto, vê o próximo; pode pular | `createMemory` aceita `challengeId` (§4.9), `POST /v1/challenge/:id/skip` (§4.8) |
| Ranking: 10 primeiros, posição própria, prêmio | `GET /v1/challenge/ranking` (§4.10), `RankingModal` (§5.8) |
| Ocultar a foto derruba o ponto e devolve o desafio à fila | cálculo na hora (§2.4), sem mudança no `updateMemory` |
| Organizador vê o ranking completo, telefone do pódio, desclassifica | `GET /v1/event/:eventId/challenge-ranking` (§4.11), tela `desafios`, rota de desclassificação que já existe |
| Depois do fim: sem desafio, ranking final até o acesso expirar | estado `finished` no `current`; botão de ranking na galeria (§5.8) |

### 1.2 Fora do escopo

Da spec, mantido:

- Ranking no telão (`apresentar`).
- Prêmio por posição, peso por desafio, bônus por velocidade.
- Desafios por tipo de evento.
- Recurso atrelado a plano.
- Reordenar desafios ou fixar um primeiro para todos.
- Desafios por mesa ou equipe, conquistas, medalhas.

Também fica fora, por decisão deste plano:

- **Apagar o telefone a pedido do convidado** (pergunta 2 da `guest-identity`). A spec desta feature não
  põe isso no corte. Vira pergunta em aberto.
- **Cache do ranking.** Sem cache no MVP; o custo está em §6.3 com o gatilho para rever.
- **`challengeId` no `MemoryDTO`.** Nenhuma tela desta entrega precisa saber de qual desafio é a foto.
- **Enviar foto da galeria para o desafio.** O cartão do desafio usa só a câmera (D9).

### 1.3 Público e frentes

| Público | Frente | O que muda |
|---|---|---|
| Organizador | `(painel)` onboarding `criar-evento`, `EventForm`, menu do `EventCard`, página nova `eventos/[id]/desafios` | flag, prêmio, CRUD, ranking, desclassificação |
| Convidado | `(event)` tela de envio e galeria `fotos` | cartão do desafio, pular, ranking |
| Admin | mesmo que o organizador, em qualquer evento | via `isAdmin`, como no resto do repo |

- **Plano pago:** não depende (spec, "Flag"). O convidado só chega à tela com evento `published`/`in_progress`
  (`validateEventAccess.service.ts:44`). O organizador pode montar os desafios enquanto o evento aguarda
  pagamento: a rota `desafios` **não** entra em `FORBIDDEN_PAGES_TO_ACCESS_WITH_PENDING_PAYMENT`
  (`eventos/(pages)/[id]/layout.tsx:12`).
- **Estado do evento:**

  | Momento | Convidado | Organizador |
  |---|---|---|
  | antes de `startAt` | sem desafio; cartão diz quando começa; pode se identificar; ranking vazio | tudo liberado |
  | entre `startAt` e `endAt` | desafio atual, pular, foto conta | tudo liberado |
  | depois de `endAt` | a Web já leva para `/fotos` (`EventContext.tsx:152-159`); ranking final por botão na galeria; `skip` e envio de foto barrados pelo `EventEndAtGuard` | CRUD e ranking continuam; ocultar continua derrubando ponto (D12) |
  | depois de `availableUntil` | sem acesso (`validateEventAccess.service.ts:40`) | ranking continua; telefone anonimizado pelo job da `guest-identity` |

  `startAt` é gravado como início do dia e `endAt` como fim do dia (`createEvent.service.ts:51-52`,
  `updateEvent.service.ts:108-109`). A janela de desafios, portanto, é o(s) dia(s) inteiro(s) do evento.

### 1.4 Receita, dependências e custo

- Sem efeito em checkout. Diferencial de produto (nota `specs/research/guest-gamification.md`).
- Sem serviço externo, sem dependência nova, sem variável de ambiente nova.
- S3: a foto do desafio é uma foto que o convidado já mandaria; custo igual.
- Postgres: duas tabelas pequenas (dezenas de desafios por evento; convidados × desafios na fila) e uma
  consulta de ranking por abertura de modal e por envio de foto de quem está com o ranking aberto (§6.3).

### 1.5 Fontes

Lidos: a spec; `specs/research/guest-gamification.md`; `.claude/cycle-policy.md`; `.claude/commands/analyze.md`;
`docs/feature-analysis-guide.md`; `apps/api/CLAUDE.md`; `apps/web/CLAUDE.md`; `AGENTS.md`;
`docs/features/guest-identity/analyze/plan.md` (D8 e D9) e `develop/handoff.md`; o código citado ao longo do
plano.

Referências não lidas: nenhuma. A spec não aponta Figma, print nem card.

---

## 2. Dados (Prisma + Postgres)

Tudo em `apps/api/prisma/schema/event.prisma` (mesmo arquivo do `EventGuestModel`) e
`apps/api/prisma/schema/memory.prisma`.

### 2.1 Colunas novas em `EventModel`

| Campo | Tipo | Null | Default no banco | Por quê |
|---|---|---|---|---|
| `challengesEnabled` → `challenges_enabled` | `Boolean` | não | `false` | a spec manda nascer desligado em todo evento existente; o `true` de evento novo vem da API (§4.3) |
| `challengePrize` → `challenge_prize` | `String` | sim | — | texto livre opcional do organizador; 280 caracteres no DTO, como a mensagem de boas-vindas do onboarding (`lib/services/event/schema.ts:31`) |

Nomes considerados: `challenges_enabled` (escolhido) × `gamification_enabled`; `challenge_prize` (escolhido) ×
`ranking_reward`. "Desafio" é a palavra que aparece na tela do organizador.

Onde guardar: na tabela `event` e não em `event_config`. O `EventConfig` não tem tela na Web (nenhum uso de
`welcomeMessage` fora do tipo, `shared/types/dtos/event/eventConfig.ts:22`) e a flag é editada no mesmo
formulário do evento (D1).

### 2.2 Model novo `ChallengeModel` (`challenge`)

| Campo | Tipo | Null | Default | Por quê |
|---|---|---|---|---|
| `id` | `Uuid` | não | `uuid()` | padrão |
| `eventId` → `event_id` | `Uuid` | não | — | dono |
| `title` | `String` | não | — | o texto do desafio, 3 a 120 caracteres |
| `createdAt`/`updatedAt`/`deletedAt` | `Timestamptz` | | | padrão; remover é soft delete |

- `event EventModel @relation(...)`; `challenges ChallengeModel[]` no `EventModel`.
- `memories MemoryModel[]`, `queueItems GuestChallengeQueueModel[]`.
- `@@index([eventId])`.

### 2.3 Model novo `GuestChallengeQueueModel` (`guest_challenge_queue`)

A ordem sorteada de cada convidado. Uma linha por convidado × desafio.

| Campo | Tipo | Null | Default | Por quê |
|---|---|---|---|---|
| `id` | `Uuid` | não | `uuid()` | padrão |
| `guestId` → `guest_id` | `Uuid` | não | — | o convidado (já carrega o evento) |
| `challengeId` → `challenge_id` | `Uuid` | não | — | o desafio |
| `position` | `Int` | não | — | ordem na fila; pular grava `max + 1` |
| `createdAt`/`updatedAt`/`deletedAt` | `Timestamptz` | | | padrão |

- `@@unique([guestId, challengeId])`: impede duas linhas do mesmo desafio para o mesmo convidado quando duas
  abas pedem o desafio ao mesmo tempo (`createMany` com `skipDuplicates`).
- O índice único começa por `guest_id`, então a busca da fila do convidado não precisa de outro índice.
- Relações para `EventGuestModel` (`queueItems` lá) e `ChallengeModel`, ambas `onDelete: Cascade`. Nenhum dos
  dois é apagado fisicamente hoje; o cascade só evita linha órfã se um dia for.

Nomes considerados: `guest_challenge_queue` (escolhido, diz o que é) × `guest_challenge` (parece guardar o
cumprimento, que não guarda) × `challenge_order`.

Cumprimento e pontos **não** têm coluna. Vêm da `memory` (§2.4). Guardar ponto exigiria mexer em
`updateMemory`, `updateBulkMemory`, `deleteMemory`, `deleteBulkMemory`, na desclassificação e na remoção de
desafio para manter o número certo (D2).

### 2.4 Coluna nova em `MemoryModel`

- `challengeId String? @map("challenge_id") @db.Uuid` +
  `challenge ChallengeModel? @relation(fields: [challengeId], references: [id], onDelete: SetNull)`.
- Nula em toda memória existente, em toda foto anônima e em toda foto comum de convidado identificado.
- **Sem índice novo.** As consultas desta feature filtram por `event_id` (índice existente,
  `memory.prisma:21`) ou por `guest_id` + `challenge_id` dentro de um evento. São centenas a poucos milhares
  de linhas por evento. Índice em `memory` custa lock de escrita no deploy (D13).

Regra de pontuação, aplicada em todas as consultas da §3 e da §4:

> Uma foto conta para o desafio `C` do convidado `G` se `memory.guest_id = G`, `memory.challenge_id = C`,
> `memory.hidden = false`, `memory.deleted_at IS NULL` e `challenge.deleted_at IS NULL`. Cada par `(G, C)` com
> pelo menos uma foto que conta vale 1 ponto. O momento do ponto é a foto mais antiga que conta. A posição
> ordena por pontos (desc) e, no empate, pelo momento do último ponto (asc). Desclassificados ficam fora.

Isso cobre a regra "se o organizador voltar a exibir a foto, o ponto volta, desde que o convidado não tenha
cumprido o mesmo desafio com outra foto": em qualquer caso o par vale 1, nunca 2.

### 2.5 Consultas

| Consulta | Onde | Forma | Índice |
|---|---|---|---|
| desafios ativos do evento | `challengeRepo.listByEvent(eventId)` | `findMany`, `orderBy: [{ createdAt: 'asc' }, { id: 'asc' }]` | `challenge_event_id_idx` |
| quantos desafios o evento já teve (inclusive removidos) | `challengeRepo.countByEventIncludingDeleted(eventId)` | `managerIncludingDeleted().count` | idem |
| desafio do evento por id | `challengeRepo.findByIdAndEvent(id, eventId)` | `findFirst` | PK |
| fila do convidado | `queueRepo.listByGuest(guestId)` | `findMany`, `orderBy: [{ position: 'asc' }, { id: 'asc' }]` | único `(guest_id, challenge_id)` |
| incluir desafios novos na fila | `queueRepo.appendMany(items)` | `createMany({ skipDuplicates: true })` | único |
| mover para o fim | `queueRepo.moveToEnd(guestId, challengeId)` | `aggregate _max position` + `upsert` | único |
| desafios já cumpridos pelo convidado | `memoryRepo.findCompletedChallengeIds(guestId)` | `findMany` com `distinct: ['challengeId']`, `hidden: false`, `challengeId: { not: null }` | sem índice novo; filtra por `guest_id` dentro de um evento |
| cumprimentos do evento | `memoryRepo.listChallengeCompletions(eventId, { includeDisqualified })` | `groupBy(['guestId', 'challengeId'])`, `_min: { createdAt }`, `where` com `challenge: { deletedAt: null }` e, se pedido, `guest: { disqualifiedAt: null }` | `memory_event_id_idx` |
| participantes do evento | `eventGuestRepo.listByEvent(eventId)` | `findMany` | único `(event_id, phone)` |

O Proxy do `manager()` injeta `deletedAt: null` só no nível de cima do `where`
(`base.repository.ts:17-33`). Os filtros de relação (`challenge.deletedAt`, `guest.disqualifiedAt`) são
escritos à mão.

### 2.6 Migration e deploy automático

Nome: `<timestamp>_challenges`, gerado por `pnpm --filter @qinstante/api migration:create`. O `/develop` da
`guest-identity` registrou que o `migrate diff` traz três índices de drift (`event_payment_id_key`,
`event_slug_unique_active` sem `WHERE`, `plan_type_key`). **Tirar esses três do SQL**, como foi feito lá.

SQL esperado:

```sql
-- AlterTable
ALTER TABLE "event" ADD COLUMN "challenge_prize" TEXT,
ADD COLUMN "challenges_enabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "memory" ADD COLUMN "challenge_id" UUID;

-- CreateTable
CREATE TABLE "challenge" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guest_challenge_queue" (
    "id" UUID NOT NULL,
    "guest_id" UUID NOT NULL,
    "challenge_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "guest_challenge_queue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "challenge_event_id_idx" ON "challenge"("event_id");

-- CreateIndex
CREATE UNIQUE INDEX "guest_challenge_queue_guest_id_challenge_id_key" ON "guest_challenge_queue"("guest_id", "challenge_id");

-- AddForeignKey
ALTER TABLE "memory" ADD CONSTRAINT "memory_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenge"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "challenge" ADD CONSTRAINT "challenge_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_challenge_queue" ADD CONSTRAINT "guest_challenge_queue_guest_id_fkey" FOREIGN KEY ("guest_id") REFERENCES "event_guest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guest_challenge_queue" ADD CONSTRAINT "guest_challenge_queue_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

Impacto em produção:

- **Aditiva.** Duas tabelas vazias, duas colunas nulas e uma `NOT NULL DEFAULT false`. Sem backfill.
- `ADD COLUMN ... NOT NULL DEFAULT false` com default constante não reescreve a tabela no Postgres 11+: é
  metadado. Todo evento existente lê `false`, que é o que a spec pede.
- `ADD CONSTRAINT ... FOREIGN KEY` em `memory` varre a tabela com lock `SHARE ROW EXCLUSIVE`, como a FK de
  `guest_id` da migration anterior. O item 9 do `docs/PRE-PRODUCTION.md` (criado pela `guest-identity`) já
  trata o caso; o `/develop` acrescenta lá que esta migration traz a segunda FK em `memory`. Mesmo plano B:
  `NOT VALID` + `VALIDATE CONSTRAINT` se a tabela for grande.
- **Versão anterior da API** durante a troca do container: o Prisma Client antigo ignora colunas e tabelas que
  não conhece. Um evento criado por ela nesse intervalo nasce com a flag desligada (default do banco). Aceito.
- Rollback: reverter o código basta. Desfazer o schema seria migration nova, nunca edição desta.
- A migration depende da `20261210180838_event_guest_table` (FK para `event_guest`). As duas saem na mesma
  branch, em commits separados, nessa ordem.

---

## 3. Contrato API ↔ Web

### 3.1 Rotas

| Método e path | Guard | Entrada | Saída (`data`) |
|---|---|---|---|
| `POST /v1/event` (existente) | `JwtAuthGuard` | + `challengesEnabled?: boolean` (multipart) | `EventDTO` + `challengesEnabled`, `challengePrize` |
| `PUT /v1/event/:id` (existente) | `JwtAuthGuard` | + `challengesEnabled?: boolean` | `{ id }` |
| `GET /v1/event/:id`, `GET /v1/event/guest/:id`, lista (existentes) | iguais | iguais | `EventDTO` com os dois campos novos |
| `GET /v1/event/:eventId/challenge` | `JwtAuthGuard` | — | `ChallengeDTO[]` |
| `POST /v1/event/:eventId/challenge` | `JwtAuthGuard` | `{ title }` | `ChallengeDTO` |
| `PUT /v1/event/:eventId/challenge/:id` | `JwtAuthGuard` | `{ title }` | `{ id }` |
| `DELETE /v1/event/:eventId/challenge/:id` | `JwtAuthGuard` | — | 204 |
| `PUT /v1/event/:eventId/challenge-prize` | `JwtAuthGuard` | `{ prize: string \| null }` | `{ id }` (do evento) |
| `GET /v1/event/:eventId/challenge-ranking` | `JwtAuthGuard` | — | `OrganizerChallengeRankingDTO` |
| `GET /v1/challenge/current` | `JwtEventAuthGuard` | — | `CurrentChallengeDTO` |
| `POST /v1/challenge/:id/skip` | `JwtEventAuthGuard` + `EventEndAtGuard` | — | `CurrentChallengeDTO` (o próximo) |
| `GET /v1/challenge/ranking` | `JwtEventAuthGuard` | — | `GuestChallengeRankingDTO` |
| `POST /v1/memory` (existente) | iguais | + `challengeId?: uuid` (multipart) | `MemoryDTO` sem mudança |
| `PUT /v1/event-guest/:id/disqualification` (existente, `guest-identity`) | `JwtAuthGuard` | `{ disqualified }` | `{ id }`; ganha consumidor na Web |

Prefixos: organizador em `/event/:eventId/...`, no mesmo padrão de `/event/:eventId/config/:id`
(`updateEventConfig.controller.ts:20`). Convidado em `/challenge/...`, separado, pelo mesmo motivo que a
`guest-identity` usou `/event-guest`: `GET /event/guest/:id` já existe com `:id` = evento. Rotas separadas
para o ranking do convidado e o do organizador, como a D8 da `guest-identity` recomendou: os payloads diferem
(telefone, nome completo, desclassificados), então o `Requester` e o `toMemoryAccessScope` continuam sem
conversão (D10).

### 3.2 DTOs de saída

```ts
// module/event/dto/challenge.dto.ts
export class ChallengeDTO extends BaseEntityDTO {
  eventId: string;
  title: string;
}

// module/event/dto/challengeRanking.dto.ts
export type ChallengeWindowState = 'not_started' | 'active' | 'finished';

export class CurrentChallengeDTO {
  enabled: boolean;               // flag do evento
  state: ChallengeWindowState;
  startAt: Date;                  // para "Os desafios começam em..."
  identified: boolean;            // token tem guestId
  challenge: { id: string; title: string } | null;
  completed: number;              // desafios ativos cumpridos pelo convidado
  total: number;                  // desafios ativos do evento
}

export class GuestRankingEntryDTO {
  position: number;
  name: string;                   // "Ana S."
  points: number;
}

export class GuestChallengeRankingDTO {
  enabled: boolean;
  state: ChallengeWindowState;
  prize: string | null;
  top: GuestRankingEntryDTO[];    // até 10
  me: { position: number | null; points: number } | null; // null: anônimo ou desclassificado
}

export class OrganizerRankingEntryDTO {
  guestId: string;
  name: string;                   // nome completo
  points: number;
  position: number | null;        // null para desclassificado
  phone: string | null;           // só para position 1, 2 e 3; null se anonimizado
  disqualified: boolean;
}

export class OrganizerChallengeRankingDTO {
  enabled: boolean;
  prize: string | null;
  participants: OrganizerRankingEntryDTO[]; // classificados por posição, depois sem ponto, depois desclassificados
}
```

Com `enabled: false`, o convidado recebe só `{ enabled: false, state, startAt, identified, challenge: null,
completed: 0, total: 0 }` no `current` e `{ enabled: false, state, prize: null, top: [], me: null }` no ranking.
Nenhum dado do jogo sai com a flag desligada.

Nenhum `guestId` sai na rota do convidado (D14 da `guest-identity`).

### 3.3 Exemplos

`GET /v1/challenge/current` (header `event-token` com `guestId`), 200:

```json
{
  "data": {
    "enabled": true,
    "state": "active",
    "startAt": "2026-12-12T03:00:00.000Z",
    "identified": true,
    "challenge": { "id": "9b1e...", "title": "Tire uma foto comendo um brigadeiro" },
    "completed": 3,
    "total": 10
  }
}
```

`GET /v1/challenge/ranking`, 200:

```json
{
  "data": {
    "enabled": true,
    "state": "active",
    "prize": "Os três primeiros ganham uma garrafa de espumante!",
    "top": [
      { "position": 1, "name": "Ana S.", "points": 7 },
      { "position": 2, "name": "Bruno", "points": 7 },
      { "position": 3, "name": "Carla M.", "points": 5 }
    ],
    "me": { "position": 14, "points": 2 }
  }
}
```

`GET /v1/event/:eventId/challenge-ranking`, 200:

```json
{
  "data": {
    "enabled": true,
    "prize": "Os três primeiros ganham uma garrafa de espumante!",
    "participants": [
      { "guestId": "6f1c...", "name": "Ana Souza", "points": 7, "position": 1, "phone": "11988887777", "disqualified": false },
      { "guestId": "a2d4...", "name": "Diego Lima", "points": 4, "position": 4, "phone": null, "disqualified": false },
      { "guestId": "c9e0...", "name": "Eva Rocha", "points": 0, "position": null, "phone": null, "disqualified": false },
      { "guestId": "f7b3...", "name": "Fábio Reis", "points": 9, "position": null, "phone": null, "disqualified": true }
    ]
  }
}
```

Quem tem 0 ponto não recebe posição: não está no ranking ainda. Os controllers devolvem o DTO cru e o
`TransformResponseInterceptor` embrulha em `{ data }`.

### 3.4 Erros

| Situação | Classe | Base | Status | `message` |
|---|---|---|---|---|
| evento inexistente ou de outro organizador (todas as rotas do organizador) | `<Ação>Errors.EventNotFound` | `NotFound` | 404 | `Evento não encontrado` |
| desafio inexistente, removido ou de outro evento (organizador) | `<Ação>Errors.ChallengeNotFound` | `NotFound` | 404 | `Desafio não encontrado` |
| título fora de 3 a 120 caracteres | `Challenge.create` lança | `InvalidParam` | 400 | `O desafio deve ter de 3 a 120 caracteres.` |
| 51º desafio do evento | `CreateChallengeErrors.LimitReached` | `InvalidParam` | 400 | `Cada evento pode ter no máximo 50 desafios.` |
| prêmio com mais de 280 caracteres | DTO (`@ValidatedMaxLength`) | pipe | 400 | `O prêmio pode ter no máximo 280 caracteres.` |
| pular com a flag desligada ou fora da janela | `SkipChallengeErrors.NotActive` | `InvalidParam` | 400 | `Os desafios não estão disponíveis agora.` |
| pular sem estar identificado | `SkipChallengeErrors.GuestNotIdentified` | `InvalidParam` | 400 | `Informe seu nome e telefone para participar dos desafios.` |
| pular desafio inexistente, removido ou de outro evento | `SkipChallengeErrors.ChallengeNotFound` | `NotFound` | 404 | `Desafio não encontrado` |
| pular depois do `endAt` | `EventEndAtGuard` | — | 403 | existente |

"Sem identificação" não usa 401: o `eventClient` da Web apaga o cookie e manda para `/` em qualquer 401
(`lib/clients/event.ts:72-77`).

`challengeId` inválido no `POST /v1/memory` não gera erro além do formato (`@ValidatedUUID` → 400 do pipe).
Desafio de outro evento, removido, flag desligada, fora da janela ou convidado anônimo: a foto é salva sem
vínculo (D8).

A Web só mostra a `message`; nenhum identificador estável novo.

### 3.5 Quem quebra

- `EventDTO` ganha dois campos. A Web passa a lê-los; quem não lê não quebra.
- `CreateEventRequest` (`lib/services/event/types.ts:3-14`) ganha `challengesEnabled?`. A API trata ausência
  como `true` na criação e como "sem mudança" na edição.
- `CreateMemoryRequest` (`lib/services/memory/types.ts:4-9`) ganha `challengeId?`.
- Ordem de deploy: a API publica primeiro. A Web antiga não manda `challengesEnabled`; evento criado por ela
  nasce ligado (default da API) e com os 10 desafios. Não há tela antiga que mostre desafio, então nada aparece
  para o convidado até a Web nova subir. Aceito.

---

## 4. API

Tudo em `apps/api/src/module/event/`. Um módulo agregador novo `useCases/challenge/challenge.module.ts`,
importado em `useCases/eventApplication.module.ts`.

### 4.1 Domínio

`domain/challenge/`:

- `challenge.ts` — entidade `Challenge` (`eventId`, `title`, datas). `create()` valida com
  `Guard.againstNullOrUndefinedBulk` (`eventId`, `title`), faz `trim` e colapsa espaços no título e exige 3 a
  120 caracteres (`GenericErrors.InvalidParam`, mensagem da §3.4). Método `rename(title)` com a mesma regra.
- `challenge.consts.ts` — `MAX_CHALLENGES_PER_EVENT = 50`, `MAX_CHALLENGE_PRIZE_LENGTH = 280` e
  `DEFAULT_WEDDING_CHALLENGES`, os dez textos da spec:

  ```ts
  export const DEFAULT_WEDDING_CHALLENGES = [
    'Tire uma foto comendo um brigadeiro',
    'Tire uma foto com alguém que você não conhece',
    'Tire uma foto da noiva',
    'Tire uma foto dançando na pista',
    'Tire uma foto brindando com os noivos',
    'Tire uma selfie com os padrinhos',
    'Tire uma foto da mesa do bolo',
    'Tire uma foto com a pessoa mais velha da festa',
    'Tire uma foto da sua decoração favorita',
    'Tire uma foto do noivo',
  ];
  ```

- `guestChallengeQueueItem.ts` — entidade `GuestChallengeQueueItem` (`guestId`, `challengeId`, `position`).
- `services/rankChallengeGuests.ts` — **função pura**, sem injeção:

  ```ts
  export interface ChallengeCompletion { guestId: string; challengeId: string; doneAt: Date }
  export interface RankedGuest { guestId: string; points: number; reachedAt: Date; position: number }

  export function rankChallengeGuests(completions: ChallengeCompletion[]): RankedGuest[]
  ```

  Agrupa por `guestId`, `points` = número de pares, `reachedAt` = maior `doneAt` do convidado; ordena por
  `points` desc, `reachedAt` asc e `guestId` asc (desempate final só para a ordem ser estável); `position` =
  índice + 1. Recebe os cumprimentos já com uma linha por par (o `groupBy` da §2.5 faz isso).
- `services/shuffle.ts` — `shuffle<T>(items: T[], random = Math.random): T[]` (Fisher–Yates). O `random`
  injetável deixa o teste determinístico.

Mudanças em domínio existente:

- `domain/event/event.ts`: props `challengesEnabled?: boolean`, `challengePrize?: string`; getters
  (`challengesEnabled` devolve `this.props.challengesEnabled === true`); setter de `challengePrize`; e

  ```ts
  public challengeWindow(now: Date = new Date()): 'not_started' | 'active' | 'finished' {
    if (now < this.startAt) return 'not_started';
    if (now > this.endAt) return 'finished';
    return 'active';
  }
  ```

  **Sem default em `Event.create`**: o `updateEvent` reconstrói o evento com `Event.create`
  (`updateEvent.service.ts:101-115`), e um default ali gravaria `false` em toda edição que não mandasse a
  flag. Quem cria passa o valor; quem edita copia o atual (§4.3).
- `domain/eventGuest/guestName.ts`: getter `publicName` — primeira palavra + espaço + inicial da última
  palavra em maiúscula + `.`; com uma palavra só, só ela ("Ana Souza" → "Ana S.", "Bruno" → "Bruno",
  "ana de souza" → "ana S."). É o único formato que sai na rota do convidado.
- `domain/memory/memory.ts`: prop `challengeId?: UniqueEntityID` com getter.

### 4.2 Repositórios, mappers e DTO

Interfaces novas (`repositories/`), cada uma com `Symbol`, implementação em `implementations/` via
`this.manager()`, fake em `tests/repositories/` (métodos novos como `jest.fn()`) e entidade fake em
`tests/entities/` (`fakeChallenge`/`insertFakeChallenge`, `fakeGuestChallengeQueueItem`/`insertFake...`):

```ts
export interface IChallengeRepository extends IBaseRepository<Challenge> {
  listByEvent(eventId: GenericId): Promise<Challenge[]>;
  findByIdAndEvent(id: GenericId, eventId: GenericId): SingleEntityResponse<Challenge>;
  countByEvent(eventId: GenericId): Promise<number>;
  countByEventIncludingDeleted(eventId: GenericId): Promise<number>;
}
export const IChallengeRepositorySymbol = Symbol('IChallengeRepository');

export interface IGuestChallengeQueueRepository extends IBaseRepository<GuestChallengeQueueItem> {
  listByGuest(guestId: GenericId): Promise<GuestChallengeQueueItem[]>;
  appendMany(items: GuestChallengeQueueItem[]): Promise<void>; // createMany skipDuplicates
  moveToEnd(guestId: GenericId, challengeId: GenericId): Promise<void>;
}
export const IGuestChallengeQueueRepositorySymbol = Symbol('IGuestChallengeQueueRepository');
```

- `ChallengeRepository`: `usesSoftDelete = true`; `countByEventIncludingDeleted` usa
  `this.managerIncludingDeleted().count` (`base.repository.ts:60`).
- `GuestChallengeQueueRepository.moveToEnd`: lê `_max.position` da fila do convidado e faz `upsert` em
  `guestId_challengeId` com `position = max + 1`. Corrida entre dois "pular" do mesmo convidado pode deixar
  duas posições iguais; a ordenação desempata por `id`. Aceito.
- Registrar os dois em `implementations/factories/event.repository.module.ts` (providers e exports), junto com
  `IMemoryRepositorySymbol` nos exports se o use case de desafio não declarar o seu.

`IMemoryRepository` ganha:

```ts
findCompletedChallengeIds(guestId: GenericId): Promise<string[]>;
listChallengeCompletions(eventId: GenericId, options?: { includeDisqualified?: boolean }): Promise<ChallengeCompletion[]>;
```

`listChallengeCompletions`:

```ts
const rows = await this.manager().groupBy({
  by: ['guestId', 'challengeId'],
  where: {
    eventId: UniqueEntityID.raw(eventId),
    hidden: false,
    guestId: { not: null },
    challengeId: { not: null },
    challenge: { deletedAt: null },
    ...(!options?.includeDisqualified && { guest: { disqualifiedAt: null, deletedAt: null } }),
  },
  _min: { createdAt: true },
});
return rows.map((row) => ({ guestId: row.guestId, challengeId: row.challengeId, doneAt: row._min.createdAt }));
```

`IEventGuestRepository` ganha `listByEvent(eventId)`.

Mappers:

- `mappers/challenge.mapper.ts` (`toDomain`, `toPersistence`, `toDTO`) e
  `mappers/guestChallengeQueueItem.mapper.ts` (`toDomain`, `toPersistence`; `toDTO` não é usado).
- `mappers/event.mapper.ts`: `challengesEnabled` e `challengePrize` nos três métodos (`toDTO`:
  `challengePrize ?? null`).
- `mappers/memory.mapper.ts`: `challengeId` em `toDomain`/`toPersistence`; `toDTO` **não** expõe.
- `dto/event.dto.ts`: `@ApiProperty() challengesEnabled: boolean`,
  `@ApiProperty({ nullable: true }) challengePrize: string | null`.
- `dto/challenge.dto.ts` e `dto/challengeRanking.dto.ts` com as classes da §3.2 e `@ApiProperty`.
- `fakeEvent.ts`, `fakeMemory.ts`: aceitam os campos novos no override.

### 4.3 `createEvent` e `updateEvent`

`createEvent/dto/createEvent.dto.ts`:

```ts
@IsOptional()
@ValidatedBoolean('desafios e ranking')
challengesEnabled?: boolean;
```

O `UpdateEventDTO` herda por `PartialType`.

`createEvent.service.ts` (pseudo-diff):

```ts
   const event = Event.create({
     ...dto,
+    challengesEnabled: dto.challengesEnabled ?? true,
     startAt: startOfDay(dto.startAt),
 ...
-    return this.eventRepo.save(event);
+    const savedEvent = await this.eventRepo.save(event);
+
+    if (savedEvent.challengesEnabled) {
+      await this.seedDefaultChallenges.execute({ eventId: savedEvent.id });
+    }
+
+    return savedEvent;
```

`updateEvent.service.ts`:

```ts
     const event = Event.create(
       {
 ...
+        challengesEnabled: coalesce(dto.challengesEnabled, currentEvent.challengesEnabled),
+        challengePrize: currentEvent.challengePrize,
         config: currentEvent.config,
 ...
-    return this.eventRepo.update(event);
+    const rawId = await this.eventRepo.update(event);
+
+    if (event.challengesEnabled && !currentEvent.challengesEnabled) {
+      await this.seedDefaultChallenges.execute({ eventId: event.id });
+    }
+
+    return rawId;
```

Os dois controllers já rodam o service em `transactionManager.run` (`createEvent.controller.ts:52`,
`updateEvent.controller.ts:50`): evento e desafios gravam juntos ou não gravam.

O formulário de edição manda o evento inteiro de volta (`editar/page.tsx:30-41` espalha `...fields`); por
isso `challengePrize` **não** entra no `UpdateEventDTO` e o `whitelist` descarta o que vier. O prêmio só muda
pela rota própria (§4.6).

Módulos: `CreateEventModule` e `UpdateEventModule` importam o `SeedDefaultChallengesModule`.

### 4.4 Use case interno `seedDefaultChallenges` (`useCases/challenge/seedDefaultChallenges/`)

Sem controller. `seedDefaultChallenges.service.ts`, `.module.ts` (exporta o service), `.service.spec.ts`.

```ts
async execute({ eventId }: { eventId: UniqueEntityID }) {
  const everHadChallenges = await this.challengeRepo.countByEventIncludingDeleted(eventId);
  if (everHadChallenges > 0) return;

  const base = Date.now();
  const challenges = DEFAULT_WEDDING_CHALLENGES.map((title, index) =>
    Challenge.create({ eventId, title, createdAt: new Date(base + index) }),
  );

  await this.challengeRepo.createBulk(challenges);
}
```

- "Ao ligar pela primeira vez" (spec) = o evento nunca teve desafio, nem removido. Quem apagou todos e
  desligou/religou continua sem desafio e cria os seus (D5).
- O `createdAt` com 1 ms de diferença mantém, na tela do organizador, a ordem da lista da spec. O
  `createManyAndReturn` (`base.repository.ts:98-104`) daria o mesmo horário para os dez.

### 4.5 CRUD do organizador (`useCases/challenge/`)

Quatro use cases, cada um com controller, service, error, module, `dto/`, `.service.spec.ts`. Todos com
`JwtAuthGuard`, `@GetUser()`, `@ValidatedParams('eventId')` e o mesmo começo no service:

```ts
const event = await this.eventRepo.findById(dto.eventId);
if (!event || (!dto.isAdmin && !event.isOwnedBy(dto.userId))) throw new XErrors.EventNotFound();
```

| Use case | Rota | DTO de entrada | Regra |
|---|---|---|---|
| `listChallenges` | `GET /event/:eventId/challenge` | — | `listByEvent`; devolve `ChallengeMapper.toDTO` de cada um |
| `createChallenge` | `POST /event/:eventId/challenge` | `@ValidatedString('desafio') title` | `countByEvent >= MAX` → `LimitReached`; `Challenge.create`; `create`. A fila de quem já participa recebe o desafio no próximo `current` (§4.7) |
| `updateChallenge` | `PUT /event/:eventId/challenge/:id` | `@ValidatedString('desafio') title` | `findByIdAndEvent`, senão `ChallengeNotFound`; `rename`; `update`. Pontos já feitos ficam |
| `deleteChallenge` | `DELETE /event/:eventId/challenge/:id` | — | `findByIdAndEvent`, senão `ChallengeNotFound`; `delete` (soft). Some da fila e o ponto cai pelo filtro `challenge.deletedAt` |

Campos do servidor (`eventId`, `id`, `userId`, `isAdmin`) com `@ApiHideProperty()`, preenchidos **depois** do
`...body` no controller. `create`, `update` e `delete` dentro de `transactionManager.run`, como o
`updateMemory.controller.ts`. O `DELETE` responde 204 como o `deleteMemory.controller.ts:18-19`.

### 4.6 `updateChallengePrize` (`useCases/challenge/updateChallengePrize/`)

- `PUT /v1/event/:eventId/challenge-prize`, `JwtAuthGuard`.
- DTO:

  ```ts
  export class UpdateChallengePrizeDTO {
    @IsOptional()
    @ValidatedString('prêmio')
    @ValidatedMaxLength('prêmio', MAX_CHALLENGE_PRIZE_LENGTH, { message: 'O prêmio pode ter no máximo 280 caracteres.' })
    prize?: string | null;

    @ApiHideProperty() eventId: string;
    @ApiHideProperty() userId: string;
    @ApiHideProperty() isAdmin: boolean;
  }
  ```

- Service: posse do evento (§4.5) → `event.challengePrize = prize || null` (string vazia é ausência) →
  `eventRepo.update(event)` → `{ id }`. O evento vem do `findById`, então as outras colunas vão com o valor que
  já têm.

### 4.7 `findCurrentChallenge` (`useCases/challenge/findCurrentChallenge/`)

- `GET /v1/challenge/current`, `JwtEventAuthGuard` **sem** `EventEndAtGuard` (depois do fim responde
  `state: 'finished'`). `@GetEvent() event`, `@GetEventSession() session`.
- `execute({ event, guestId, now = new Date() })`:
  1. `state = event.challengeWindow(now)`. Base da resposta: `enabled`, `state`, `startAt`,
     `identified: !!guestId`.
  2. Flag desligada → resposta com `challenge: null`, `completed: 0`, `total: 0`.
  3. Sem `guestId` ou `state !== 'active'` → `challenge: null`; `total` = `listByEvent(...).length`;
     `completed` = cumpridos só se houver `guestId`.
  4. Ativo e identificado:
     - `challenges = challengeRepo.listByEvent(eventId)`;
     - `queue = queueRepo.listByGuest(guestId)`;
     - desafios sem linha na fila → `shuffle` → `appendMany` com posições a partir de `max(queue.position) + 1`
       (ou 0 na primeira vez). É aqui que o convidado "entra nos desafios" e que desafio criado depois vai para
       o fim da fila de quem já participa;
     - `done = memoryRepo.findCompletedChallengeIds(guestId)`;
     - `challenge` = primeiro item da fila, por `position`, cujo desafio está em `challenges` e não está em
       `done`. Desafio removido não está em `challenges`; desafio com foto oculta saiu de `done`, então volta na
       posição que tinha.
  5. `completed` = interseção de `done` com os ids ativos; `total` = `challenges.length`.
- Escreve na fila sem `transactionManager`: o `appendMany` é uma instrução só e idempotente.
- Desclassificado continua recebendo desafio (D11).

Custo por chamada: três consultas leves e, só na primeira vez ou depois de desafio novo, um `INSERT`.

### 4.8 `skipChallenge` (`useCases/challenge/skipChallenge/`)

- `POST /v1/challenge/:id/skip`, `JwtEventAuthGuard` + `EventEndAtGuard`.
- `execute`:
  1. flag desligada ou `challengeWindow(now) !== 'active'` → `NotActive`;
  2. sem `guestId` → `GuestNotIdentified`;
  3. `challengeRepo.findByIdAndEvent(id, event.id)` → senão `ChallengeNotFound`;
  4. `queueRepo.moveToEnd(guestId, id)`;
  5. devolve `findCurrentChallengeService.execute(...)`: o próximo desafio na mesma resposta, uma ida à rede a
     menos no celular.
- Sem limite de quantidade (spec). Pular só reescreve uma linha.

### 4.9 `createMemory` aceita o desafio

- `dto/createMemory.dto.ts`:

  ```ts
  @IsOptional()
  @ValidatedUUID('desafio')
  challengeId?: string;
  ```

- `createMemory.service.ts` injeta `IChallengeRepositorySymbol` e decide o vínculo antes de montar a memória:

  ```ts
  private async resolveChallengeId(dto: CreateMemoryDTO, now: Date): Promise<UniqueEntityID | undefined> {
    if (!dto.challengeId || !dto.guestId || !dto.event?.challengesEnabled) return undefined;
    if (dto.event.challengeWindow(now) !== 'active') return undefined;

    const challenge = await this.challengeRepo.findByIdAndEvent(dto.challengeId, dto.eventId);
    return challenge?.id;
  }
  ```

  `Memory.create({ ..., challengeId: await this.resolveChallengeId(dto, new Date()) })`.
- Qualquer condição falha → foto salva sem vínculo, sem erro (D8). Uma segunda foto do mesmo desafio fica com
  `challenge_id` preenchido e não soma (a regra da §2.4 conta o par uma vez).
- `createMemory.module.ts` registra o `ChallengeRepository`.

### 4.10 `getGuestChallengeRanking` (`useCases/challenge/getGuestChallengeRanking/`)

- `GET /v1/challenge/ranking`, `JwtEventAuthGuard` sem `EventEndAtGuard` (ranking final até o
  `availableUntil`).
- `execute({ event, guestId })`:
  1. flag desligada → resposta vazia (§3.2);
  2. `completions = memoryRepo.listChallengeCompletions(eventId)` (sem desclassificados);
  3. `ranked = rankChallengeGuests(completions)`;
  4. `top = ranked.slice(0, 10)`; nomes por `eventGuestRepo.findByIds(top.map(g => g.guestId))`, convertidos
     com `name.publicName`;
  5. `me`: sem `guestId` → `null`; desclassificado → `null`; está em `ranked` → `{ position, points }`; senão
     `{ position: null, points: 0 }`. Para saber se é desclassificado, um `findById` do convidado.
  6. `prize = event.challengePrize ?? null`.
- Nunca devolve telefone nem `guestId`.

### 4.11 `getOrganizerChallengeRanking` (`useCases/challenge/getOrganizerChallengeRanking/`)

- `GET /v1/event/:eventId/challenge-ranking`, `JwtAuthGuard`, posse como na §4.5.
- `execute`:
  1. `guests = eventGuestRepo.listByEvent(eventId)`;
  2. `completions = memoryRepo.listChallengeCompletions(eventId, { includeDisqualified: true })`;
  3. separa os desclassificados (`guest.isDisqualified`); `ranked = rankChallengeGuests(completions dos
     classificados)`;
  4. monta `participants`: classificados com ponto, na ordem do ranking; depois classificados sem ponto
     (`position: null`), por nome; depois desclassificados com os pontos que teriam e `position: null`;
  5. `phone = position <= 3 ? guest.phone?.value ?? null : null`.
- Sem paginação: um casamento tem algumas centenas de convidados e uma fração participa. A lista inteira cabe
  numa resposta (D15).

### 4.12 Log

Nenhuma rota nova recebe telefone no corpo. A resposta do ranking do organizador tem telefone, mas o
`LogRequestInterceptor` grava o corpo da requisição, não o da resposta (`logRequest.interceptor.ts:68-72`).
Nada a mudar.

---

## 5. Web (`apps/web`)

### 5.1 Tipos

- `shared/types/dtos/event/event.ts`: `EventDTO` ganha `challengesEnabled: boolean` e
  `challengePrize?: string | null`.
- `shared/types/dtos/event/challenge.ts` (exportado no `index.ts` da pasta):

  ```ts
  export interface ChallengeDTO extends BaseDTO { eventId: string; title: string }
  export type ChallengeWindowState = 'not_started' | 'active' | 'finished';
  export interface CurrentChallengeDTO {
      enabled: boolean;
      state: ChallengeWindowState;
      startAt: string;
      identified: boolean;
      challenge: { id: string; title: string } | null;
      completed: number;
      total: number;
  }
  export interface GuestRankingEntryDTO { position: number; name: string; points: number }
  export interface GuestChallengeRankingDTO {
      enabled: boolean;
      state: ChallengeWindowState;
      prize: string | null;
      top: GuestRankingEntryDTO[];
      me: { position: number | null; points: number } | null;
  }
  export interface OrganizerRankingEntryDTO {
      guestId: string;
      name: string;
      points: number;
      position: number | null;
      phone: string | null;
      disqualified: boolean;
  }
  export interface OrganizerChallengeRankingDTO {
      enabled: boolean;
      prize: string | null;
      participants: OrganizerRankingEntryDTO[];
  }
  ```

- `lib/services/event/types.ts`: `CreateEventRequest.challengesEnabled?: boolean`.
- `lib/services/memory/types.ts`: `CreateMemoryRequest.challengeId?: string`.

### 5.2 Services

- `lib/services/challenge/{service.ts, types.ts, schema.ts, index.ts}`, `ChallengeService extends BaseService`:

  | Método | Chamada |
  |---|---|
  | `listByEvent(eventId)` | `GET /event/${eventId}/challenge` |
  | `create(eventId, { title })` | `POST /event/${eventId}/challenge` |
  | `update(eventId, id, { title })` | `PUT /event/${eventId}/challenge/${id}` |
  | `delete(eventId, id)` | `DELETE /event/${eventId}/challenge/${id}` |
  | `updatePrize(eventId, { prize })` | `PUT /event/${eventId}/challenge-prize` |
  | `findOrganizerRanking(eventId)` | `GET /event/${eventId}/challenge-ranking` |
  | `findCurrent()` | `GET /challenge/current` |
  | `skip(id)` | `POST /challenge/${id}/skip` |
  | `findRanking()` | `GET /challenge/ranking` |

  Registrado em `lib/clients/client.ts` **e** `lib/clients/event.ts`: o `useApi()` devolve a união dos dois, e
  o `/develop` da `guest-identity` mostrou que serviço só num deles não compila (handoff, desvio 4). Exportado
  em `lib/services/index.ts`.
- `schema.ts` (Yup):
  - `challengeSchema`: `title` obrigatório, `trim`, 3 a 120, `O desafio deve ter de 3 a 120 caracteres.`;
  - `challengePrizeSchema`: `prize` opcional, `trim`, máx. 280, `O prêmio pode ter no máximo 280 caracteres.`
- `lib/services/eventGuest/service.ts`: `disqualify(id, disqualified)` → `PUT /event-guest/${id}/disqualification`.
- `lib/services/event/schema.ts`: `challengesEnabled: yup.boolean().optional()` em `createEventRequestSchema`,
  `updateEventRequestSchema` e `onboardingEventSchema`.

### 5.3 Hooks (`shared/hooks/`, exportados no `index.ts`)

| Hook | Query key | Detalhe |
|---|---|---|
| `useChallengeCrud(eventId)` | `LIST_CHALLENGES` + `eventId` | `useQuery` com `enabled: !!eventId`; mutations `create`, `update`, `delete`, `updatePrize` com `successAlert` e `invalidateQueries` da lista (e de `FIND_EVENT_BY_ID` no prêmio); `errorAlert(handleClientError(error))` |
| `useOrganizerChallengeRanking(eventId)` | `ORGANIZER_CHALLENGE_RANKING` + `eventId` | `refetchOnWindowFocus: true`; `disqualifyMutation` invalida o ranking |
| `useCurrentChallenge()` | `CURRENT_CHALLENGE` + `guestId` | `enabled: !!event?.challengesEnabled && !!guestId`; `skipMutation` grava a resposta com `setQueryData` (sem refetch) |
| `useGuestChallengeRanking(enabled)` | `GUEST_CHALLENGE_RANKING` | `enabled` só com o modal aberto; sem polling |

A tela de envio, no `onSuccess` do `createMemoryMutation` (`(pages)/page.tsx:33-44`), invalida
`CURRENT_CHALLENGE` e `GUEST_CHALLENGE_RANKING`. Query inativa só fica marcada como velha; a requisição sai
quando o cartão ou o modal está na tela.

### 5.4 Estado da foto do desafio (`shared/store/useMemory.ts`)

- Campo `challenge: { id: string; title: string } | null` no estado (fora do `partialize`, que só persiste
  configuração, linha 238).
- `setImage` zera `challenge`; ação nova `setChallenge(challenge)`. `resetMemory` e `completeUpload` zeram
  pelo `initialState`.
- O `CameraButton` chama `setImage` e depois `onImageCapture` (`CameraButton/index.tsx:111-120`). O botão do
  cartão passa `onImageCapture={() => setChallenge(current)}`: foto pelos botões principais sai sem desafio,
  foto pelo botão do cartão sai com desafio.
- `CameraButton` ganha a prop opcional `label` (padrão `'Tirar uma foto'`, linha 205).

### 5.5 Flag no cadastro

- `EventForm` (`eventos/(components)/EventForm/index.tsx`), na coluna da direita, para qualquer usuário:

  ```tsx
  <HookFormSwitch
      name="challengesEnabled"
      label="Desafios e ranking para os convidados"
      helperText="Os convidados recebem desafios de foto e disputam um ranking durante a festa."
  />
  ```

- `cadastrar/page.tsx`: `useForm({ resolver, defaultValues: { challengesEnabled: true } })`. O `onSubmit` já
  espalha `...rest`.
- `editar/page.tsx`: o `form.reset({ ...event })` já traz o valor; o `onSubmit` já espalha `...fields`.
- `criar-evento/page.tsx`: `defaultValues` ganha `challengesEnabled: true`; o passo `customize` ganha o mesmo
  switch abaixo da mensagem de boas-vindas; o `createEventMutation.mutateAsync` (linha 273) manda
  `challengesEnabled: Boolean(values.challengesEnabled)`; a revisão (`dl` da linha 485) ganha a linha
  "Desafios: Ligados/Desligados".
- `GuestPreview.tsx`: prop `challengesEnabled`; quando ligada, um cartão pequeno abaixo dos dois botões com
  "Desafio: Tire uma foto comendo um brigadeiro". É a forma de o organizador ver o que o convidado vai ver.

### 5.6 Tela do organizador `eventos/(pages)/[id]/desafios/`

Árvore:

```
eventos/(pages)/[id]/desafios/
  page.tsx                                ← usa useEventPage()
  (components)/ChallengePrizeForm/index.tsx
  (components)/ChallengeList/index.tsx
  (components)/ChallengeFormModal/index.tsx
  (components)/ChallengeRanking/index.tsx
```

- Menu: `EventCard` (`eventos/(components)/EventCard/index.tsx:53-67`) ganha a ação "Desafios" (ícone
  `TrophyOutlined`) em `actionsForConfirmedStatus` e em `actionsForPendingPayment`.
- `page.tsx`: `PageBreadcrumb` "Desafios e ranking"; com `event.challengesEnabled === false`, um `Alert` do tipo
  `info` no topo: "Os desafios estão desligados. Os convidados não veem desafios nem ranking." com link para
  `editar`. O CRUD continua usável com a flag desligada.
- `ChallengePrizeForm`: `HookFormTextArea name="prize"` (máx. 280, `rows={3}`), schema `challengePrizeSchema`,
  botão "Salvar prêmio" com `loading`. `reset` com `event.challengePrize ?? ''` quando o evento chega.
- `ChallengeList`: lista simples em `Box` (não tabela), um item por desafio com o título e dois botões de ícone
  (`aria-label` "Editar desafio" e "Remover desafio"); remover pede confirmação com o `popConfirm` de `ui/`:
  "Remover este desafio? Os pontos dele deixam de contar." Botão "Adicionar desafio" abre o
  `ChallengeFormModal`. Estado vazio: "Nenhum desafio. Adicione o primeiro." Contador "N de 50".
- `ChallengeFormModal`: `Modal` de `ui/` com `HookFormInput name="title"`, schema `challengeSchema`, usado para
  criar e editar.
- `ChallengeRanking`: `table` de `ui/` com `createColumn<OrganizerRankingEntryDTO>()`: Posição (`—` quando
  `null`), Nome (com selo "Desclassificado"), Pontos, Telefone (`formatPhone`; vazio fora do pódio), Ação
  ("Desclassificar" / "Readmitir", com `popConfirm`). Botão "Atualizar" (`refetch`). Texto abaixo: "O
  telefone aparece só para os três primeiros, para combinar o prêmio." Estado vazio: "Ninguém participou
  ainda."
- Superfícies novas em claro e escuro, com `dark:` nos tokens do tema.

### 5.7 Frente do convidado: tela de envio

Árvore:

```
app/(event)/(private)/evento/[slug]/
  (components)/GuestChallenges/index.tsx   ← decide entre identificação e cartão
  (components)/ChallengeCard/index.tsx
  (components)/RankingButton/index.tsx     ← abre o modal
  (components)/RankingModal/index.tsx      ← next/dynamic, ssr: false
  (pages)/page.tsx                         ← troca <GuestIdentity> por <GuestChallenges>
  (pages)/fotos/page.tsx                   ← <RankingButton> ao lado do título
  (components)/CameraButton/index.tsx      ← prop label
```

`GuestChallenges` (substitui o `<GuestIdentity hidden={isUploading} />` da linha 79):

| Condição | Mostra |
|---|---|
| `isUploading` | nada |
| `!event.challengesEnabled` | nada. O cartão "Participar" da `guest-identity` fala de desafios; sem desafios ele não aparece (D16) |
| sem `guestId` | `<GuestIdentity />` como está hoje |
| com `guestId` | `<ChallengeCard />` |

`ChallengeCard`, por `state`:

- `not_started`: "Os desafios começam em {data por extenso do `startAt`}." + `RankingButton`.
- `active` com `challenge`: rótulo "Desafio {completed + 1} de {total}", o título em destaque, um
  `CameraButton label="Tirar a foto do desafio"` com `onImageCapture` (§5.4) e um botão de texto "Pular" com
  `loading` e bloqueio de duplo clique. Abaixo, `RankingButton`.
- `active` sem `challenge` e `completed === total > 0`: "Você completou todos os desafios!" + `RankingButton`.
- `active` com `total === 0`: "Nenhum desafio por enquanto." + `RankingButton`.
- `finished`: não aparece na tela de envio (o `EventContext` já levou para `/fotos`).
- `enabled: false` (flag desligada no meio da festa): nada.
- Carregando: um bloco de altura fixa com `animate-pulse`, para o layout não pular.

`MemoryPreview` (`(components)/MemoryPreview/index.tsx`): se `challenge` estiver no store, uma linha acima do
campo de mensagem: "Foto do desafio: {título}". A tela de envio manda `challengeId: challenge?.id` no
`createMemoryMutation.mutate` (linha 49) e o `successAlert` vira "Desafio cumprido! +1 ponto" quando havia
desafio.

### 5.8 Ranking do convidado

- `RankingButton`: botão secundário "Ver ranking" com ícone de troféu; abre o `RankingModal`, carregado com
  `next/dynamic` só no primeiro toque (o mesmo padrão do `GuestIdentityForm`, `GuestIdentity/index.tsx:10`).
- `RankingModal`: `Modal` de `ui/` com `hideActions` (prop criada pela `guest-identity`). Conteúdo:
  - prêmio, se houver, num bloco em destaque;
  - lista ordenada dos 10 primeiros: posição, nome ("Ana S."), pontos; a linha do próprio convidado em
    destaque quando ele está no top 10;
  - abaixo, se `me.position > 10`: "Sua posição: 14º, com 2 pontos"; se `me.points === 0`: "Você ainda não
    pontuou."; se `me === null` e anônimo: "Informe seu nome e telefone na tela de envio para participar.";
  - com `state === 'finished'`: título "Ranking final";
  - vazio: "Ninguém pontuou ainda. Seja o primeiro!";
  - botão "Atualizar" (`refetch`), sem atualização automática.
- Galeria `/fotos` (`(pages)/fotos/page.tsx`): `RankingButton` perto do título quando
  `event.challengesEnabled`. É a única entrada para o ranking final depois do fim do evento.

### 5.9 Dark mode, mobile e performance

- Superfícies para o QA conferir em claro e escuro, 375 px primeiro: switch no `EventForm` e no
  `criar-evento`, cartão na `GuestPreview`, página `desafios` (alerta, prêmio, lista, modal, tabela, selo de
  desclassificado), `ChallengeCard` em todos os estados, linha "Foto do desafio" no `MemoryPreview`,
  `RankingModal` (destaque do prêmio, linha do próprio convidado), botão de ranking na galeria.
- Custo na tela de envio: `ChallengeCard` e `GuestChallenges` são leves e estáticos (texto e dois botões);
  `RankingModal` e o `Modal` do antd só baixam no toque. Requisições: uma (`current`) no carregamento, para
  quem está identificado e com a flag ligada; uma por envio de foto; uma por "Pular" (que já traz o próximo);
  uma por abertura do ranking. Sem polling.
- Rede ruim: o "Pular" fica desabilitado enquanto a requisição está pendente; erro aparece no `errorAlert`
  e o desafio atual continua na tela.

---

## 6. Autorização, segurança e LGPD

### 6.1 Autorização

- Rotas do organizador: `JwtAuthGuard` + `Event.isOwnedBy(userId) || isAdmin` no service; evento alheio → 404.
  O desafio é sempre buscado por `id` **e** `eventId` (`findByIdAndEvent`), então o `:id` de outro evento dá
  404 mesmo com o `:eventId` certo.
- Rotas do convidado: `JwtEventAuthGuard`; o evento e o `guestId` vêm do token, nunca da URL ou do corpo.
- `skip` com `EventEndAtGuard`; `current` e `ranking` sem ele, de propósito (ranking final).
- `createMemory`: o `challengeId` do corpo só vira vínculo se o desafio for do evento do token (§4.9).
- Desclassificação continua na rota da `guest-identity`, com posse checada.

### 6.2 Dados pessoais

- Ranking do convidado: primeiro nome e inicial, pontos e posição. Sem telefone, sem `guestId`, sem nome
  completo (spec, "Ranking público"; LGPD art. 6º, III, na nota de pesquisa).
- Ranking do organizador: nome completo e pontos de todos; telefone só nas posições 1 a 3 e só enquanto não
  anonimizado. O aceite da `guest-identity` já informa isso.
- Desclassificado não aparece no ranking do convidado; para o organizador aparece marcado, sem telefone.

### 6.3 Carga e abuso

- **Ranking na festa.** Cada abertura do modal custa um `groupBy` sobre as fotos do evento com desafio (índice
  `memory_event_id_idx`) e um `findMany` de até 11 convidados. Com 300 convidados abrindo o ranking algumas
  vezes durante a festa, são centenas de consultas curtas espalhadas em horas. Sem cache no MVP. Gatilho para
  rever: p95 de `GET /v1/challenge/ranking` acima de 300 ms no New Relic, ou mais de 5 req/s por evento. A
  saída prevista é cache em memória por evento com TTL de 10 a 15 s (o `NestCacheService` existe em
  `shared/services/cache`), aceitando que o convidado veja o próprio ponto com esse atraso.
- **Pular sem limite.** Só reescreve a posição de uma linha do próprio convidado. Sem efeito em terceiros.
- **Inflar a fila.** A fila tem no máximo um item por desafio ativo do evento (índice único), e desafio só o
  organizador cria (teto de 50).
- **Trapaça.** Foto que não cumpre o desafio conta até o organizador ocultar (spec, riscos). A tela `desafios`
  dá ranking e desclassificação no mesmo lugar.
- **Fotos sem limite** continuam como antes (`magic-link-rate-limit`, fora do corte).

---

## 7. Testes

| Arquivo | Nível | Cobre |
|---|---|---|
| `domain/challenge/challenge.spec.ts` | unit | `trim` e espaços colapsados; 2, 3, 120 e 121 caracteres; `rename` com a mesma regra |
| `domain/challenge/services/rankChallengeGuests.spec.ts` | unit | soma por convidado; empate decidido pelo `reachedAt` mais antigo; empate total ordenado por `guestId`; lista vazia; posições 1..n |
| `domain/challenge/services/shuffle.spec.ts` | unit | com `random` fixo, a ordem esperada; não perde nem duplica item |
| `domain/eventGuest/guestName.spec.ts` (existente) | unit | `publicName`: duas palavras, uma palavra, três palavras, minúsculas, acento na inicial ("Ana Évora" → "Ana É.") |
| `domain/event/event.spec.ts` (existente) | unit | `challengeWindow` antes, no `startAt`, no meio, no `endAt` e depois |
| `seedDefaultChallenges.service.spec.ts` | unit, fakes | cria os 10 quando o evento nunca teve desafio; não cria quando já teve (inclusive removidos); `createdAt` crescente |
| `createEvent.service.spec.ts` (existente) | unit | `challengesEnabled` ausente → `true` e semeia; `false` → não semeia |
| `updateEvent.service.spec.ts` (existente) | unit | desligado → ligado semeia; ligado → ligado não semeia; ausente mantém o valor atual; prêmio preservado |
| `listChallenges`, `createChallenge`, `updateChallenge`, `deleteChallenge`, `updateChallengePrize` `.service.spec.ts` | unit, fakes | dono; admin em evento alheio; outro organizador → `EventNotFound`; desafio de outro evento → `ChallengeNotFound`; limite de 50; prêmio vazio vira `null` |
| `findCurrentChallenge.service.spec.ts` | unit, fakes | flag desligada; anônimo; antes e depois da janela; primeira entrada sorteia e grava a fila inteira; desafio novo vai depois do maior `position`; pula os cumpridos; desafio removido some; todos cumpridos → `challenge: null`; desclassificado recebe desafio |
| `skipChallenge.service.spec.ts` | unit, fakes | `NotActive` (flag e janela); `GuestNotIdentified`; `ChallengeNotFound` (outro evento); move para o fim e devolve o próximo |
| `createMemory.service.spec.ts` (existente) | unit | vincula com tudo válido; não vincula sem `guestId`, com flag desligada, fora da janela, com desafio de outro evento ou removido; em nenhum caso lança |
| `getGuestChallengeRanking.service.spec.ts` | unit, fakes | top 10 com `publicName`; `me` dentro e fora do top; `me` com 0 ponto; `me` nulo para anônimo e desclassificado; flag desligada devolve vazio |
| `getOrganizerChallengeRanking.service.spec.ts` | unit, fakes | ordem (classificados, sem ponto, desclassificados); telefone só nas posições 1 a 3; telefone anonimizado sai `null`; outro organizador → 404 |
| `getGuestChallengeRanking.controller.e2e-spec.ts` | e2e | o que o unitário não prova: o `groupBy` com filtro em relação (`challenge.deletedAt`, `guest.disqualifiedAt`) no Postgres real; foto oculta pelo `PUT /v1/memory/:id` (`hidden: true`) derruba o ponto e o `challenge_id` continua gravado; voltar a exibir devolve o ponto; foto apagada não conta; desafio removido não conta; duas fotos do mesmo desafio valem 1; desclassificado some; resposta sem `phone` e sem `guestId`; envelope `{ data }`; 401 sem token |
| `findCurrentChallenge.controller.e2e-spec.ts` | e2e | `createMany` com `skipDuplicates` contra o índice único (duas chamadas em paralelo geram uma linha por desafio); `skip` grava `position` maior que todas; `POST /v1/challenge/:id/skip` dá 403 depois do `endAt` |
| `createMemory.controller.e2e-spec.ts` (existente) | e2e | com S3 mockado (`jest.spyOn(S3StorageService.prototype, 'upload')`): foto com `challengeId` e token identificado grava `memory.challenge_id`; com desafio de outro evento grava `NULL` e responde 201; `challengeId` que não é UUID → 400 |
| `createEvent.controller.e2e-spec.ts` (existente) | e2e | evento novo sai com `challengesEnabled: true` e 10 linhas em `challenge`; o `createManyAndReturn` roda dentro da transação do controller |

Sem e2e para o CRUD do organizador: guard de sempre (`JwtAuthGuard`) e regra no unitário. A Web não tem
testes automatizados.

---

## 8. O que o `/test` vai percorrer

Ambiente: API, Web e Postgres locais. Dados de QA:

- organizador `qa-guest-challenges@example.com`;
- evento `qa-guest-challenges` criado pelo `EventForm` (para provar o default ligado) e marcado como teste
  (`isForTesting`, admin) para não depender da Stripe; `startAt` hoje;
- um segundo evento com `startAt` depois de amanhã (antes da janela) e um terceiro com `endAt` ontem e
  `availableUntil` futuro (ranking final);
- um evento antigo simulado com `challenges_enabled = false` direto no banco;
- convidados identificados pelo fluxo da `guest-identity` com telefones inventados (`11 90000-0001`...), em
  janelas anônimas diferentes.

Fluxos (mobile 375 px primeiro, depois desktop; claro e escuro):

1. **Flag no cadastro.** `cadastrar`: o switch vem ligado; criar. `criar-evento`: o switch aparece no passo de
   personalização, a prévia mostra o cartão de desafio e a revisão diz "Ligados". Esperado: 10 desafios na
   página `desafios`. Evento antigo: switch desligado ao editar.
2. **Ligar evento antigo.** Editar o evento antigo, ligar e salvar. Esperado: 10 desafios. Apagar todos,
   desligar, ligar: continua sem desafio.
3. **CRUD e prêmio.** Menu do evento → "Desafios": criar, editar, remover (com confirmação); título com 2
   caracteres (erro do Yup), 51º desafio (400 com a mensagem); salvar prêmio; apagar o prêmio.
4. **Convidado identificado.** Entrar, identificar-se, ver "Desafio 1 de 10". Em outra janela, outro convidado
   vê outra ordem (comparar os três primeiros desafios de cada um).
5. **Pular.** Pular duas vezes e conferir que o primeiro pulado volta depois dos demais.
6. **Foto do desafio.** "Tirar a foto do desafio" → prévia mostra "Foto do desafio: …" → enviar. O envio real
   é 🔒 sem bucket S3 de dev (§11). Sem bucket, conferir só até a prévia; o vínculo e o ponto ficam provados
   pelo e2e. Se houver bucket de dev: alerta "Desafio cumprido! +1 ponto", próximo desafio na tela, ranking
   com 1 ponto.
7. **Foto comum.** Pelos botões principais, a prévia não mostra a linha de desafio.
8. **Ranking do convidado.** Abrir pelo cartão: prêmio, top 10 com "Nome I.", própria posição. Anônimo (outra
   janela, sem identificar) não vê cartão de desafio, vê o "Participar".
9. **Ocultar derruba ponto.** No painel, ocultar a foto de desafio de um convidado (com pontos produzidos por
   e2e ou bucket de dev); o ranking do organizador e o do convidado perdem 1 ponto; o desafio volta para o
   cartão do convidado.
10. **Ranking do organizador.** Telefone só nos três primeiros; "Desclassificar" tira o convidado do ranking do
    convidado e marca na tabela; "Readmitir" devolve.
11. **Antes do início.** Evento de depois de amanhã: cartão "Os desafios começam em…"; `POST
    /v1/challenge/:id/skip` direto → 400 `Os desafios não estão disponíveis agora.`
12. **Depois do fim.** Evento de ontem: a tela vai para `/fotos`; "Ver ranking" abre "Ranking final".
13. **Flag desligada no meio.** Desligar a flag com convidado participando: cartão e "Participar" somem; o
    ranking do convidado some da galeria; o organizador ainda vê os pontos.

Como produzir pontos sem S3: inserir `memory` com `guest_id`, `challenge_id` e `file_id` nulo direto no Postgres
local (o `file_id` é opcional, `memory.prisma:4`), ou rodar o e2e e reaproveitar o banco. Registrar no
relatório o que foi inserido à mão.

Não observável sem infra externa: envio real de foto (S3) → 🔒.

## 9. Critérios de aceite

O `/test` gera o `criterios-aceite.md` no formato §9.1 a partir das seções 3, 4, 7 e 8. Casos que não podem
faltar: default ligado em evento novo e desligado em antigo; semear só na primeira vez; título com 2 e 121
caracteres e só espaços; 51º desafio; prêmio vazio × `null` × 280 × 281 caracteres; desafio de outro evento
pelo organizador dono do `:eventId` (404); outro organizador (404) e admin (200); convidado anônimo, antes,
durante e depois da janela; flag desligada; duas abas pedindo o desafio ao mesmo tempo; duplo clique em
"Pular"; `challengeId` de outro evento no envio de foto (salva sem vínculo); duas fotos do mesmo desafio;
ocultar, exibir de novo, apagar; desafio removido; desclassificado e readmitido; empate decidido por quem
chegou antes; telefone só no pódio e nulo após anonimizar; ranking do convidado sem telefone nem id.

---

## 10. Blueprint e ordem de implementação/commit

### 10.1 `apps/api`

1. **Schema + migration** — `prisma/schema/event.prisma` (colunas no `EventModel`, `ChallengeModel`,
   `GuestChallengeQueueModel`, relações em `EventModel` e `EventGuestModel`), `prisma/schema/memory.prisma`
   (`challengeId`, relação), `prisma/migrations/<ts>_challenges/migration.sql` (§2.6, sem o drift).
2. **Domínio** — `domain/challenge/{challenge.ts, challenge.consts.ts, guestChallengeQueueItem.ts,
   services/rankChallengeGuests.ts, services/shuffle.ts}` + specs; `domain/event/event.ts`
   (`challengesEnabled`, `challengePrize`, `challengeWindow`) + spec; `domain/eventGuest/guestName.ts`
   (`publicName`) + spec; `domain/memory/memory.ts` (`challengeId`).
3. **Repositórios + mappers + DTOs** — interfaces, implementações, fakes e entidades fake de `challenge` e
   `guestChallengeQueue`; `memory.repository` (`findCompletedChallengeIds`, `listChallengeCompletions`);
   `eventGuest.repository` (`listByEvent`); `event.repository.module.ts`; mappers `challenge`,
   `guestChallengeQueueItem`, `event`, `memory`; `dto/challenge.dto.ts`, `dto/challengeRanking.dto.ts`,
   `dto/event.dto.ts`; `fakeEvent.ts`, `fakeMemory.ts`.
4. **`seedDefaultChallenges`** + `createEvent` e `updateEvent` (DTO, service, module, specs, e2e do
   `createEvent`).
5. **CRUD do organizador** — `listChallenges`, `createChallenge`, `updateChallenge`, `deleteChallenge`,
   `updateChallengePrize`; `useCases/challenge/challenge.module.ts`; import em `eventApplication.module.ts`.
6. **Convidado** — `findCurrentChallenge`, `skipChallenge` (+ e2e).
7. **`createMemory`** — DTO, service, module, spec, e2e.
8. **Rankings** — `getGuestChallengeRanking` (+ e2e), `getOrganizerChallengeRanking`.

Commits sugeridos (o `/review` decide): migration + schema; domínio; repositórios + mappers + DTOs; semente +
evento; CRUD do organizador; fila do convidado; `createMemory`; rankings.

### 10.2 `apps/web`

1. **Tipos** — `shared/types/dtos/event/event.ts`, `shared/types/dtos/event/challenge.ts` + `index.ts`,
   `lib/services/event/types.ts`, `lib/services/memory/types.ts`.
2. **Services** — `lib/services/challenge/*`, `lib/services/index.ts`, `lib/clients/client.ts`,
   `lib/clients/event.ts`, `lib/services/eventGuest/service.ts` (`disqualify`), `lib/services/event/schema.ts`.
3. **Hooks** — `useChallengeCrud`, `useOrganizerChallengeRanking`, `useCurrentChallenge`,
   `useGuestChallengeRanking` + `shared/hooks/index.ts`.
4. **Store** — `shared/store/useMemory.ts` (`challenge`, `setChallenge`).
5. **Painel** — `EventForm`, `cadastrar/page.tsx`, `criar-evento/page.tsx`, `GuestPreview.tsx`, `EventCard`,
   `[id]/desafios/**`.
6. **Convidado** — `CameraButton` (`label`), `GuestChallenges`, `ChallengeCard`, `RankingButton`,
   `RankingModal`, `MemoryPreview`, `(pages)/page.tsx`, `(pages)/fotos/page.tsx`.

Pseudo-diff da tela de envio:

```tsx
-import { GuestIdentity } from '../(components)/GuestIdentity';
+import { GuestChallenges } from '../(components)/GuestChallenges';
+import { CURRENT_CHALLENGE, GUEST_CHALLENGE_RANKING } from '@/shared/hooks';
 ...
+    const queryClient = useQueryClient();
+    const challenge = useMemoryStore(state => state.challenge);
     const createMemoryMutation = useMutation({
         mutationFn: (data: CreateMemoryRequest) => client.memoryService.create(data),
-        onSuccess: () => {
-            successAlert('Memória salva com sucesso');
+        onSuccess: (_, variables) => {
+            successAlert(variables.challengeId ? 'Desafio cumprido! +1 ponto' : 'Memória salva com sucesso');
+            queryClient.invalidateQueries({ queryKey: [CURRENT_CHALLENGE] });
+            queryClient.invalidateQueries({ queryKey: [GUEST_CHALLENGE_RANKING] });
             completeUpload();
         },
 ...
             createMemoryMutation.mutate({
                 message: data.message,
                 image: data.image,
+                challengeId: challenge?.id,
             });
 ...
-                    <GuestIdentity hidden={isUploading} />
+                    <GuestChallenges hidden={isUploading} />
```

A mensagem "+1 ponto" pode mentir se for a segunda foto do mesmo desafio ou se o vínculo for descartado (D8).
Pelo fluxo da tela isso não acontece: o botão do cartão sempre usa o desafio atual, que ainda não foi
cumprido.

### 10.3 Docs

- `docs/PRE-PRODUCTION.md`, item 9: acrescentar que a migration `<ts>_challenges` traz a segunda FK em
  `memory` (`memory_challenge_id_fkey`), com o mesmo plano B.
- `docs/features/guest-challenges-ranking/` entra como último commit, junto com o da `guest-identity`.

### 10.4 Variáveis de ambiente

Nenhuma. Tetos (50 desafios, 280 caracteres, 10 no ranking, telefone no top 3) são constantes de domínio.

---

## 11. Pré-requisitos de infra e pendências

| Item | Tipo | Bloqueia |
|---|---|---|
| Bucket S3 de dev | infra, manual (`BACKLOG.md`) | só o envio real da foto do desafio no `/test` (🔒); vínculo e ponto provados pelo e2e com S3 mockado e por inserção direta no Postgres local |
| Tamanho de `memory` no Supabase antes do deploy | conferência (`PRE-PRODUCTION.md` item 9) | decide entre FK direta e `NOT VALID` nas duas migrations |
| Política de privacidade | produto/jurídico (`PRE-PRODUCTION.md` item 8, da `guest-identity`) | não bloqueia o merge |

Nenhuma variável nova no `API_ENV_FILE` nem na Vercel.

---

## Decisões

| # | Decisão | Alternativa descartada | Por quê |
|---|---|---|---|
| D1 | Flag e prêmio em colunas de `event` | colunas em `event_config` | o `EventConfig` não tem tela nem service na Web; a flag é editada no formulário do evento, que já fala com `event` |
| D2 | Pontos calculados na hora a partir de `memory` | tabela de pontuação ou coluna `points` no convidado | ocultar, exibir de novo, apagar (um e em lote), remover desafio e desclassificar mudam o ponto; guardar exigiria tocar seis use cases e manter consistência. O cálculo já filtra tudo isso |
| D3 | Fila em tabela própria com `position` | ordem derivada de hash(guestId, challengeId) + data do último pulo | o hash não põe desafio novo no fim da fila de quem já participa (regra da spec) nem mantém a ordem estrita dos pulos |
| D4 | Fila criada sob demanda no `GET current` | criar a fila na identificação ou ao criar desafio | não mexe no `identifyEventGuest` já pronto; desafio criado depois entra sozinho no próximo `current`; nenhum `INSERT` para quem nunca abre os desafios |
| D5 | Semear só se o evento nunca teve desafio, contando os removidos | semear sempre que a flag liga e não há desafio ativo | é o "primeira vez" da spec; religar não traz de volta o que o organizador apagou |
| D6 | `true` como default na API (`createEvent`) e `false` no banco | default `true` no banco | o banco precisa nascer `false` para os eventos existentes; a API e a Web decidem o "evento novo" |
| D7 | Ranking com `groupBy` do Prisma + ordenação em função pura | `$queryRaw` com `ROW_NUMBER()` | o repo não usa SQL cru fora do health-check (`app.service.ts:12`); o volume (convidados × desafios por evento) cabe em memória; a função pura é testável sem banco |
| D8 | `challengeId` inválido no envio de foto: salva a foto sem vínculo, sem erro | responder 400 | a foto é a ação principal do convidado e já subiu pela rede ruim; os casos são corrida (desafio removido, flag desligada) ou abuso, e nenhum dá ponto |
| D9 | Foto do desafio só pelo botão de câmera do cartão; os botões principais mandam foto comum | interruptor "vale para o desafio" na prévia, marcado ou desmarcado | marcado faria toda foto avançar e pontuar; desmarcado o convidado esquece. O botão dedicado separa as duas intenções e reaproveita o `onImageCapture` que já existe |
| D10 | Rotas separadas para ranking do convidado e do organizador; `Requester` sem conversão | rota única de duas frentes com `JwtUserOrEventAuthGuard` | os payloads diferem (telefone, nome completo, desclassificados), como a D8 da `guest-identity` previu |
| D11 | Desclassificado continua recebendo desafio e enviando foto; só sai do ranking | bloquear desafios para ele | a spec só tira do ranking; a `guest-identity` decidiu não avisar o desclassificado |
| D12 | Depois do `endAt` não há ponto novo, mas ocultar, apagar e desclassificar continuam mudando o ranking final | congelar o ranking num instantâneo no `endAt` | os noivos moderam depois da festa (spec, riscos); um instantâneo exigiria job e tabela |
| D13 | Sem índice novo em `memory` | `@@index([eventId, challengeId])` ou `([guestId])` | as consultas filtram dentro de um evento, que já tem índice; criar índice em `memory` trava escrita no deploy |
| D14 | Ranking sem cache e sem polling | cache em memória com TTL; polling de 30 s | a spec pede atualização ao abrir e após envio; o gatilho para cache está na §6.3 |
| D15 | Ranking do organizador sem paginação | paginar com `BaseRepository` | algumas centenas de linhas por evento; a tabela da Web mostra tudo de uma vez |
| D16 | Cartão "Participar" da `guest-identity` só aparece com a flag ligada | deixar o cartão sempre | o texto do cartão promete desafios e ranking (`GuestIdentity/index.tsx:39`) |
| D17 | Prêmio por rota própria (`PUT /event/:eventId/challenge-prize`) | campo no `updateEvent` | o formulário de edição reenvia o evento inteiro (`editar/page.tsx:30-41`) e sobrescreveria o prêmio editado na tela de desafios |
| D18 | Teto de 50 desafios por evento | sem teto | evita lista e fila sem fim; a spec não define número; 50 é cinco vezes o padrão |
| D19 | `skip` devolve o próximo desafio | devolver `{ id }` e o cliente buscar de novo | uma requisição a menos no celular em rede ruim |

## Riscos

- **`groupBy` com filtro em relação** (`challenge.deletedAt`, `guest.disqualifiedAt`): o `WhereInput` do Prisma
  aceita, mas só o e2e do ranking prova no Postgres. Se falhar, a saída é `findMany` com `select` de
  `guestId`, `challengeId`, `createdAt` e agrupar na função pura.
- **Carga do ranking na festa** (§6.3). Medir no primeiro evento real.
- **FK nova em `memory` no deploy**, a segunda da branch (§2.6).
- **Trapaça até alguém moderar** (spec). Os noivos raramente moderam durante a festa.
- **"+1 ponto" no alerta** é dito pela Web, não confirmado pela API (§10.2). Se a API descartar o vínculo
  numa corrida, o alerta mente uma vez; o cartão corrige no refetch.
- **Fuso do `startAt`/`endAt`**: a janela usa o início e o fim do dia calculados no servidor
  (`createEvent.service.ts:51-52`). Se o servidor não estiver em `America/Sao_Paulo`, a janela desloca algumas
  horas. Já era assim para o `EventEndAtGuard`; não muda aqui.
- **Desafios "da noiva" e "do noivo"** não servem para todo evento (spec). O organizador edita.
- **Dependência da `guest-identity`** em revisão no mesmo working tree. Mudança no contrato dela (nome do
  `guestId` no token, `@GetEventSession`) muda este plano.

## Perguntas em aberto

1. **Ocultar depois do fim mexe no ranking final?** O plano deixa mexer (D12): o organizador modera depois da
   festa e o ranking final reflete isso. Recomendação: manter.
2. **Foto do desafio pela galeria.** O cartão só oferece a câmera (D9). Quem já tirou a foto e quer mandar da
   galeria precisa tirar de novo. Recomendação: manter só a câmera no MVP; se o dado de uso mostrar pedido,
   adicionar "Escolher da galeria" no cartão com a mesma prop.
3. **Apagar o telefone a pedido do convidado** (pergunta 2 da `guest-identity`, que recomendava pôr nesta
   spec). Não está no corte desta. Recomendação: deixar fora e registrar no `BACKLOG.md` como evolução da
   tela `desafios`.
4. **Teto de 50 desafios.** Número escolhido pelo plano, sem pedido da spec. Recomendação: manter.
5. **Métrica de sucesso** (pergunta da spec). Continua com o produto. Recomendação da spec: medir fotos por
   convidado nos primeiros eventos antes de investir no telão.
