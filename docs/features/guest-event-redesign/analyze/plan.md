# Plano — Novo layout da experiência do convidado (início, galeria e ranking)

- **Spec:** `specs/guest-event-redesign.md` (aprovada). Problema, evidência e corte de MVP são decisão de
  produto já tomada; este plano trata do como.
- **Branch:** `api/feat/guest-event-redesign`, criada a partir de `api/feat/guest-challenges-ranking`. Esta
  feature depende do código de desafios e ranking ainda não mesclado na `main`.
- **Referência visual:** `docs/features/guest-event-redesign/mockups/` (`e.html`, `e-anon.html`, `gal.html`,
  `rank.html` e as versões `-dark`, CSS em `d.css` e `g.css`). Os HTML definem conteúdo e posição; cor e
  espaçamento saem dos tokens do tema (seção 5.4).
- **Modo:** `/analyze` autônomo. Cada decisão está na seção 11 com a alternativa descartada.

---

## 1. Contexto

**Resumo.** Redesenhar as duas telas do convidado (início e galeria) e o ranking, e acrescentar à API o que o
desenho novo pede: filtros "Desafios" e "Minhas" na galeria, marca de foto de desafio, "faltam N para o
pódio" e a contagem de convidados identificados no painel.

**Objetivos**

- Início: barra do topo com logo centralizada e ícone pequeno de tema; capa em largura total com nome e data;
  descrição; cartão de posição no ranking (identificado) ou cartão "Participar" (anônimo); cartão compacto do
  desafio.
- Barra inferior fixa ("dock") nas duas telas, no lugar dos botões grandes e da `mobileNavbar`.
- Galeria: cabeçalho compacto, filtros "Todas / Desafios / Minhas", grade de 3 colunas de ponta a ponta,
  selo de troféu.
- Ranking em folha que sobe de baixo: prêmio, pódio com iniciais, lista do 4º ao 10º, linha fixa do convidado.
- Painel: "Convidados identificados" no cabeçalho da página de fotos do evento.

**Fora de escopo** (da spec): foto do convidado no pódio, ranking em tempo real, outras mudanças no painel.
Também fica de fora: mudar o layout do painel além do número novo, mexer no `PhotoGrid`/`PhotoItem` do
painel, trocar o polling de 1 minuto que a galeria já faz.

**Corte de MVP.** É o da spec, inteiro. A ordem de entrega permite parar no meio sem quebrar nada: a API é
aditiva (campos e parâmetros novos, nada removido), e cada tela da Web pode ir em commit próprio.

**Apps e frentes.** `apps/api` (memory, challenge, eventGuest) e `apps/web` nas frentes `(event)` e
`(painel)` (só o `EventHeader` de `detalhes`).

**Público.** Convidado (anônimo e identificado), organizador dono do evento e admin. Nenhum webhook.

**Receita e conversão.** Não toca plano, checkout nem pagamento. O efeito é na percepção do produto pelo
organizador, que testou a tela atual e não gostou.

**Dependências externas e custo.** Nenhuma variável de ambiente nova. A capa em largura total aumenta o
egress do S3 em relação ao círculo de 160 px; o `next/image` com `sizes` limita isso servindo a largura do
celular. O ranking passa a ser buscado ao abrir o início (identificado com desafios ligados): uma consulta
`groupBy` a mais por carregamento, sem polling (seção 5.5).

### 1.1 Fontes

| Fonte | Lida? | Observação |
|-------|-------|------------|
| `specs/guest-event-redesign.md` | sim | regras de negócio e corte |
| Protótipos `mockups/*.html` + `d.css`/`g.css` | sim | ver divergências abaixo |
| Decisões do usuário repassadas pelo orquestrador | sim | seção "Contexto já decidido" do pedido |

**Divergências entre protótipo e regra, resolvidas pela regra:**

- `gal.html` mostra "48 fotos · 23 convidados" e `rank.html` mostra "23 participantes". O convidado nunca vê
  contagem de convidados: os dois textos saem. O subtítulo da folha vira "Atualizado às HH:mm".
- `rank.html` mostra "2 pontos · faltam 3 para o pódio" com o 3º colocado em 5 pontos. Pela regra da spec
  (pontos do 3º − pontos do convidado + 1) o número certo seria 4. O texto do protótipo é ilustrativo; vale a
  regra.
- `e.html` usa segmentos de progresso para "Desafio 3 de 10". Um evento pode ter até 50 desafios
  (`MAX_CHALLENGES_PER_EVENT`, `apps/api/src/module/event/domain/challenge/challenge.consts.ts:1`); com mais
  de 12, os segmentos viram uma barra contínua (D9).

Referências não lidas: nenhuma.

---

## 2. Dados (Prisma)

**Sem migration.** Tudo o que a feature precisa já está gravado:

| Necessidade | Origem do dado |
|-------------|----------------|
| Filtro "Minhas" | `memory.guest_id` (`apps/api/prisma/schema/memory.prisma:5`), preenchido no envio com o `guestId` do token (`createMemory.controller.ts:48`) |
| Filtro "Desafios" e selo | `memory.challenge_id` (`memory.prisma:6`) |
| "Faltam N para o pódio" | calculado a partir de `listChallengeCompletions` (`memory.repository.ts:104`) |
| Nome do convidado na linha fixa | `event_guest.name` via `EventGuest.name.publicName`, já carregado em `findSelf` (`getGuestChallengeRanking.service.ts:63`) |
| Convidados identificados | `count` em `event_guest` com `deleted_at IS NULL` (soft delete aplicado pelo proxy do `manager()`, `base.repository.ts:17-33`) |
| Capa, nome, data, descrição | `EventDTO.file.url`, `name`, `startAt`, `description` (`apps/web/src/shared/types/dtos/event/event.ts:54-71`) |

**Índice.** As consultas novas filtram `memory` por `event_id` e mais `guest_id` ou `challenge_id IS NOT NULL`.
O índice `@@index([eventId])` (`memory.prisma:23`) reduz a busca às fotos do evento (centenas a poucos
milhares por evento). Não proponho índice novo: criaria migration em tabela grande para um ganho que não
aparece nesse volume. Se a galeria de um evento grande ficar lenta no filtro, o índice candidato é
`(event_id, guest_id)`.

**Convidado que enviou foto antes de se identificar.** Essas fotos têm `guest_id` nulo e não aparecem em
"Minhas". Não há como ligar depois sem dado novo; fica registrado (pergunta 3).

---

## 3. Contrato API ↔ Web

Tudo é aditivo. Nenhum consumidor existente quebra, salvo as asserções `toEqual` do e2e do ranking, que
passam a incluir os campos novos de `me`.

### 3.1 `GET /v1/memory` — dois parâmetros novos e um campo novo

| Parâmetro | Tipo | Quem usa | Efeito |
|-----------|------|----------|--------|
| `fromChallenge` | boolean opcional | convidado e organizador | só fotos com `challengeId` preenchido |
| `mine` | boolean opcional | convidado | só fotos com `guestId` = `guestId` **do token**. Para o organizador o parâmetro é ignorado |

`MemoryDTO` ganha `challengeId: string | null`. O `guestId` **não** entra no DTO: outro convidado não pode
saber quem enviou qual foto.

```http
GET /v1/memory?eventId=6f0c…&page=1&limit=12&order=desc&orderBy=createdAt&mine=true
event-token: <token do convidado identificado>
```

```json
{
  "data": [
    {
      "id": "0b7e…",
      "eventId": "6f0c…",
      "fileId": "a91d…",
      "challengeId": "c3f2…",
      "message": "Brinde!",
      "hidden": false,
      "createdAt": "2026-12-12T22:41:03.000Z",
      "updatedAt": "2026-12-12T22:41:03.000Z",
      "deletedAt": null,
      "file": { "id": "a91d…", "url": "https://…" }
    }
  ],
  "meta": { "total": 5, "page": 1, "limit": 12, "pages": 1, "hasNextPage": false }
}
```

Erro novo:

| Situação | Classe | Base | Status | `message` |
|----------|--------|------|--------|-----------|
| convidado sem `guestId` no token pede `mine=true` | `ListMemoriesErrors.GuestNotIdentified` | `GenericErrors.InvalidParam` | 400 | `Identifique-se para ver as suas fotos` |

A Web não reage a esse erro por identificador: o filtro "Minhas" só aparece para quem tem `guestId`.

### 3.2 `GET /v1/challenge/ranking` — `me` ganha dois campos

