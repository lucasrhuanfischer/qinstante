# Relatório de QA: checagem de dono nas rotas de evento e de memória

- **Branch:** `api/fix/event-memory-ownership-checks`. O código já estava commitado e pushado antes desta etapa; o `/test` não criou branch nem commitou.
- **Modo:** `/test` autônomo, 2026-12-10.
- **Escopo:** o diff da branch contra a `main`, a mudança que o orquestrador fez depois da revisão em `updateEvent.controller.ts` (`const userId = isAdmin ? body.userId : user.id.toValue()`) e o e2e novo do admin com `userId=''`.
- **Veredito:** nenhum defeito de produção. Doze critérios aprovados e dois não verificados: o conteúdo do download (sem S3) e o `curl` de produção depois do deploy.

## Cobertura

| Comando | Resultado |
|---|---|
| `pnpm --filter @qinstante/api test` | 36 suítes, 194 testes, todos passando |
| `pnpm --filter @qinstante/api test:e2e` | 25 suítes, 80 testes, todos passando (o handoff registrava 79; o 80º é o e2e do admin com `userId=''`) |
| `pnpm check` (com `NODE_EXTRA_CA_CERTS` e `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`) | saída 0: lint, typecheck e unit das duas apps, build da API e da Web |
| `pnpm --filter @qinstante/web lint` (dentro do `check`) | 0 erros, 2 warnings que já existiam (`paginationTable`, `useQueryParams`) |

Sem as duas variáveis, a primeira execução do `pnpm check` falhou no build da Web: o Turbopack não conseguiu baixar as fontes do Google pelo proxy (erro de TLS). É limitação do ambiente. Com as variáveis, o build compilou em 18,2 s. O lint e o typecheck da API rodaram de novo dentro do `check`, porque o controller do `updateEvent` mudou depois da revisão.

O e2e criou e apagou o schema isolado `test_<uuid>`. Nenhum schema `test_%` ficou no Postgres.

Não criei teste novo. O e2e que a mudança do orquestrador pedia (admin com `userId=''` mantém o dono) já está em `updateEvent.controller.e2e-spec.ts` e passou.

## Decisões de custo de teste

| Use case | Decisão |
|---|---|
| `updateEvent` (controller alterado depois da revisão) | O e2e que já existe cobre a infra: multipart com `userId=''` passando pelo `ValidationPipe` e o ramo do admin no controller. Não acrescentei nada. |
| `listMemories`, `downloadMemories` | O e2e cobre o guard dual montado no HTTP (sem token, Bearer, `event-token`, Bearer inválido com `event-token` válido) e os unitários cobrem a regra. Medi de novo por `curl`. |
| `findEventById`, `deleteEvent`, `updateEventConfig`, `findEventByIdForGuest`, `updateMemory` | Unitário e e2e existentes já cobrem o 404 para outra conta. Nada novo. |
| `findMemoryById`, `updateBulkMemory` | Só unitário, porque o guard não mudou. Medi por `curl`, inclusive a atomicidade do bulk. Não justifica e2e. |

## Verificar no `/test` (lista do `review.md`)

| # | Item | Veredito |
|---|---|---|
| 1 | Galeria do convidado continua carregando e baixando | **Confirmado.** `GET /api/v1/memory?...&hidden=false` saiu com `event-token` e respondeu 200 só com as fotos visíveis. "Baixar" no Polaroid fez `POST /api/v1/memory/download` com `event-token` e recebeu 400 `Nenhum arquivo encontrado para download` (sem S3), não 401 nem 404. |
| 2 | Suíte e2e completa verde | **Confirmado**, com um teste a mais que o handoff: 25 suítes, 80 testes. |
| 3 | Organizador comum salva a edição do evento | **Confirmado.** O `FormData` do `PUT` não tinha o campo `userId`. A resposta foi 200, a tela voltou para `/painel/eventos` e a lista mostrou "QA qa-ownership editado". |
| 4 | Admin edita evento de outra conta e troca o dono | **Confirmado.** Sem mexer no select, o `PUT` levou o `userId` do dono atual e o dono não mudou. Com "QA qa-ownership-other" escolhido, o `PUT` levou o id novo e o evento mudou de dono. Depois devolvi o evento ao dono original pela API. |
| 5 | Painel `detalhes` e `apresentar` listam, ocultam e baixam | **Confirmado.** O painel mostrou 3 fotos, 1 oculta. Ocultar a segunda pelo modal exibiu `Visibilidade das memórias alterada com sucesso`, e `/apresentar` passou a exibir 1 foto. Baixar pelo modal exibiu o alerta `Nenhum arquivo encontrado para download` (400). A foto ocultada no painel sumiu da galeria do convidado. |
| 6 | Outra conta vê "Evento não encontrado" | **Confirmado** em `/editar` e `/detalhes`: `GET /api/v1/event/<id>` respondeu 404, a página mostrou o título e o card "Evento não encontrado" com o botão "Voltar para Eventos", sem nenhum dado do evento. `/painel/eventos/<id>` sem subrota não tem página (404 do Next), como antes. |
| 7 | Convidado com token adulterado | **Confirmado.** Com o cookie `eventToken` adulterado, `GET /memory` respondeu 401, o cookie foi apagado e apareceu a tela "Infelizmente o evento em que você está tentando acessar não está mais disponível..." com "Você será redirecionado em 14...". |
| 8 | `curl` de produção depois do deploy | **🔒 não verificável** neste ambiente. Continua no `docs/PRE-PRODUCTION.md`. |

