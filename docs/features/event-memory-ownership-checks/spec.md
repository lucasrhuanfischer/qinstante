---
id: event-memory-ownership-checks
title: Checagem de dono nas rotas de evento e de memória, e edição de evento pelo organizador
status: done
value: alto
effort: M
audience: interno
area: [apps/api, apps/web]
source: finding
depends_on: []
contends_on: [apps/api/src/module/event/useCases/event/updateEvent/updateEvent.service.ts, apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.controller.ts, apps/api/src/module/event/useCases/memory/listMemories/listMemories.controller.ts]
feature: event-memory-ownership-checks
created: 2026-10-29
updated: 2026-12-15
---

# Checagem de dono nas rotas de evento e de memória, e edição de evento pelo organizador

> **Decisão do usuário em 2026-12-10:** spec aprovada e construída sobre a `main`, sem esperar a branch
> `api/feat/trial-event-and-passwordless-auth`. O conflito com o delete de memória daquela branch fica
> para quando ela for mergeada.

## Problema

Várias rotas da API que leem ou alteram eventos e fotos não conferem se quem chama é dono do recurso.
Qualquer conta logada lê ou edita o evento de outro organizador se souber o id, e o id do evento chega a
todo convidado, porque a galeria o recebe da própria API. Criar conta é grátis e imediato (`/cadastro`, e
com o trial também só com e-mail). Na prática, um convidado de um casamento consegue renomear o evento,
trocar a capa ou ocultar fotos de outro evento. Duas rotas nem pedem login: uma lista as fotos de qualquer
evento, inclusive as que o organizador ocultou, e a outra devolve o ZIP de qualquer foto.

A mesma rota de edição tem o problema oposto para o dono: o `/test` da feature de trial viu o organizador
comum receber 400 "usuário informado não é válido" ao salvar o próprio evento pelo painel, também em evento
pago. Por decisão do usuário em 2026-10-29, a correção entra nesta spec, porque mexe no mesmo
`PUT /event/:id` e precisa do mesmo teste de quem pode editar o quê.

Foto de convidado identificável é dado pessoal. A exposição atinge o organizador, que pagou pelo evento e
modera a galeria, e os convidados, cujas fotos ocultas ficam acessíveis.

## O que já existe no repo

Na `main` (`239008f`) e na branch da feature de trial, conferido em 2026-10-29:

- `apps/api/src/module/event/useCases/event/findEventById/findEventById.service.ts:13-21` — `GET /event/:id`
  com `JwtAuthGuard`, sem checar dono.
- `apps/api/src/module/event/useCases/event/updateEvent/updateEvent.service.ts:30-53` — `PUT /event/:id`
  zera o `userId` de quem não é admin, mas não compara o dono do evento com quem chama.
- `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.controller.ts:11-17`
  — `GET /event/guest/:id`: é por aqui que o convidado recebe o id do evento.
- `apps/api/src/module/event/useCases/memory/updateMemory/updateMemory.service.ts:21-26`,
  `updateBulkMemory/updateBulkMemory.service.ts:16-26` e `findMemoryById/findMemoryById.service.ts:13-21`
  — `PUT /memory/:id`, `PUT /memory/bulk` e `GET /memory/:id` com `JwtAuthGuard`, sem checar dono.
- `apps/api/src/module/event/useCases/memory/listMemories/listMemories.controller.ts:13-21` — `GET /memory`
  **sem guard nenhum** (`@todo` no arquivo). Recebe `eventId` e um filtro `hidden` opcional;
  `memory.repository.ts:53-56` aplica só esses dois filtros, então `hidden=true` devolve as fotos que o
  organizador ocultou, com o arquivo.