```json
{
  "data": {
    "enabled": true,
    "state": "active",
    "prize": "Os três primeiros ganham uma garrafa de espumante!",
    "top": [
      { "position": 1, "name": "Rafael A.", "points": 9 },
      { "position": 2, "name": "Marina C.", "points": 7 },
      { "position": 3, "name": "Júlia S.", "points": 5 }
    ],
    "me": { "position": 12, "points": 2, "name": "Lucas M.", "pointsToPodium": 4 }
  }
}
```

- `me.name`: `publicName` do próprio convidado (mesmo formato do `top`, "Lucas M.").
- `me.pointsToPodium`: `number | null`. Regra na seção 4.3.
- `me` continua `null` para anônimo e para desclassificado (`getGuestChallengeRanking.service.ts:61-65`).

### 3.3 `GET /v1/event/:eventId/guest-count` — rota nova, só organizador e admin

```http
GET /v1/event/6f0c…/guest-count
Authorization: Bearer <token do organizador>
```

```json
{ "data": { "identified": 23 } }
```

| Situação | Classe | Base | Status | `message` |
|----------|--------|------|--------|-----------|
| evento não existe ou é de outro organizador (não admin) | `CountEventGuestsErrors.EventNotFound` | `GenericErrors.NotFound` | 404 | `Evento não encontrado` |
| sem `Authorization` (inclusive só com `event-token`) | `JwtAuthGuard` | — | 401 | mensagem do guard |

### 3.4 Espelho na Web

| API | Web |
|-----|-----|
| `MemoryDTO.challengeId` | `apps/web/src/shared/types/dtos/memory/memory.ts` → `challengeId?: string \| null` |
| `fromChallenge`, `mine` | `apps/web/src/lib/services/memory/types.ts` → `ListPaginatedMemoryRequest` |
| `GuestRankingSelfDTO.name`, `pointsToPodium` | `apps/web/src/shared/types/dtos/event/challenge.ts` → `GuestChallengeRankingDTO.me` |
| `EventGuestCountDTO` | `apps/web/src/shared/types/dtos/` (junto de `EventGuestDTO`) + `lib/services/eventGuest/types.ts` (`FindEventGuestCountResponse`) |

**Ordem de deploy.** A API publica no merge e a Web pela Vercel. Como tudo é aditivo, a Web antiga continua
funcionando com a API nova, e a Web nova com a API antiga só perderia filtros, selo e contagem (os
parâmetros extras seriam removidos pelo `whitelist`). Não há janela de incompatibilidade.

---

## 4. API (`apps/api`)

### 4.1 Rotas e guards

| Rota | Guard | Contexto | Posse |
|------|-------|----------|-------|
| `GET /v1/memory` (existente) | `JwtUserOrEventAuthGuard` | `@GetRequester()` + `@GetEventSession()` | já existente: convidado só o próprio evento, organizador só o dele, admin qualquer (`listMemories.service.ts:22-40`) |
| `GET /v1/challenge/ranking` (existente) | `JwtEventAuthGuard` | `@GetEvent()` + `@GetEventSession()` | o evento vem do token |
| `GET /v1/event/:eventId/guest-count` (nova) | `JwtAuthGuard` | `@GetUser()` | `event.isOwnedBy(userId)` ou admin, no service |

Nenhuma das três rotas grava, então não há `EventEndAtGuard` nem `transactionManager.run`. Depois do fim do
evento o convidado continua vendo galeria e ranking, como hoje.

### 4.2 Listagem de fotos com filtros

- `ListMemoriesDTO` (`useCases/memory/listMemories/dto/listMemories.dto.ts`) ganha `fromChallenge?` e `mine?`
  com `@IsOptional() @ValidatedBoolean(...)`, no mesmo padrão de `hidden`, e `guestId?` com
  `@ApiHideProperty()` e **sem** decorator de validação. Sem decorator, o `whitelist: true` do
  `@ValidatedQuery()` descarta um `guestId` vindo da query.
- O controller passa `guestId: session?.guestId` **depois** do spread da query, para que nada da query o
  sobrescreva. No caminho do organizador `session` é `undefined` (o `eventSession` só é gravado pela
  estratégia do convidado, `shared/strategies/jwtEvent.strategy.ts:24-25`).
- O service decide:
  - convidado com `mine` e sem `guestId` → `throw GuestNotIdentified`;
  - convidado com `mine` → repassa `guestId` ao repositório;
  - organizador/admin → descarta `mine` e `guestId`;
  - `fromChallenge` vale para os dois públicos.
- `ListMemoriesWithFilesByQuery` (`memory.repository.interface.ts:14`) ganha `guestId?: string` e
  `fromChallenge?: boolean`. A implementação monta o `where` só com o que veio:
  `...(guestId && { guestId })`, `...(fromChallenge && { challengeId: { not: null } })`. O `count` usa o mesmo
  `where`, então `meta.total` é o total do filtro.
- ⚠️ Nunca montar `{ guestId: undefined }` ou `{ guestId: null }`: `null` traria as fotos anônimas como se
  fossem do convidado. O spread condicional evita isso, e o e2e prova.
- `MemoryMapper.toDTO` (`mappers/memory.mapper.ts:83`) passa `challengeId: memory.challengeId?.toValue() ?? null`;
  `MemoryDTO` (`dto/memory.dto.ts`) ganha a propriedade com `@ApiUUIDProperty()`/nullable.

### 4.3 "Faltam N para o pódio"

Função pura em `module/event/domain/challenge/services/pointsToPodium.ts`:

```ts
export function pointsToPodium(ranked: RankedGuest[], guestId: string): number | null {
  if (ranked.length < GUEST_RANKING_PODIUM_SIZE) return null;

  const entry = ranked.find((guest) => guest.guestId === guestId);
  if (entry && entry.position <= GUEST_RANKING_PODIUM_SIZE) return null;

  return ranked[GUEST_RANKING_PODIUM_SIZE - 1].points - (entry?.points ?? 0) + 1;
}
```

- `GUEST_RANKING_PODIUM_SIZE = 3` entra em `challenge.consts.ts`. O `ORGANIZER_RANKING_PODIUM_SIZE` fica como
  está (fora da tarefa).
- O "+1" existe porque o desempate é por quem chegou primeiro (`rankChallengeGuests.ts:31-35`): empatar com o
  3º não basta para passar à frente dele.
- Convidado sem pontos (`position: null`) conta como fora do pódio: com pódio completo, recebe
  `pontos do 3º + 1`.
- `ranked` é a lista sem desclassificados (`listChallengeCompletions` sem `includeDisqualified`), a mesma que
  já define as posições.
- `GetGuestChallengeRankingService.findSelf` devolve `{ position, points, name: guest.name.publicName,
  pointsToPodium }`.

### 4.4 Contagem de convidados identificados

Use case novo em `module/event/useCases/eventGuest/countEventGuests/`:

| Arquivo | Conteúdo |
|---------|----------|
| `countEventGuests.controller.ts` | `@Controller('/event')`, `@ApiTags('event-guest')`, `@UseGuards(JwtAuthGuard)`, `@Get('/:eventId/guest-count')`, `@ValidatedParams('eventId')`, `@GetUser()`; devolve `EventGuestCountDTO` |
| `countEventGuests.service.ts` | `execute({ eventId, userId, isAdmin })`: `eventRepo.findById`; se não existe ou (não admin e não dono) → `EventNotFound`; senão `{ identified: await eventGuestRepo.countByEvent(event.id) }` |
| `countEventGuests.error.ts` | `CountEventGuestsErrors.EventNotFound extends GenericErrors.NotFound('Evento não encontrado')` |
| `countEventGuests.module.ts` | `imports: [EventRepositoryFactory]` (já provê `IEventGuestRepositorySymbol`, `event.repository.module.ts:39`) |
| `dto/countEventGuests.dto.ts` | `eventId`, `userId`, `isAdmin` com `@ApiHideProperty()` (modelo: `getOrganizerChallengeRanking/dto`) |
| `countEventGuests.service.spec.ts` | ver seção 7 |
| `countEventGuests.controller.e2e-spec.ts` | ver seção 7 |

- Admin vê qualquer evento, inclusive de outro organizador, como em `deleteChallenge.service.ts:25`.
- `IEventGuestRepository` ganha `countByEvent(eventId: GenericId): Promise<number>`; a implementação usa
  `this.manager().count({ where: { eventId } })`. O proxy põe `deletedAt: null`, então convidado apagado não
  conta e desclassificado conta (desclassificar só grava `disqualifiedAt`). Convidado anonimizado pelo job
  (`eventGuest.repository.ts:84-94`, só apaga o telefone) continua contando: ele se identificou.