## Mudança do orquestrador (admin com `userId` vazio)

Medida pela API, no evento `qa-ownership-b`:

| Quem | `userId` enviado | Status | Dono depois |
|---|---|---|---|
| dono comum | `''` | 200 | dono original |
| dono comum | id de outra conta | 200 | dono original (a API ignora o valor) |
| admin | `''` | 200 | dono original |
| admin | ausente | 200 | dono original |
| admin | id de outra conta | 200 | outra conta |

Isso resolve a decisão 1 do `review.md`: o admin não vira mais dono por acidente.

## Critérios de aceite

| Critério | Status | Meio |
|---|---|---|
| Outra conta não lê, edita nem exclui evento alheio | PASS | e2e e `curl` (GET/PUT/DELETE 404 `Evento não encontrado`; config 404 `Configuração do evento não encontrada`; sem token 401; `event-token` 401) |
| Admin continua lendo e alterando qualquer evento | PASS | `curl` e browser (admin, 375 px, tema claro) |
| Organizador comum salva a edição do próprio evento | PASS | e2e, browser e `curl` |
| Outra conta não lê nem altera memória alheia | PASS | unit e `curl` (bulk com uma memória alheia: 404, nenhuma linha mudou no banco) |
| Listar e baixar exige autenticação | PASS | e2e e `curl` (401 `Autenticação necessária`; Bearer inválido com `event-token` válido: 401) |
| Convidado só lista fotos visíveis do próprio evento | PASS | e2e, `curl` (`hidden=true` com token de convidado devolve as 2 visíveis; evento B: 404) e browser |
| Convidado não baixa foto oculta nem de outro evento | PASS | e2e e `curl` (oculta, de outro evento e lote misto: 404 `Memória não encontrada`; visível: 400 sem S3) |
| Conteúdo do download (foto e ZIP) | não coberto (🔒) | depende de S3 |
| Convidado não abre outro evento por `/event/guest/:id` | PASS | e2e e `curl` |
| Painel: detalhes, ocultar e apresentar | PASS | browser |
| Outra conta vê "Evento não encontrado" | PASS | browser (claro e escuro, 375 px) |
| Galeria do convidado com `event-token` e "Baixar" | PASS | browser (claro e escuro, 375 e 1440 px) |
| Token de convidado adulterado | PASS | browser |
| Tema e viewport | PASS | browser |
| `curl` de produção depois do deploy | não coberto (🔒) | fora do ambiente local |

## Evidências da passada no browser

Usei o Playwright direto, porque a CLI `agent-browser` não está instalada nesta máquina: Chromium headless, uma execução sequencial por perfil. As imagens das memórias de QA apontam para um caminho fictício no host que o `next.config` permite, e o próprio Playwright respondeu essas requisições com o logo do Qinstante. Nenhuma requisição foi ao bucket.