- `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.controller.ts:9-15` —
  `POST /memory/download` sem guard (`TODO(security)` no arquivo); `docs/PRE-PRODUCTION.md` §3 já registra.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx:139` e
  `apps/web/src/shared/components/common/Pollaroid/index.tsx:215-220` — o convidado baixa foto pela mesma
  rota de download que o painel usa.

Edição de evento pelo painel (bug medido na branch; os arquivos envolvidos não mudaram em relação à `main`,
segundo o `/test`):

- `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/editar/page.tsx:35` — o
  formulário sempre manda a chave `userId`, `undefined` para quem não é admin.
- `apps/web/src/shared/utils/helpers/formDataHelper.ts` — `buildFormData` transforma valor nulo ou
  `undefined` em string vazia ao montar o `FormData`.
- `apps/api/src/module/event/useCases/event/createEvent/dto/createEvent.dto.ts:45-47` — `userId` é
  opcional, mas validado com `@ValidatedUUID('usuário')`, cuja mensagem é "usuário informado não é
  válido" (`apps/api/src/shared/decorators/validatedTypes.decorator.ts:106`). O `@IsOptional` só pula
  `null` e `undefined`, não string vazia.
- A combinação acima explicaria o 400, mas é hipótese de leitura: não foi reproduzida na `main`.

Só na branch `api/feat/trial-event-and-passwordless-auth`, fora da `main`:

- `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.service.ts:29-33` e
  `deleteBulkMemory/deleteBulkMemory.service.ts:44-45,66-70` — apagar memória de evento de outra conta
  responde 404, com admin isento. Na `main`, o e2e apagava a memória de outra conta e recebia 204. É o
  padrão a reaproveitar.
- `apps/api/src/module/event/useCases/event/convertToPaid/convertToPaid.service.ts:34` — a conversão já
  responde 404 para evento de outra conta.
- **Lacuna:** checagem de dono em `GET`/`PUT /event/:id`, `GET`/`PUT /memory/:id` e `PUT /memory/bulk`;
  autenticação em `GET /memory` e em `POST /memory/download`; organizador comum conseguindo salvar a edição
  do próprio evento.

## Evidência

- **Achado de auditoria** (`source: finding`): o `/analyze` da feature de trial registrou o IDOR em
  `GET`/`PUT /event/:id` (achado 2 da §6 do plano) e recomendou spec própria; a revisão da rodada de
  correção listou as rotas de memória (follow-ups 3 e 4); esta auditoria encontrou `GET /memory` sem guard.
- **Medição**: o `/test` da feature de trial mediu o delete de memória alheia respondendo 204 antes da
  correção, com `curl` e e2e ([`report.md`](../trial-event-and-passwordless-auth/test/report.md),
  "Fora do escopo", item 3; o relatório só existe na branch do trial).
- **Medição do bug de edição**: no `/test` da feature de trial, salvar a edição pelo painel respondeu 400
  "usuário informado não é válido" para organizador comum, em trial e em evento pago. O mesmo `PUT` por
  `curl` funcionou. O relatório registra que a tela de edição, o `update` do service e o `userId` do DTO não
  mudaram em relação à `main`, e pede para reproduzir na `main` antes de corrigir
  ([`report.md`](../trial-event-and-passwordless-auth/test/report.md), "Fora do escopo",
  item 1, e critério "Editar o trial não tira o trial"; só na branch do trial).
- **Norma**: o OWASP API Security Top 10 2023 põe "Broken Object Level Authorization" em primeiro lugar e
  recomenda checar, em toda função que usa um id vindo do cliente, se o usuário logado pode fazer aquela
  ação naquele registro. Nota [`research/api-authorization-and-webhooks.md`](../../../specs/research/api-authorization-and-webhooks.md).
- **A pesquisar**: o que a LGPD e a ANPD dizem sobre incidente com dado pessoal exposto por falha de
  controle de acesso. Não é parecer jurídico; precisa de advogado se virar incidente.

## Proposta — corte de MVP

> **Entregue em 2026-12-11** pela PR #16 (merge `5306226`, `CI ok` verde). Conferido na `main` `fa0d3ed`
> em 2026-12-15: `findEventById.service.ts:18`, `updateEvent.service.ts:39-42`,
> `findMemoryById.service.ts:29-33`, `updateMemory.service.ts:33-37`, `updateBulkMemory.service.ts:42`,
> `JwtUserOrEventAuthGuard` em `listMemories.controller.ts:17` e `downloadMemories.controller.ts:13`, posse no
> download em `downloadMemories.service.ts:78-100`. Há e2e por rota em `useCases/**/*.controller.e2e-spec.ts`; o
> de `updateEvent` manda `multipart` (linhas 61-63). O deploy da API desse merge falhou no smoke de
> `/health-check`. O deploy seguinte (`ba8fc13`, PR #20) passou e leva o mesmo código.
>
> **Deriva, com a spec curta demais:** o pipeline estendeu a checagem a `DELETE /event/:id`
> (`deleteEvent.service.ts:19`), `PUT /event/:eventId/config/:id` (`updateEventConfig.service.ts:30`) e
> `GET /event/guest/:id`, que tinham o mesmo defeito. Para o admin, `PUT /event/:id` usa o `userId` do corpo
> (`updateEvent.controller.ts:40`) e o service mantém o dono quando ele vem vazio.

- [x] `GET /event/:id` e `PUT /event/:id` respondem 404 para evento de outra conta; admin continua
      acessando qualquer evento.
- [x] `GET /memory/:id`, `PUT /memory/:id` e `PUT /memory/bulk` respondem 404 quando alguma memória é de
      evento de outra conta, com o mesmo padrão do delete; admin isento.
- [x] `GET /memory` exige autenticação: o organizador dono (ou admin) lista tudo do evento; o convidado
      lista só as fotos visíveis do evento do próprio token. Sem token, 401.
- [x] `POST /memory/download` exige autenticação: o organizador dono (ou admin) baixa as memórias dos
      próprios eventos; o convidado baixa só fotos visíveis do evento do token. Sem token, 401. O bloqueio
      do trial continua.
- [x] O organizador comum salva a edição do próprio evento pelo painel, em trial e em evento pago, sem o 400
      "usuário informado não é válido". Antes de corrigir, o bug é reproduzido na `main`; se não
      reproduzir lá, a causa está na branch do trial e vira correção nela.
- [x] O painel e a galeria do convidado continuam funcionando sem mudança visível para quem é dono.
- [x] e2e por rota: dono, outra conta, admin e, nas rotas que o convidado usa, convidado de outro evento.
      Em `PUT /event/:id`, também o corpo `multipart` que o painel manda para organizador comum.

### Regras de negócio

- Recurso de outra conta responde 404, não 403, para não confirmar que o id existe. É a regra que o
  delete e a conversão já seguem na branch.
- Admin passa em todas as checagens.
- O convidado nunca vê nem baixa foto oculta, e só acessa o evento do próprio token.
- A mensagem de erro segue o padrão do recurso ("Evento não encontrado", "Memória não encontrada").

### Fora do corte

- `StripeWebhookGuard` no webhook de pagamento: [`stripe-webhook-authentication`](../../../specs/stripe-webhook-authentication.md)
  (`deferred` desde 2026-10-29).
- Limite de requisições no upload do convidado e nas rotas de auth: [`magic-link-rate-limit`](../../../specs/magic-link-rate-limit.md)
  cobre só o magic link.
- Auditoria das demais rotas fora de `event` e `memory` (usuário, plano, pagamento). Se aparecer algo, vira
  achado.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | Checagem de dono nos use cases de evento e memória listados; guard em `GET /memory` e `POST /memory/download` que aceite o organizador e o convidado, com regra diferente para cada um; se a causa do 400 estiver na validação, o `userId` vazio deixa de quebrar a edição. Sem migration. |
| `apps/web` | Nenhuma tela nova. A edição do evento deixa de mandar `userId` vazio para quem não é admin (se a causa se confirmar). Conferir que o painel, a galeria do convidado e a apresentação mandam o token certo para `GET /memory` e para o download; ajustar o service se não mandarem. |
| Contrato API ↔ Web | 404 onde hoje há 200 para recurso alheio; 401 em `GET /memory` e no download sem token. Nenhum campo novo. |
| Infra/env | nenhuma variável nova, custo zero |

## Riscos e trade-offs

- **Quebrar a galeria do convidado.** `GET /memory` e o download servem as duas frentes. Um guard que
  aceite só o organizador derruba a galeria e a apresentação no meio da festa. O `/test` precisa percorrer
  a galeria do convidado, a apresentação e o download nas duas frentes.
- **Contrato que a Web consome.** Trocar 200 por 404 ou 401 pode disparar o tratamento de sessão expirada
  da Web em rota pública; o `AuthInitializer` já ignora 401 em rota pública desde a feature de trial.
- **Helper compartilhado.** Se a correção do 400 for no `buildFormData`, a mudança atinge todo formulário
  com `FormData` (evento, plano, memória). Corrigir na tela de edição tem raio menor.
- **Exposição até o merge.** Tudo isto já está em produção hoje. A spec espera a feature de trial entrar na
  `main` só para não conflitar nos use cases de memória que ela altera; se o merge atrasar, vale começar
  por `GET /memory` e pelo download, que não dependem dela.

## Sinais de pronto

- Uma conta comum que tenta ler ou editar o evento de outra recebe 404, e o evento não muda.
- O organizador comum edita o próprio evento pelo painel e salva sem erro, e um trial editado continua
  trial.
- `curl` sem token em `GET /memory?eventId=<id>&hidden=true` recebe 401.
- O convidado de um evento não lista nem baixa fotos de outro evento, nem fotos ocultas do próprio.
- O dono continua editando o evento, ocultando fotos e baixando o ZIP pelo painel; o convidado continua
  vendo a galeria e baixando foto de evento pago.

## Perguntas em aberto

- O convidado continua podendo baixar foto? Hoje ele baixa pela galeria de evento pago. —
  **recomendação:** sim, limitado a fotos visíveis do evento do próprio token; tirar o download do
  convidado é mudança de produto, não de segurança.
- `GET /memory` e o download numa rota única com guard que aceita os dois tokens, ou rotas separadas por
  frente? — **recomendação:** decidir no `/analyze`; para a spec importa só a regra de cada público.