- `FakeEventGuestRepository` ganha `countByEvent = jest.fn()`.
- `EventGuestCountDTO { identified: number }` em `module/event/dto/eventGuest.dto.ts`.
- Registro: `eventGuest.module.ts` importa `CountEventGuestsModule`.

### 4.5 Erros novos

| Erro | Base | Status | Mensagem |
|------|------|--------|----------|
| `ListMemoriesErrors.GuestNotIdentified` | `InvalidParam` | 400 | `Identifique-se para ver as suas fotos` |
| `CountEventGuestsErrors.EventNotFound` | `NotFound` | 404 | `Evento não encontrado` |

Nenhum identificador estável novo: a Web não precisa reagir a nenhum dos dois de forma específica.

---

## 5. Web (`apps/web`)

### 5.1 Rotas

Nenhuma rota nova. Mudam `(event)/(private)/evento/layout.tsx`, `evento/[slug]/(pages)/page.tsx`,
`evento/[slug]/(pages)/fotos/page.tsx` e o `EventHeader` de
`(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes`. Tudo continua `'use client'` como hoje:
as telas dependem do `EventContext`.

### 5.2 Arquitetura do envio: a barra inferior vai para o layout

Hoje o envio (mutation + `MemoryPreview`) vive em `(pages)/page.tsx:34-91`, e a `mobileNavbar` é renderizada
no layout (`evento/layout.tsx:336`). A barra nova tem "Tirar foto" e "Da galeria" também na galeria. Por isso:

- `GuestDock` (novo, em `[slug]/(components)/GuestDock`) é renderizado pelo layout no lugar da `MobileNavbar`,
  com a mesma condição `!isFinished`. Contém os três botões e o fluxo de envio.
- O fluxo de envio sai da página para `GuestUpload` (novo, em `[slug]/(components)/GuestUpload`), montado pelo
  `GuestDock`: `MemoryPreview` + a mutation, movida para o hook local `[slug]/(hooks)/useGuestUpload.ts`. O
  `onSuccess` invalida `CURRENT_CHALLENGE`, `GUEST_CHALLENGE_RANKING` (como hoje, `page.tsx:38-39`) e também
  `INFINITE_MEMORY_QUERY_KEY`, para a foto aparecer na galeria.
- O "Fotografar desafio" do `ChallengeCard` continua chamando `setImage` e depois `setChallenge(challenge)`.
  Como o `useMemory` é global (Zustand), o `MemoryPreview` do layout abre a prévia com o desafio. "Tirar foto"
  e "Da galeria" só chamam `setImage`, que zera `challenge` (`useMemory.ts:73-74`): nenhum dos dois leva
  `challengeId`.
- `CameraButton` e `GalleryButton` mantêm toda a lógica de captura (iOS/getUserMedia/compressão) e passam a
  renderizar um `<button type="button">` comum, com `className` e `children` definidos por quem usa, em vez do
  `Button` do antd. Motivo: o antd impõe estilo que briga com o dock. `PhotoSelector` e `mobileNavbar` são
  apagados (sem outros usos: `rg PhotoSelector|MobileNavbar`).
- Botões do dock ficam desabilitados com `isUploading || !!image` (mesma regra de `PhotoSelector.tsx:17`).

### 5.3 Telas e componentes

Árvore (novos em **negrito**):

```
src/app/(event)/(private)/evento/
  layout.tsx                         ← topo novo + <GuestDock/> no lugar de <MobileNavbar/>
  [slug]/
    (hooks)/
      **useGuestUpload.ts**          ← mutation de envio (sai do page.tsx)
    (components)/
      **GuestCover/**                ← capa largura total (início)
      **RankingCard/**               ← "Você está em 12º lugar" (início)
      **GuestDock/**                 ← barra inferior + <GuestUpload/>
      **GuestUpload/**               ← MemoryPreview + useGuestUpload
      **GalleryHeader/**             ← miniatura, nome, total, chip do ranking
      **GalleryFilters/**            ← Todas / Desafios / Minhas
      **GuestPhotoGrid/**            ← grade 3 colunas de ponta a ponta + selo
      **RankingSheet/**              ← folha (substitui RankingModal)
      RankingButton/                 ← vira gatilho genérico (children + className), abre a folha por dynamic import
      ChallengeCard/                 ← compacto, sem RankingButton interno
      GuestIdentity/                 ← cartão escuro "Participar"
      GuestChallenges/               ← decide RankingCard+ChallengeCard × GuestIdentity
      CameraButton/ GalleryButton/   ← <button> comum, lógica intacta
      MemoryPreview/                 ← sem mudança visual
      ✗ PhotoSelector/ ✗ mobileNavbar/ ✗ RankingModal/   (apagados)
    (pages)/page.tsx                 ← capa + descrição + erro + GuestChallenges
    (pages)/fotos/page.tsx           ← GalleryHeader + GalleryFilters + GuestPhotoGrid
src/shared/components/ui/themeToggleButton/index.tsx   ← variante nova type="icon"
src/app/(painel)/…/[id]/detalhes/(components)/EventHeader/  ← "Convidados identificados"
```

**Topo (layout).** Altura ~48 px, logo "Qinstante" (`font-nanum-brush`) centralizada e clicável para `/`
como hoje; à direita, `ThemeToggleButton type="icon"`: só o ícone de lua/sol 20 px, sem fundo, área de toque
de 44 px, `aria-label="Alternar tema"`. As variantes `primary` e `secondary` não mudam (usadas no painel, na
home e no onboarding).

**Início (`page.tsx`).**

1. `GuestCover`: bloco de largura total, altura `h-60` no celular (o protótipo usa 236 px). Com
   `event.file.url`, `ProgressiveImage` com `fill`, `object-cover`, `priority` (é o LCP da tela) e
   `sizes="(max-width: 768px) 100vw, 768px"`. Sem foto, `bg-gradient-to-br from-champagne to-champagne-dark`.
   Gradiente escuro de baixo para cima sobre a foto; por cima, nome (`h1`, branco, 24 px, `font-bold`) e a data
   numa pílula translúcida com ícone de calendário. Data com `formatDate(event.startAt, { weekday: 'long',
   day: 'numeric', month: 'long', year: undefined, hour: '2-digit', minute: '2-digit' })`, primeira letra
   maiúscula (ex.: "Sábado, 12 de dezembro, 19:00").
2. Descrição (`event.description`), se houver, 13 px, cor secundária. Sem descrição, o bloco some.
3. Alerta de erro do envio (`error` do `useMemory`), como hoje.
4. `GuestChallenges` (escondido durante o envio, como hoje): com desafios desligados não renderiza nada; com
   `guestId`, `RankingCard` + `ChallengeCard`; sem `guestId`, `GuestIdentity`.
5. Espaço no fim para o dock (`pb-32` + safe area).

**`RankingCard`.** Usa `useGuestChallengeRanking(true)` (habilitado só quando renderizado: desafios ligados e
convidado identificado). Cartão inteiro clicável (abre a folha), com o quadrado de posição à esquerda e
"Ranking ›" à direita.

| Estado | Título | Linha de baixo |
|--------|--------|----------------|
| carregando | esqueleto de 62 px | — |
| `me.position` ≤ 3 | `Você está em 2º lugar` | `7 pontos · no pódio` |
| `me.position` > 3 e `pointsToPodium` | `Você está em 12º lugar` | `2 pontos · faltam 4 para o pódio` |
| `me.position` > 3, pódio incompleto | `Você está em 5º lugar` | `1 ponto` |
| `me.position` nulo, `pointsToPodium` | `Você ainda não pontuou` | `Faltam 6 para o pódio` |
| `me.position` nulo, sem `pointsToPodium` | `Você ainda não pontuou` | `Cumpra um desafio para entrar no ranking` |
| `me` nulo (desclassificado) | `Ranking da festa` | `Veja quem está no pódio` |
| `state === 'finished'` | prefixo `Ranking final ·` no título | — |

Quadrado de posição: `12º`, ou `–` quando não há posição. Singular/plural de ponto como no `RankingModal`
atual (`RankingModal/index.tsx:14-16`).