- **Dono, 375 px, tema claro.** A lista de eventos mostrou "QA qa-ownership editado" e "QA qa-ownership-b", com o rodapé "1-2 de 2 registros". O `PUT /api/v1/event/<id>` respondeu 200 e levou `name`, `slug`, `startAt`, `endAt` e `status=published`, sem `userId`.
- **Dono, detalhes.** Cabeçalho "Gerenciando fotos", "3 Fotos" e, depois de ocultar uma foto pelo modal, duas fotos marcadas com o olho cortado. O modal mostrou a legenda "QA mensagem 2" e a barra com lixeira, baixar, ocultar e apresentar.
- **Dono, tema escuro.** `html.dark` ativo, mantido depois do reload. Fundo e card escuros, textos claros e ícones dourados legíveis em 375 e 1440 px. O formulário de edição também acompanha o tema.
- **Outra conta.** Título "Evento não encontrado", breadcrumb "Início > Eventos > Evento não encontrado" e card com o ícone de erro e o botão "Voltar para Eventos", nos temas claro e escuro.
- **Admin.** O select "Usuário responsável" apareceu preenchido com "QA qa-ownership-owner".
- **Convidado.** Depois do link de acesso, a URL ficou `/evento/qa-ownership`, sem o `?t=`. A galeria mostrou 1 foto enquanto a segunda estava oculta e 2 depois que ela voltou a ficar visível. O Polaroid mostrou "QA mensagem 2", a data e o botão "Baixar"; depois do clique, o alerta foi `Nenhum arquivo encontrado para download`. No tema escuro, o Polaroid continua branco e o botão "Baixar", escuro e legível.

As capturas estão em `test/e2e/`, de `01-...png` a `23-...png`. A pasta está no `.gitignore`, então a evidência é o texto acima.

## Ambiente do e2e

- **Postgres** em `:5438`: já estava de pé (serviço local, sem Docker). Reutilizei e não derrubei.
- **API** (`pnpm dev:api`, `:4000`) e **Web** (`pnpm dev:web`, `:3000`): subi os dois. O `next dev` caiu uma vez no meio da passada, logo depois de servir o `sign-in-by-token`, sem mensagem de erro no log. Subi de novo e a passada seguiu. Não consegui reproduzir a queda e não a trato como defeito do produto.
- **Teardown:** derrubei pelo PGID os grupos de processo que subi (a API e as duas instâncias da Web). No fim, nenhum processo escutava em `:3000` nem em `:4000`.

## Lacunas

| Lacuna (handoff/review) | Veredito |
|---|---|
| `JwtUserOrEventAuthGuard` sem unitário | Continua aberta e é aceitável: o e2e e o `curl` cobrem os quatro ramos. |
| Sem e2e de `PUT /memory/bulk` e `GET /memory/:id` | Continua aberta e é aceitável: medi por `curl` o 404 para outra conta e a atomicidade do bulk. |
| Admin no HTTP só em `GET /event/:id` | Fechada aqui: medi por `curl` o admin em `GET /memory/:id`, `PUT /memory/bulk`, na listagem, no download (200, ou 400 sem S3) e no `PUT /event/:id`. |
| Caminho admin com `userId=''` no `PUT /event/:id` | Fechada: o orquestrador corrigiu, há e2e e eu medi. |
| Conteúdo do download sem S3 | Continua aberta (🔒). |

Observações que não bloqueiam:

- `PUT /v1/event/:id` com `status=''` ainda responde 400 (`status precisa ser um dos seguintes valores...`), porque o `@Transform` só trata o `userId`. A tela atual não manda `status` vazio, e a versão anterior mandava o status do próprio evento. Por isso não há regressão na janela entre o deploy da API e o da Vercel.
- O teste `should update a event successfully` de `updateEvent.controller.e2e-spec.ts` retorna logo no começo (`@TODO: remove this`) e não testa nada. Isso já existia antes desta branch.

## Estado de dev alterado (banco local)

Tudo para limpar tem prefixo identificável:

- Contas: `qa-ownership-owner@example.com` e `qa-ownership-other@example.com`, as duas comuns. A senha está em `.claude/dev-credentials.local.md` (gitignored).
- Eventos criados pelo admin com `isForTesting`, status `published`: `qa-ownership` (renomeado para "QA qa-ownership editado") e `qa-ownership-b`, do dono; `qa-ownership-c`, da outra conta. A criação gerou a configuração e o acesso de convidado de cada um.
- Memórias inseridas por SQL: `bbbbbbbb-0000-4000-8000-00000000000{1..5}`. Três estão no evento `qa-ownership` (a terceira oculta), uma no `qa-ownership-b` e uma no `qa-ownership-c`. Os arquivos são `aaaaaaaa-0000-4000-8000-00000000000{1..5}`, com URL fictícia no host do bucket (o objeto não existe).
- Nada foi enviado ao S3 nem à Stripe, e nenhuma migration foi aplicada.