**`ChallengeCard` compacto.** Mantém os estados atuais (`not_started`, sem desafio, completou todos,
`finished` → nada) e a trava do "Pular" sem mudança (`ChallengeCard/index.tsx:11-12, 27-32, 66-76`).
Muda o visual: cabeçalho "DESAFIO 3 DE 10" com ícone de troféu e progresso à direita; título do desafio em
15 px `font-semibold`; linha de ação com "Fotografar desafio" (botão escuro com ícone de câmera,
`CameraButton` com `onImageCapture={() => setChallenge(challenge)}`) e "Pular" em texto. O
`RankingButton` interno sai, porque o `RankingCard` fica logo acima. Progresso: 1 segmento por desafio quando
`total ≤ 12`; acima disso, barra contínua com largura `completed / total`.

**`GuestIdentity` (anônimo).** Cartão escuro: título "Desafios valendo prêmio" quando há
`event.challengePrize`, senão "Desafios da festa"; linha "Cumpra desafios e suba no ranking da festa"; botão
dourado "Participar" que abre o `GuestIdentityForm` (dynamic import, sem mudança). O estado "Você está
participando…" deixa de aparecer nesta tela: com `guestId`, o `GuestChallenges` já mostra `RankingCard`.

**`GuestDock`.** `fixed` no rodapé, com margem lateral de 12 px, `bottom: calc(14px + env(safe-area-inset-bottom))`,
altura 72 px, raio 22 px, `z-50`, `max-w-md mx-auto` no desktop. Três itens:

| Posição | Início | Galeria | Ação |
|---------|--------|---------|------|
| esquerda | ícone de grade + "Ver fotos" | ícone de casa + "Início" | `Link` para `/evento/[slug]/fotos` ou `/evento/[slug]` |
| centro | "Tirar foto" (botão dourado em destaque) | idem | `CameraButton` |
| direita | ícone de envio + "Da galeria" | idem | `GalleryButton` |

Sem desafio, sem `challengeId`. Escolha da tela pela `usePathname()` (termina em `/fotos`).

**Galeria (`fotos/page.tsx`).**

- Estado local `filter: 'all' | 'challenges' | 'mine'` (`useState`), padrão `'all'`. Trocar de filtro não
  recarrega a página: muda a query key.
- Dados: o `useInfiniteMemoryQuery` atual (`…/detalhes/(hooks)/useInfiniteMemoryQuery.ts`) já repassa campos
  extras para a query key e para a requisição (`...rest`, linhas 13-29); basta passar `fromChallenge: true` ou
  `mine: true`. Continua com o polling de 1 minuto que já existe (linha 40).
- `GalleryHeader`: miniatura 52 px com raio 14 px (`ProgressiveImage` com `sizes="52px"`, ou o degradê
  champagne), nome do evento, total do filtro atual e, com desafios ligados, chip à direita que abre a folha:
  "🏆 12º" para identificado com posição, "🏆 Ranking" nos outros casos (o anônimo continua com acesso ao
  ranking pela galeria, como hoje em `fotos/page.tsx:197-199`). Texto do total: `48 fotos` (Todas),
  `12 fotos de desafio` (Desafios), `5 fotos suas` (Minhas); singular com 1.
- `GalleryFilters`: pílulas "Todas", "Desafios" (só com `event.challengesEnabled`) e "Minhas" (só com
  `guestId`). Com uma pílula só, a linha não aparece. Botões com `aria-pressed`.
- `GuestPhotoGrid`: `grid-cols-3 gap-[3px] px-[3px]`, células `aspect-square` sem arredondamento,
  `ProgressiveImage` com `sizes="33vw"`, `InfiniteScroll` como o `PhotoGrid` do painel. Selo de troféu
  (círculo de 20 px, canto inferior esquerdo, `aria-label="Foto de desafio"`) quando
  `event.challengesEnabled && photo.challengeId`. Clique abre o mesmo `MemoryModal` com download de hoje.
  O `PhotoGrid` do painel não muda.
- Estados vazios: Todas → "Nenhuma foto ainda" / "As fotos da festa aparecem aqui"; Desafios → "Nenhuma foto
  de desafio ainda"; Minhas → "Você ainda não enviou fotos". Carregando: grade de `PhotoSkeleton`.

**`RankingSheet` (substitui o `RankingModal`).**

- Carregada por `dynamic(() => import('../RankingSheet'), { ssr: false })` a partir do `RankingButton`, só
  depois do primeiro toque (mesmo padrão `hasOpened`, `RankingButton/index.tsx:15-21,36`).
- `div` fixa com véu escuro (`bg-matte-black/55`) e folha presa embaixo, altura máxima `85dvh`, raio 24 px em
  cima, alça de 40×4 px, animação de `translate-y` em CSS. Sem biblioteca nova. `role="dialog"`,
  `aria-modal="true"`, fecha no X, no véu e no `Escape`, trava o scroll do `body` enquanto aberta.
- Cabeçalho: "Ranking" (ou "Ranking final" quando `state === 'finished'`), subtítulo "Atualizado às HH:mm"
  a partir do `dataUpdatedAt` da query, botão de atualizar (ícone, chama `refetch`, mantém o "Atualizar" de
  hoje) e botão de fechar.
- Prêmio (se houver): cartão escuro com ícone de presente e "PRÊMIO".
- Pódio com `top.slice(0, 3)` na ordem 2º, 1º, 3º: avatar com iniciais (de "Ana S." → "AS"; uma palavra →
  duas primeiras letras), nome, pontos e degrau numerado (1º mais alto, borda dourada). Com menos de 3, mostra
  os que houver. Sem ninguém: "Ninguém pontuou ainda. Seja o primeiro!".
- Lista `top.slice(3)` (4º ao 10º), rolável dentro da folha; a linha do próprio convidado em destaque
  `bg-champagne/60 dark:bg-soft-gold-dark/20`, como hoje.
- Linha fixa no rodapé da folha, com `me`: quadrado de posição, "Você · Lucas M." e a mesma linha de baixo do
  `RankingCard`. Sem `me` e sem `guestId`, com evento não encerrado: "Toque em Participar na tela inicial
  para entrar no ranking." Sem `me` e com `guestId` (desclassificado): sem linha fixa.
- Desafios desligados: "Os desafios estão desligados." (como hoje).
- Nenhum número de convidados ou participantes em lugar nenhum.

**Painel (`EventHeader`).** Ao lado de "N Fotos", "N Convidados identificados", com o mesmo `Title primary`.
Dado do hook novo `useEventGuestCount(event.id)`. Carregando: o número aparece como "–". Sempre visível,
mesmo com desafios desligados (D14).

### 5.4 Tema e mapa de tokens

O protótipo usa hexadecimais; a implementação usa tokens (`apps/web/src/app/globals.css:47-56`):

| Elemento | Claro | Escuro |
|----------|-------|--------|
| fundo da página | `bg-snow-white` | `dark:bg-matte-black` |
| cartões (posição, desafio, lista, chips, pílulas) | `bg-white border-champagne` | `dark:bg-matte-black-contrast dark:border-white/10` |
| texto principal | `text-matte-black` | `dark:text-snow-white` |
| texto secundário | `text-gray-500` | `dark:text-gray-400` |
| dourado de destaque (links, "DESAFIO 3 DE 10", posição na lista) | `text-soft-gold-dark` | `dark:text-soft-gold` |
| quadrado de posição | `bg-matte-black text-soft-gold` | `dark:bg-soft-gold dark:text-matte-black` |
| dock | `bg-matte-black` | `dark:bg-matte-black-contrast` |
| botão "Tirar foto" e "Participar" | `bg-soft-gold text-matte-black` | igual |
| "Fotografar desafio" | `bg-matte-black text-snow-white` | `dark:bg-soft-gold dark:text-matte-black` |
| pílula ativa do filtro | `bg-matte-black text-snow-white` | `dark:bg-soft-gold dark:text-matte-black` |
| capa sem foto e miniatura sem foto | `from-champagne to-champagne-dark` | igual |
| degraus do pódio 1/2/3 | `bg-soft-gold` / `bg-champagne-dark/60` / `bg-champagne` | `bg-soft-gold` / `dark:bg-champagne-dark/50` / `dark:bg-champagne-dark/25` |
| folha | `bg-snow-white` | `dark:bg-matte-black` |

Superfícies novas para o QA conferir nos dois temas: topo, capa, descrição, `RankingCard`, `ChallengeCard`,
`GuestIdentity`, dock, cabeçalho da galeria, filtros, selo, folha do ranking (prêmio, pódio, lista, linha
fixa), número no `EventHeader`.

### 5.5 Dados e hooks

| Hook | Mudança |
|------|---------|
| `useGuestChallengeRanking` (`shared/hooks/useGuestChallengeRanking.ts`) | `staleTime: 30_000`, para início, galeria e folha compartilharem a mesma resposta sem refazer a busca a cada troca de tela. Continua sem `refetchInterval` |
| `useInfiniteMemoryQuery` | sem mudança; recebe `fromChallenge`/`mine` pelo `...rest` |
| **`useEventGuestCount`** (`shared/hooks/useEventGuestCount.ts`) | `useQuery` com `EVENT_GUEST_COUNT` + `eventId`, `enabled: !!eventId`, `refetchOnWindowFocus: true` (como `useOrganizerChallengeRanking.ts:32`); exportado no `shared/hooks/index.ts` |
| **`useGuestUpload`** (`[slug]/(hooks)/useGuestUpload.ts`) | mutation movida da página, com a invalidação extra da galeria |

Service: `EventGuestService.countByEvent(eventId)` → `GET /event/${eventId}/guest-count`
(`lib/services/eventGuest/service.ts`). Já registrado nos dois clients (`lib/clients/client.ts:32`,
`lib/clients/event.ts:29`); só o `client` do painel chama essa rota.

**Custo na frente do convidado.**

- JS: sai o `Modal` do ranking, entra a folha (mesmo carregamento sob demanda). Os componentes novos são JSX +
  Tailwind sem dependência nova. Os ícones vêm de `@ant-design/icons` (já no bundle) ou SVG inline como no
  protótipo.
- Requisições no início do convidado identificado com desafios: evento (já existia), desafio atual (já
  existia) e ranking (novo no carregamento). Na galeria: fotos (já existia) e ranking (do cache, se fresco).
- Imagem: capa com `sizes` de 100vw no celular; miniaturas da grade com 33vw como hoje.
- Rede ruim: os cartões têm esqueleto; o dock aparece sem esperar dado nenhum.

---

## 6. Autorização e segurança

- **"Minhas" usa o convidado do token.** O `guestId` vem de `@GetEventSession()`, não da query. O `whitelist`
  descarta `guestId` da query, e o controller sobrescreve depois do spread. O e2e manda `guestId` de outro
  convidado na query e confere que a resposta só traz as fotos do dono do token.
- **Fotos ocultas continuam fora** para o convidado com qualquer filtro: o service força `hidden: false`
  (`listMemories.service.ts:28`).
- **Evento alheio**: convidado com `eventId` de outro evento continua recebendo 404 (`listMemories.service.ts:24-26`).
- **`challengeId` no DTO** não expõe nada de outro convidado; `guestId` não entra no DTO.
- **Contagem**: só `JwtAuthGuard` + posse ou admin, no service. O convidado com `event-token` recebe 401 do
  guard; organizador de outro evento recebe 404. A contagem não aparece em nenhuma resposta do convidado
  (ranking e listagem não carregam número de convidados).
- **Nome do convidado em `me.name`**: é o nome do próprio dono do token, no mesmo formato público ("Lucas M.")
  já exposto no `top`.
- **LGPD**: nenhuma foto ou dado pessoal novo é exposto. O filtro "Minhas" só mostra ao convidado as fotos
  que ele mesmo enviou.
- **Depois do fim do evento**: o dock some (`isFinished`, como a `mobileNavbar` hoje) e o envio continua
  barrado pelo `EventEndAtGuard`; galeria, filtros e ranking seguem disponíveis.

---

## 7. Testes (API)

| Nível | Arquivo | Casos |
|-------|---------|-------|
| unit | `domain/challenge/services/pointsToPodium.spec.ts` | menos de 3 no ranking → `null`; convidado em 1º/2º/3º → `null`; 12º com 2 pontos e 3º com 5 → 4; convidado sem pontos com 3º em 5 → 6; empatado com o 3º em pontos e posição 4 → 1 |
| unit | `listMemories.service.spec.ts` (existente) | convidado com `fromChallenge` → repositório recebe `{ fromChallenge: true, hidden: false }`; convidado com `mine` e `guestId` → recebe `guestId`; convidado com `mine` sem `guestId` → `GuestNotIdentified` e repositório não chamado; organizador com `mine` → repositório não recebe `guestId` nem `mine` |
| unit | `getGuestChallengeRanking.service.spec.ts` (existente) | `me` traz `name` e `pointsToPodium`; desclassificado continua `null` |
| unit | `countEventGuests.service.spec.ts` | dono → `{ identified: N }`; outro organizador → `EventNotFound`; evento inexistente → `EventNotFound`; admin de outro evento → ok sem checar posse |
| e2e | `listMemories.controller.e2e-spec.ts` (existente) | **prova o que o unit não prova: o `where` real do Prisma e o `whitelist` da query.** Convidado A com `mine=true&guestId=<B>` só recebe as fotos de A (nem as de B, nem as anônimas); `fromChallenge=true` só traz fotos com desafio e o `meta.total` bate; convidado anônimo com `mine=true` → 400 `Identifique-se para ver as suas fotos`; resposta traz `challengeId` |
| e2e | `countEventGuests.controller.e2e-spec.ts` | **prova o guard montado e o soft delete do `count`.** Dono → 200 com desclassificado contado e apagado fora; outro organizador → 404 `Evento não encontrado`; só `event-token` → 401; admin → 200 |
| e2e | `getGuestChallengeRanking.controller.e2e-spec.ts` (existente) | atualizar os `toEqual` de `me` (linhas 91 e 115) com `name` e `pointsToPodium`; um caso com 4 convidados pontuando para conferir `pointsToPodium` fora do pódio |

Web: sem testes automatizados; a proteção é a seção 8 e os critérios da seção 9.

Gates: `pnpm --filter @qinstante/api lint typecheck test`, `pnpm --filter @qinstante/api test:e2e` (tocou
controller e consulta), `pnpm --filter @qinstante/web lint typecheck build` (rotas e componentes mudaram) e
`pnpm check` no fim.

---

## 8. O que o `/test` vai percorrer

Mobile 375 px primeiro, depois desktop; cada tela em claro e escuro.

| Fluxo | Como produzir o estado |
|-------|------------------------|
| Início anônimo com desafios ligados: capa, descrição, cartão "Participar", dock | evento de QA com `challengesEnabled = true`, link `?t=` sem identificação |
| Início sem foto de capa: degradê champagne | evento sem `fileId` |
| Início com desafios desligados: sem cartão de ranking, desafio, "Participar" | `challengesEnabled = false` |
| Identificar-se pelo "Participar" e ver `RankingCard` + `ChallengeCard` sem rolar | formulário de identificação |
| `RankingCard` em cada estado da tabela da seção 5.3 | inserir `memory` com `guest_id` e `challenge_id` no Postgres local para 4+ convidados (como no `/test` da `guest-challenges-ranking`); desclassificar pelo painel |
| "Fotografar desafio" → prévia com "Foto do desafio: …" → `challengeId` enviado; "Tirar foto" e "Da galeria" → prévia sem desafio | envio real depende de S3 de dev (🔒); conferir o payload da requisição no DevTools |
| Pular desafio com toques repetidos: só um pulo | mesmo roteiro do `/test` anterior |
| Dock em início e galeria: "Ver fotos"/"Início" navegam; botões desabilitados com prévia aberta | — |
| Dock some depois do dia do fim e a home redireciona para `/fotos` | `endAt` no passado |
| Galeria: filtros trocam a lista sem recarregar; "Minhas" só com identificação; "Desafios" só com desafios ligados; total do cabeçalho muda com o filtro; selo só em foto de desafio | fotos com e sem `challenge_id`, de convidados diferentes |
| Galeria: estados vazios de cada filtro | evento novo sem fotos; convidado sem envio |
| Folha do ranking: abre de baixo, pódio com iniciais, 4º–10º, linha fixa com "faltam N", fecha no X, no véu e no Esc; nenhum número de participantes | 11+ convidados pontuando |
| Folha com pódio incompleto (1 ou 2 pontuando) e vazia | poucos convidados |
| Painel: "Convidados identificados" no cabeçalho de Fotos, contando desclassificado | identificar 3 convidados, desclassificar 1 → 3 |
| Painel: outro organizador não vê a contagem do evento alheio | requisição direta `GET /v1/event/<id>/guest-count` com token de outro organizador → 404 |
| Convidado não consegue a contagem | `GET /v1/event/<id>/guest-count` com `event-token` → 401 |

🔒 Sem infra externa: envio real da foto (S3 de dev).

---

## 9. Critérios de aceite

# Critérios de Aceite (Checklist)

- [ ] **Topo com logo centralizada e ícone de tema**
  Nas duas telas do convidado, a barra do topo mostra "Qinstante" no centro e, à direita, só o ícone de
  lua/sol, sem o botão circular dourado de antes. Tocar no ícone troca o tema e o ícone, e o botão tem rótulo
  acessível "Alternar tema". As outras telas que usam o `ThemeToggleButton` (home, painel, onboarding)
  continuam iguais.

- [ ] **Capa em largura total com nome e data**
  No início, a foto do evento ocupa toda a largura, com o nome e a data por cima, sobre um gradiente escuro que
  mantém o texto legível em foto clara. Evento sem foto mostra o degradê champagne no mesmo lugar, com nome e
  data. A imagem é servida pelo `next/image` com `sizes`, e no celular não baixa uma versão maior que a tela.

- [ ] **Descrição abaixo da capa**
  A descrição do evento aparece logo abaixo da capa. Evento sem descrição não deixa espaço vazio.

- [ ] **Cartão de posição para convidado identificado**
  Com desafios ligados e convidado identificado, aparece o cartão "Você está em Nº lugar" com os pontos e,
  fora do pódio com pódio completo, "faltam N para o pódio", onde N é pontos do 3º menos os do convidado mais
  um. No pódio, o cartão diz a posição e "no pódio", sem a frase de quanto falta. Sem pontos, o cartão diz
  "Você ainda não pontuou". Convidado desclassificado vê "Ranking da festa" sem posição. Tocar no cartão abre a
  folha do ranking.

- [ ] **Cartão "Participar" para convidado anônimo**
  Com desafios ligados e sem identificação, aparece o cartão escuro com "Desafios valendo prêmio" (com prêmio
  cadastrado) ou "Desafios da festa" (sem prêmio) e o botão "Participar", que abre o formulário de nome e
  telefone de hoje. Depois de se identificar, o cartão some e entram o cartão de posição e o do desafio, sem
  recarregar a página.

- [ ] **Desafios desligados escondem tudo do jogo**
  Com `challengesEnabled = false`, o início não mostra cartão de posição, cartão de desafio nem "Participar";
  a galeria não mostra o filtro "Desafios", o chip do ranking nem o selo de troféu. O resto da tela (capa,
  descrição, dock, filtros "Todas"/"Minhas") funciona normalmente.

- [ ] **Cartão compacto do desafio preserva os estados**
  O cartão mostra "DESAFIO X DE Y" com progresso, o texto do desafio, "Fotografar desafio" e "Pular". Antes do
  início aparece "Os desafios começam em …"; sem desafio, "Nenhum desafio por enquanto."; quem completou
  todos vê "Você completou todos os desafios!"; depois do fim, o cartão some. Com mais de 12 desafios, o
  progresso vira barra contínua.

- [ ] **"Pular" não pula dois desafios**
  Dois toques rápidos em "Pular", ou um toque menos de 500 ms depois da troca de desafio, resultam em no
  máximo um pulo. Enquanto o pulo está em andamento o botão mostra "Pulando…" e fica desabilitado.

- [ ] **Só "Fotografar desafio" leva o desafio**
  A foto tirada por "Fotografar desafio" abre a prévia com "Foto do desafio: …" e é enviada com `challengeId`.
  "Tirar foto" e "Da galeria", inclusive logo depois de cancelar uma foto de desafio, abrem a prévia sem
  desafio e enviam sem `challengeId`.

- [ ] **Barra inferior fixa nas duas telas**
  O dock fica sempre visível no rodapé, acima da área segura do iPhone, com "Tirar foto" no centro em
  destaque, "Ver fotos" (no início) ou "Início" (na galeria) à esquerda e "Da galeria" à direita. Os botões
  "Tirar uma foto" e "Carregar fotos" e a barra antiga não existem mais. Com a prévia aberta ou durante o
  envio, os botões de foto ficam desabilitados. O conteúdo das telas tem espaço no fim, e a última linha de
  fotos não fica atrás do dock.

- [ ] **Enviar pela galeria**
  "Tirar foto" e "Da galeria" funcionam também na galeria: a prévia abre ali, o envio mostra "Memória salva
  com sucesso" e a foto aparece na grade sem recarregar a página.

- [ ] **Dock depois do fim do evento**
  A partir do dia seguinte ao fim do evento, o dock não aparece, e o início redireciona para a galeria, como
  hoje. Envio direto à API depois do `endAt` continua recusado pelo `EventEndAtGuard`.

- [ ] **Cabeçalho compacto da galeria sem contagem de convidados**
  A galeria mostra miniatura da capa (ou degradê), nome do evento e o total de fotos do filtro atual ("48
  fotos", "12 fotos de desafio", "5 fotos suas", com singular para 1). Com desafios ligados, o chip à direita
  mostra a posição ("12º") para identificado com posição e "Ranking" para os outros, e abre a folha. Em
  nenhum lugar aparece quantos convidados ou participantes o evento tem.

- [ ] **Filtros da galeria**
  "Todas" lista todas as fotos visíveis; "Desafios" só as fotos tiradas para um desafio; "Minhas" só as fotos
  enviadas pelo convidado do token. Trocar de filtro não recarrega a página e mostra esqueleto enquanto busca.
  "Minhas" só aparece para convidado identificado; "Desafios" só com desafios ligados; com um filtro só, a
  linha de filtros não aparece. Fotos ocultas pelo organizador nunca aparecem em nenhum filtro.

- [ ] **Filtro "Minhas" não aceita outro convidado**
  `GET /v1/memory?eventId=<evento>&mine=true&guestId=<outro convidado>` com o `event-token` do convidado A
  devolve só as fotos de A. Fotos anônimas (sem convidado) não aparecem em "Minhas". Convidado sem
  identificação que pede `mine=true` recebe 400 com `Identifique-se para ver as suas fotos`. Fotos enviadas
  antes de o convidado se identificar não aparecem em "Minhas".

- [ ] **Selo de troféu**
  Fotos com `challengeId` mostram um selo de troféu no canto inferior esquerdo da miniatura, com rótulo
  acessível "Foto de desafio". Fotos sem desafio não têm selo. Com desafios desligados, nenhum selo aparece.

- [ ] **Estados vazios da galeria**
  Sem fotos, "Todas" mostra "Nenhuma foto ainda"; "Desafios" sem fotos de desafio mostra "Nenhuma foto de
  desafio ainda"; "Minhas" sem envio mostra "Você ainda não enviou fotos". A rolagem infinita continua
  carregando a próxima página no fim da grade.

- [ ] **Folha do ranking**
  O ranking abre numa folha que sobe de baixo, com véu escuro atrás, e fecha no X, no toque no véu e no Esc.
  Mostra "Ranking" (ou "Ranking final" depois do fim), "Atualizado às HH:mm", o botão de atualizar, o prêmio
  (se houver), o pódio dos 3 primeiros com iniciais, nome e pontos, e a lista do 4º ao 10º. Com 1 ou 2
  pontuando, o pódio mostra só esses; sem ninguém, "Ninguém pontuou ainda. Seja o primeiro!". A folha só é
  baixada no primeiro toque e não há atualização automática.

- [ ] **Linha fixa do convidado na folha**
  Convidado identificado vê no rodapé da folha "Você · <nome público>", a posição e os pontos, e "faltam N
  para o pódio" quando está fora do pódio e o pódio está completo. No pódio, a linha diz a posição sem essa
  frase. Anônimo vê o convite para tocar em Participar na tela inicial; desclassificado não vê linha fixa.

- [ ] **"Faltam N" calculado pela API**
  `GET /v1/challenge/ranking` devolve `me.pointsToPodium` com o valor pontos do 3º − pontos do convidado + 1
  quando o convidado está fora do pódio (inclusive sem pontos) e há pelo menos 3 pontuando; `null` no pódio e
  com menos de 3 pontuando. Empatado em pontos com o 3º, mas atrás no desempate, recebe 1.

- [ ] **"Convidados identificados" no painel**
  Na página de fotos do evento, o dono e o admin veem "N Convidados identificados" ao lado do total de fotos.
  O número conta todos os convidados que se identificaram no evento, inclusive desclassificados e
  anonimizados, e não conta convidados apagados. Carregando, aparece "–".

- [ ] **Contagem protegida na API**
  `GET /v1/event/:eventId/guest-count` responde 200 `{ identified: N }` para o dono e para o admin, 404
  `Evento não encontrado` para outro organizador ou evento inexistente, e 401 para quem manda só o
  `event-token`. Nenhuma resposta das rotas do convidado traz número de convidados.

- [ ] **Tema claro e escuro, celular e desktop**
  Todas as superfícies novas (topo, capa, cartões, dock, cabeçalho da galeria, filtros, selo, folha, número
  no painel) ficam legíveis e com contraste nos dois temas, sem cor fora dos tokens. Em 375 px, o convidado
  identificado vê capa, descrição, posição e desafio sem rolar; no desktop o conteúdo fica centralizado e o
  dock não se estica pela tela toda.

---

## 10. Blueprint técnico

### 10.1 API

**Schema/migration.** Nenhuma.

**Domínio.**

- `module/event/domain/challenge/challenge.consts.ts`: `+ export const GUEST_RANKING_PODIUM_SIZE = 3;`
- `module/event/domain/challenge/services/pointsToPodium.ts` (novo, seção 4.3) + `pointsToPodium.spec.ts`.

**Repositórios.**

```ts
// memory.repository.interface.ts
export interface ListMemoriesWithFilesByQuery extends PaginationOrderQuery<MemoryModel> {
  hidden?: boolean;
+ guestId?: string;
+ fromChallenge?: boolean;
}

// implementations/memory.repository.ts — listWithFiles
- const { orderBy, order, hidden } = query;
+ const { orderBy, order, hidden, guestId, fromChallenge } = query;
  const where: Prisma.MemoryModelWhereInput = {
    eventId: UniqueEntityID.raw(eventId),
    ...(!isEmpty(hidden) && { hidden }),
+   ...(guestId && { guestId }),
+   ...(fromChallenge && { challengeId: { not: null } }),
  };

// eventGuest.repository.interface.ts
+ countByEvent(eventId: GenericId): Promise<number>;

// implementations/eventGuest.repository.ts
+ async countByEvent(eventId: GenericId): Promise<number> {
+   return this.manager().count({ where: { eventId: UniqueEntityID.raw(eventId) } });
+ }

// tests/repositories/fakeEventGuest.repository.ts
+ countByEvent = jest.fn();
```

**Mapper e DTOs de saída.**

```ts
// dto/memory.dto.ts
+ @ApiUUIDProperty()  // nullable
+ challengeId: string | null;

// mappers/memory.mapper.ts — toDTO
+ challengeId: memory.challengeId?.toValue() ?? null,

// dto/challengeRanking.dto.ts — GuestRankingSelfDTO
+ @ApiProperty({ example: 'Lucas M.' })
+ name: string;
+ @ApiProperty({ nullable: true })
+ pointsToPodium: number | null;

// dto/eventGuest.dto.ts
+ export class EventGuestCountDTO {
+   @ApiProperty()
+   identified: number;
+ }
```

**Use cases.**

```ts
// listMemories/dto/listMemories.dto.ts
+ @IsOptional()
+ @ValidatedBoolean('fotos de desafio')
+ fromChallenge?: boolean;
+
+ @IsOptional()
+ @ValidatedBoolean('minhas fotos')
+ mine?: boolean;
+
+ @ApiHideProperty()
+ guestId?: string;

// listMemories.controller.ts
  async handle(
    @GetRequester() { user, event }: Requester,
+   @GetEventSession() session: EventSession | undefined,
    @ValidatedQuery() query: ListMemoriesDTO,
  ) {
    const result = await this.useCase.execute({
      ...query,
      userId: user?.id.toValue(),
      isAdmin: user?.type.value === UserTypeEnum.ADMIN,
      guestEventId: event?.id.toValue(),
+     guestId: session?.guestId ?? undefined,
    });

// listMemories.service.ts
- async execute({ eventId, userId, isAdmin, guestEventId, ...params }: ListMemoriesDTO) {
+ async execute({ eventId, userId, isAdmin, guestEventId, guestId, mine, ...params }: ListMemoriesDTO) {
    if (guestEventId) {
      if (guestEventId !== eventId) throw new ListMemoriesErrors.EventNotFound();
+     if (mine && !guestId) throw new ListMemoriesErrors.GuestNotIdentified();
-     return this.memoryRepo.listWithFiles(eventId, { ...params, hidden: false });
+     return this.memoryRepo.listWithFiles(eventId, {
+       ...params,
+       hidden: false,
+       ...(mine && { guestId }),
+     });
    }
    …
    return this.memoryRepo.listWithFiles(eventId, params);   // mine e guestId já fora de params
  }

// listMemories.error.ts
+ export class GuestNotIdentified extends GenericErrors.InvalidParam {
+   constructor() {
+     super('Identifique-se para ver as suas fotos');
+   }
+ }

// getGuestChallengeRanking.service.ts — findSelf
- return entry ? { position: entry.position, points: entry.points } : { position: null, points: 0 };
+ return {
+   position: entry?.position ?? null,
+   points: entry?.points ?? 0,
+   name: guest.name.publicName,
+   pointsToPodium: pointsToPodium(ranked, guestId),
+ };
```

`countEventGuests/` completo conforme a seção 4.4, registrado em
`useCases/eventGuest/eventGuest.module.ts`.

### 10.2 Web

**Tipos e service.**

```ts
// shared/types/dtos/memory/memory.ts
+ challengeId?: string | null;

// lib/services/memory/types.ts
  export interface ListPaginatedMemoryRequest extends PaginationRequestWithOrder<MemoryDTO> {
    eventId: string;
    hidden?: boolean;
+   fromChallenge?: boolean;
+   mine?: boolean;
  }

// shared/types/dtos/event/challenge.ts
- me: { position: number | null; points: number } | null;
+ me: { position: number | null; points: number; name: string; pointsToPodium: number | null } | null;

// shared/types/dtos (eventGuest)
+ export interface EventGuestCountDTO { identified: number; }

// lib/services/eventGuest/types.ts
+ export interface FindEventGuestCountResponse { data: EventGuestCountDTO; }

// lib/services/eventGuest/service.ts
+ async countByEvent(eventId: string): Promise<FindEventGuestCountResponse> {
+   const { data } = await this.client.get<FindEventGuestCountResponse>(`/event/${eventId}/guest-count`);
+   return data;
+ }
```

**Hooks.** `useEventGuestCount` (novo), `useGuestChallengeRanking` (`staleTime`), `useGuestUpload` (novo,
local da rota). Detalhe na seção 5.5.

**UI.** Árvore e comportamento na seção 5.3; tokens na 5.4. Pseudo-diff do layout:

```tsx
// (event)/(private)/evento/layout.tsx
- <header className="sticky top-0 z-40 …">
-   <div className="flex items-center justify-between px-4 py-3">
-     <Title …>Qinstante</Title>
-     <ThemeToggleButton type="secondary" />
+ <header className="sticky top-0 z-40 h-12 border-b border-champagne bg-snow-white dark:border-white/10 dark:bg-matte-black">
+   <div className="relative flex h-full items-center justify-center">
+     <Title …>Qinstante</Title>
+     <div className="absolute right-2"><ThemeToggleButton type="icon" /></div>
  …
- {!isFinished && <MobileNavbar />}
+ {!isFinished && <GuestDock />}
```

```tsx
// (event)/…/[slug]/(pages)/page.tsx
- <ResponsiveImage … /> <Title>{event?.name}</Title>
- <PhotoSelector disabled={isUploading} />
- <GuestChallenges hidden={isUploading} />
- <MemoryPreview … />           // vai para GuestUpload, montado pelo GuestDock
+ <GuestCover event={event} />
+ {event?.description && <p …>{event.description}</p>}
+ {error && <Alert message={error} type="error" />}
+ <GuestChallenges hidden={isUploading} />
```

```tsx
// (event)/…/[slug]/(pages)/fotos/page.tsx
+ const [filter, setFilter] = useState<'all' | 'challenges' | 'mine'>('all');
  useInfiniteMemoryQuery({
    eventId: event?.id, limit, order: 'desc', orderBy: 'createdAt', hidden: false,
+   ...(filter === 'challenges' && { fromChallenge: true }),
+   ...(filter === 'mine' && { mine: true }),
  });
- cabeçalho com círculo + "N fotos" + RankingButton
- <PhotoGrid … />  (do painel)
+ <GalleryHeader total={total} filter={filter} />
+ <GalleryFilters value={filter} onChange={setFilter} />
+ <GuestPhotoGrid photos={memories} … />
```

```tsx
// painel …/detalhes/(components)/EventHeader/index.tsx
+ const { data: guestCount } = useEventGuestCount(event.id);
  …
+ <Title primary className="text-lg inline">{guestCount?.identified ?? '–'}</Title>
+ <Title className="text-md inline">Convidados identificados</Title>
```

### 10.3 Ordem de implementação e commits

1. `api`: `pointsToPodium` + constante + spec; ranking do convidado com `name` e `pointsToPodium` (service,
   DTO, unit e e2e atualizados).
2. `api`: filtros da listagem (DTO, controller, service, erro, repositório, mapper/DTO com `challengeId`,
   unit e e2e).
3. `api`: `countEventGuests` (repositório + fake, use case completo, unit, e2e, registro no módulo).
4. `web`: tipos, services e hooks (`MemoryDTO`, `ListPaginatedMemoryRequest`, `GuestChallengeRankingDTO`,
   `EventGuestCountDTO`, `countByEvent`, `useEventGuestCount`, `staleTime`).
5. `web`: topo, `ThemeToggleButton type="icon"`, `GuestDock` + `GuestUpload` + `useGuestUpload`,
   `CameraButton`/`GalleryButton` como `<button>`; apagar `mobileNavbar` e `PhotoSelector`.
6. `web`: início (`GuestCover`, `RankingCard`, `ChallengeCard` compacto, `GuestIdentity`).
7. `web`: galeria (`GalleryHeader`, `GalleryFilters`, `GuestPhotoGrid`).
8. `web`: `RankingSheet` + `RankingButton`; apagar `RankingModal`.
9. `web`: "Convidados identificados" no `EventHeader`.
10. `docs(features): guest-event-redesign`.

### 10.4 Env/config

Nenhuma variável nova. `next.config.ts` não muda (os hosts do S3 já estão em `images.remotePatterns`,
linhas 64-75).

### 10.5 Rollback

Reverter os commits basta: não há migration nem dado gravado novo.

---

## 11. Decisões (modo autônomo)

| # | Decisão | Alternativa descartada e por quê |
|---|---------|----------------------------------|
| D1 | Sem migration nem índice novo; filtros usam `memory.guest_id` e `memory.challenge_id` com o índice `event_id` existente | Índice `(event_id, guest_id)`: migration em tabela que cresce com cada foto para um ganho que não aparece com centenas de fotos por evento |
| D2 | Filtros como dois booleanos `fromChallenge` e `mine` no `GET /v1/memory`, no padrão de `hidden` | Enum `filter=all\|challenges\|mine`: cria tipo novo e impede combinar filtros depois sem mudar contrato |
| D3 | `mine` usa o `guestId` da sessão; `guestId` sem validador no DTO (o `whitelist` descarta o da query) e atribuído pelo controller depois do spread | Aceitar `guestId` na query e validar contra o token: superfície maior para o mesmo resultado |
| D4 | `mine=true` sem identificação → 400 `Identifique-se para ver as suas fotos` | Página vazia: esconderia um defeito da Web e exigiria montar `meta` fora do repositório |
| D5 | Organizador/admin: `mine` ignorado; `fromChallenge` aceito | Recusar com 400: o organizador não tem convidado, e o parâmetro inofensivo não merece erro |
| D6 | `MemoryDTO.challengeId` cru; selo e filtro "Desafios" usam o mesmo critério (`challengeId` preenchido), mesmo se o desafio foi removido depois | Juntar `challenge.deletedAt` na consulta e no mapper para esconder o selo de desafio removido: muda o domínio `Memory` só para um caso raro (pergunta 1) |
| D7 | "Faltam N" calculado na API (`me.pointsToPodium`), por função pura testável | Calcular na Web a partir de `top[2].points`: regra de negócio só no front |
| D8 | `me.name` com o `publicName` do próprio convidado, para "Você · Lucas M." do protótipo | Mostrar só "Você": o protótipo aprovado traz o nome, e o dado já está carregado no service |
| D9 | Progresso em segmentos até 12 desafios; acima, barra contínua | Sempre segmentos: com 50 desafios cada segmento some |
| D10 | Contagem em rota própria `GET /v1/event/:eventId/guest-count` (`JwtAuthGuard` + posse/admin) | Campo no `EventDTO`: o mesmo DTO vai para o convidado (`findEventByIdForGuest`), risco de vazar o número; e contar em todo `findById` |
| D11 | Contagem no `EventHeader` da página de fotos do painel | Página de desafios: o número interessa mesmo com desafios desligados, e a página de fotos já tem o total de fotos ao lado |
| D12 | Upload (prévia + mutation) sai da página e vai para o `GuestDock` no layout, para funcionar também na galeria | Na galeria, capturar e navegar para o início antes da prévia: navegação extra e estado espalhado entre duas telas |
| D13 | `CameraButton`/`GalleryButton` viram `<button>` comum com a lógica intacta | Hook novo de captura reescrevendo a lógica de iOS/getUserMedia: risco de regressão sem ganho visível |
| D14 | "Convidados identificados" sempre visível no painel, inclusive com desafios desligados | Só com desafios ligados: a spec não condiciona, e o número 0 é informativo |
| D15 | Grade nova `GuestPhotoGrid` na frente do convidado; `PhotoGrid` do painel intacto | Variante no `PhotoGrid` do painel: mexer no painel para atender a frente do convidado |
| D16 | Filtro da galeria em `useState`, sem query string | `?filtro=` na URL: conflita com a limpeza de `?t=` do `EventContext` e o `replaceState` do `SlugLayoutClient` |
| D17 | Total do cabeçalho da galeria acompanha o filtro ("12 fotos de desafio") | Manter sempre o total geral: exigiria uma segunda consulta ou depender de cache da aba "Todas" |
| D18 | Ranking buscado ao abrir o início (identificado com desafios), `staleTime` de 30 s, sem polling; folha com botão de atualizar | Posição dentro do `GET /challenge/current`: recalcularia o ranking a cada pulo de desafio |
| D19 | Folha do ranking feita com `div` fixa + CSS, carregada sob demanda | Drawer do antd ou biblioteca de bottom sheet: JS a mais na frente do convidado |
| D20 | `ThemeToggleButton` ganha `type="icon"` com `aria-label`; as variantes atuais ficam | Ícone solto no layout: duplicaria os SVGs e a lógica do tema |
| D21 | No protótipo, "23 convidados"/"23 participantes" saem e "faltam 3" vira o valor da regra | Seguir o protótipo à risca: contraria a regra da spec |

---

## 12. Riscos

- **Dock cobrindo conteúdo.** Toda tela do convidado precisa de `padding-bottom` que considere a safe area. O
  `/test` confere a última linha da grade e o fim do início.
- **Prévia de envio no layout.** O `MemoryPreview` passa a viver fora da página. Se alguma tela nova do
  convidado for criada sem o layout, perde o envio. Hoje as duas telas estão sob o mesmo layout.
- **Consulta extra de ranking.** Um `groupBy` por carregamento do início de convidado identificado. Com muitos
  convidados ao mesmo tempo, é a consulta nova mais frequente. Se pesar, o próximo passo é cache curto na API.
- **Asserções do e2e do ranking.** Os `toEqual` de `me` quebram até serem atualizados (seção 7).
- **`challengeId` de desafio removido** continua com selo (D6, pergunta 1).

---

## 13. Perguntas em aberto

1. **Foto de desafio removido mantém o selo?** Hoje a regra de pontos ignora desafio removido, mas a foto
   continua com `challengeId`. Recomendação: manter selo e filtro (a foto foi tirada para um desafio), aceitar
   que ela não soma ponto. Alternativa: esconder, juntando `challenge.deletedAt` na consulta.
2. **"Convidados identificados" com desafios desligados.** Recomendação: mostrar sempre (D14). Alternativa:
   esconder quando os desafios estão desligados, porque o convidado só se identifica com eles ligados.
3. **Fotos enviadas antes da identificação fora de "Minhas".** Recomendação: aceitar no MVP; ligar essas fotos
   ao convidado exigiria guardar um identificador do aparelho, fora do corte.
4. **Nome na linha fixa da folha.** Recomendação: "Você · Lucas M." (nome público, D8). Alternativa: só
   "Você", sem campo novo na API.
