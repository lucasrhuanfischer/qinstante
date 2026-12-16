# Relatório de testes — Curtidas nas fotos da galeria do convidado

- **Modo:** `/test` autônomo dentro do `/cycle`, 2026-12-15 e 16. Branch `claude/cool-cannon-glq55u` (fora do padrão
  `<project>/<type>/<title>`, pendência já registrada pelo `/review`). Nada foi commitado nem adicionado ao índice.
- A skill `humanizer` não está instalada nesta máquina; os cortes de estilo foram feitos à mão.
- A CLI `agent-browser` não está instalada. A passada no browser foi feita com Playwright (Chromium em
  `/opt/pw-browsers`), em scripts sequenciais, uma página por vez.
- **Resultado:** nenhum defeito de produção encontrado. Todos os 11 itens da lista "Verificar no `/test`" foram
  medidos; um foi derrubado a favor do produto (item 8). Ficam 🔒 o zip real com arquivos do S3 e o envio real de
  foto, que dependem do bucket.

## Cobertura

| Comando | Resultado |
|---|---|
| `pnpm --filter @qinstante/api test` | 61 suítes, 401 testes, todos passando |
| `pnpm --filter @qinstante/api test:e2e` | 33 suítes, 164 testes, todos passando (antes desta etapa: 31 suítes, 134 testes) |
| `pnpm --filter @qinstante/api lint` | 0 problemas, depois dos e2e novos |
| `pnpm --filter @qinstante/api typecheck` | sem erros, depois dos e2e novos |
| `pnpm check` (lint, typecheck e test das duas apps) | 6 tarefas ok; web lint com 0 erros e os 2 warnings antigos (`paginationTable`, `useQueryParams`) |
| `pnpm check` (build) | API ok; web falhou só por não baixar as fontes do Google pelo proxy desta máquina |
| `NODE_EXTRA_CA_CERTS=<bundle do proxy> NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1 pnpm turbo run build` | 3 tarefas ok, web compilou e gerou 16 páginas |

O build da web pelo `pnpm check` falha nesta máquina em `next/font` ("Failed to fetch `Montserrat` from Google
Fonts"), por TLS do proxy de saída. É ambiente, não código: com o certificado do proxy o mesmo build passa. O CI
não tem esse proxy.

### Instabilidade no e2e (fora do diff)

Em 2 de 15 execuções completas do `test:e2e`, 4 testes de `createEvent.controller.e2e-spec.ts` falharam; nas outras
13, e isolado, a suíte passou. O arquivo não foi alterado pela feature. Não consegui reproduzir a falha com saída
detalhada para achar a causa (as duas falhas saíram em execuções em que eu só capturava o resumo). Hipótese: carga
com 33 suítes em paralelo no mesmo Postgres, agravada pelos e2e novos, que criam mais eventos e fazem 5 requisições
concorrentes. Recomendação: abrir item no backlog para investigar com `--runInBand` e log completo.

### Testes criados

Todos na faixa cara (e2e), porque o objeto de cada um é o guard, a consulta Prisma real ou a constraint do banco.
Os unitários com fakes já cobriam a regra de cada use case (conferido pelo `/review`: `likeMemory` 9,
`unlikeMemory` 8, `downloadMostLikedMemories` 6, `listMemories` +4, mapper 4).

| Arquivo | Testes | O que prova que o unitário não prova |
|---|---|---|
| `useCases/memory/likeMemory/likeMemory.controller.e2e-spec.ts` (novo, cobre curtir e descurtir) | 17 | Índice único e contador no Postgres: curtir duas vezes dá 1 linha e `like_count` 1; duas curtidas simultâneas do mesmo convidado dão 1; cinco convidados em paralelo dão 5. `JwtEventAuthGuard` no HTTP: 401 sem token, 401 com token de organizador (no `authorization` e no `event-token`), 200 depois do `endAt`, 401 depois do `availableUntil`. Status e mensagens pelo filtro: 400 anônimo, 400 própria foto, 400 flag desligada, 404 outro evento e foto oculta. Descurtir repetido não decrementa duas vezes e permite curtir de novo. |
| `useCases/memory/downloadMostLikedMemories/downloadMostLikedMemories.controller.e2e-spec.ts` (novo) | 7 | Consulta real de `listMostLiked`: entradas do zip lidas no diretório central do arquivo, `01_first.jpg`, `02_second.jpg`, `03_tie-newer.jpg`, `04_tie-older.jpg` (desempate pela mais recente), sem oculta e sem foto com zero curtidas; 27 fotos curtidas viram 25 entradas, de `01_photo-27.jpg` a `25_photo-3.jpg`. `Content-Disposition: attachment; filename="mais-curtidas.zip"`, status 200. 400 sem curtidas, 400 flag desligada, 404 outro organizador, admin baixa, 401 sem token e com token de convidado. S3 mockado como no e2e de `downloadMemories`. |
| `useCases/memory/listMemories/listMemories.controller.e2e-spec.ts` (+4) | 4 | `orderBy=likeCount` no Prisma: ordem 5, 2 (mais nova), 2, 1, 0, sem a oculta com 99; três páginas de 2 sem repetir foto; `likedByMe`/`isMine` por sessão; `false` para anônimo e organizador; `guestId` fora do JSON. |
| `useCases/memory/updateMemory/updateMemory.controller.e2e-spec.ts` (+2) | 2 | Uma curtida gravada entre a leitura e a escrita da edição sobrevive: o teste incrementa `like_count` no banco logo depois de `findCompleteById` e confere 8 (de 7) depois de ocultar por `PUT /v1/memory/:id`, e 6 (de 4) depois de ocultar e mostrar por `PUT /v1/memory/bulk`. Conferi que o teste falha: com `likeCount` de volta no `toPersistence`, os dois casos quebram (mutação desfeita em seguida). |

### Decisões de custo por use case

| Use case | Decisão |
|---|---|
| `likeMemory`, `unlikeMemory` | e2e criado: unicidade, contador concorrente e guard só existem no Postgres e no HTTP. |
| `downloadMostLikedMemories` | e2e criado: ordenação, limite de 25 e filtro de oculta estão na consulta Prisma; nomes das entradas só no zip real. |
| `listMemories` | e2e ampliado só para a ordenação real e os campos por sessão; a regra de quando consultar curtidas fica no unit. |
| `updateMemory` / `updateBulkMemory` | e2e ampliado: a corrida entre leitura e escrita só aparece com o banco. |
| `createEvent` / `updateEvent` (`likesEnabled`) | sem teste novo: o unit cobre padrão `true`, respeito a `false` e manutenção na edição. Medi pela API local que `POST /v1/event` sem o campo devolve `likesEnabled: true`. |
| `identifyEventGuest` / `lookupEventGuest` | sem teste novo: os e2e ajustados pelo `/develop` rodaram e passam (201 e 200 depois do `endAt`). |

## Verificar no `/test` (lista do `review.md`)

| # | Item | Veredito |
|---|---|---|
| 1 | Curtida pendente no chip Todas | **Confirmado.** Anônimo abre F5 ("Seja o primeiro a curtir"), toca no coração, modal "Entre para curtir"; telefone novo, nome, termo, "Participar": alerta "Pronto, QA! Você está participando.", barra "Descurtir foto" pressionada, "1 curtida", `like_count` 1 no banco, sem novo toque. Com telefone já cadastrado: "Que bom te ver de novo, QA N.!", botão "Entrar", F8 curtida (1). Com o telefone dono de F6: `PUT` 400, alerta "Você não pode curtir a sua própria foto", lista recarregada e F6 passa a mostrar o coração desabilitado e "Nenhuma curtida ainda". |
| 2 | Mesmo fluxo no chip Mais curtidas | **Confirmado.** Ordem idêntica antes e depois da identificação; F6 continua com o coração habilitado, e um novo toque dá outro 400 com o mesmo alerta e a curtida volta. Depois de trocar para Todas e voltar, F6 aparece desabilitada. |
| 3 | Reversão isolada | **Confirmado.** O modo offline do Chromium não bloqueia `localhost`, então simulei com interceptação: curtida em F1 atrasada 2,5 s e a de F2 abortada. F2 voltou para "1 curtida" com o alerta "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."; F1 terminou curtida (4 na tela e no banco). |
| 4 | e2e de identificação depois do `endAt` | **Confirmado.** `identifyEventGuest` 201 e `lookupEventGuest` 200 na suíte completa. |
| 5 | Rotas novas no HTTP | **Confirmado** pelos e2e novos (ver tabela). Pela UI, o botão chama `POST .../most-liked/download`; sem S3 configurado a API responde 400 "Nenhum arquivo encontrado para download" e a tela mostra esse alerta. O zip com arquivos reais é 🔒. |
| 6 | Ocultar preserva `like_count` | **Confirmado.** e2e com corrida simulada e, na UI do painel, ocultar e mostrar F1 pela foto aberta (`PUT /v1/memory/bulk`): `hidden` t e depois f, `like_count` 4 nas duas leituras, 4 linhas em `memory_like`. |
| 7 | Concorrência no Postgres | **Confirmado.** 5 convidados em paralelo: `like_count` 5 e 5 linhas; mesmo convidado duas vezes em paralelo: 1 e 1. |
| 8 | Modais sobrepostos e `Esc` | **Derrubado, a favor do produto.** O modal "Entre para curtir" abre por cima da foto (wrap do antd com `z-index` 1000, depois no DOM), legível nos dois temas. O `Esc` fecha **só** o modal de identificação; a foto continua aberta. O handoff dizia que fecharia os dois. |
| 9 | Toque duplo | **Confirmado.** Toque simples: não curte. Dois toques a 450 ms: não curte. Dois toques a 60 px: não curte. Dois toques a 100 ms e 5 px: curte (1 → 2), coração grande no overlay. Toque duplo em foto curtida: continua 2. Dois toques no "Baixar" da Polaroid: não curte (só disparou o download duas vezes). Zoom do navegador: 🔒, não reproduzível no Chromium headless. |
| 10 | Painel | **Confirmado.** Pílulas em 7 tiles; alternância com `aria-pressed`, "Mais curtidas" pede `orderBy=likeCount` e ordena 4, 2, 2, 2, 1, 1, 1; foto aberta com "4 curtidas" e coração estático, nenhum botão de curtir; "Baixar mais curtidas" habilitado no evento com curtidas, desabilitado no evento sem curtidas com tooltip "Ainda não há fotos curtidas" ao passar o mouse no `<span>`; switch "Curtidas" no editar; flag desligada some com alternância, pílulas e botão no painel e com chip, pílulas e barra na galeria. |
| 11 | Visual | **Confirmado.** Claro e escuro, 375 px e 1366 px nas duas frentes; `prefers-reduced-motion: reduce` deixa `animation-name: none` no coração do botão (normal: `like-pop`) e o coração grande com opacidade 0. |

## Critérios de aceite

| Critério | Status | Meio |
|---|---|---|
| Curtida pelo convidado identificado | ✅ | e2e, browser |
| Curtida pendente depois da identificação | ✅ | browser |
| Foto própria | ✅ (envio real de foto 🔒) | e2e, browser com foto inserida no banco com `guest_id` |
| Contagem visível para todos | ✅ | browser |
| Chip "Mais curtidas" | ✅ | e2e (ordem e paginação), browser (congelado por 65 s, sem nenhuma requisição de lista; ordem nova ao trocar de chip) |
| Recarregamento no chip Todas | ✅ | browser: `like_count` alterado no banco, após 65 s uma requisição e a pílula de F8 passou de 1 para 2 |
| Desfazer só a curtida que falhou | ✅ | browser com interceptação |
| Toque duplo | ✅ (zoom 🔒) | browser com toque emulado |
| Identificação até o fim do acesso | ✅ (envio de foto bloqueado depois do fim: 🔒, não medido nesta rodada e fora do diff) | e2e de identificação, curtida e desafio (403 depois do fim em `findCurrentChallenge`) |
| Foto oculta | ✅ | e2e, browser (404 "Foto não encontrada" em `PUT` direto; F1 some de Todas e de Mais curtidas) |
| Painel do organizador | ✅ | browser, e2e (401 do token de organizador) |
| Baixar mais curtidas | ✅ API com S3 mockado; 🔒 zip com arquivos reais | e2e, browser (botão, estado desabilitado, tooltip, chamada) |
| Flag de curtidas no evento | ✅ | browser (desligar, conferir as duas frentes, `PUT` 400, religar com números de volta), `POST /v1/event` local, `DEFAULT false` no banco, onboarding sem o campo (leitura do `criar-evento/page.tsx`) |
| Isolamento entre eventos e dados pessoais | ✅ | e2e |
| Estados de carregamento, vazio e erro | ✅ | browser |
| Tema, celular e movimento | ✅ | browser |
| Telão | ✅ | browser: nenhuma pílula nem texto de curtida em `apresentar` |

## Evidências do browser

Os prints ficaram em `test/e2e/` (descartados pelo `.gitignore`); o texto abaixo é a prova.

**Galeria do convidado, 375 px, claro, anônimo.** Chips "Todas" (pressionado) e "Mais curtidas"; sem "Desafios"
(desligado no evento) e sem "Minhas" antes da identificação. Tiles em Todas: F8, F7 (1), F6, F5, F4 (2), F3 (2),
F2 (1), F1 (3); fotos com zero curtidas sem pílula. "Mais curtidas": F1 (3), F4 (2), F3 (2), F7 (1), F2 (1), F8, F6,
F5, isto é, empate resolvido pela mais recente. Pílula `bg-matte-black/70` com texto `rgb(250,250,250)` legível sobre
fotos claras (amarela) e escuras.

**Depois da identificação.** Chip "Minhas" aparece. Corações vermelhos só nas fotos curtidas pela sessão (F5, F7, F8).
O chip "Minhas" sem fotos mostra "0 fotos suas" e "Você ainda não enviou fotos".

**Escuro, 375 px.** Classe `dark` no `<html>`, persistente depois de recarregar e em contexto novo. Chip ativo
`rgb(203,161,53)` com texto `rgb(28,27,25)`; inativo `rgb(37,37,35)` com texto `rgb(250,250,250)`. Modal "Entre para
curtir" com fundo `rgb(28,27,25)` e título `rgb(226,232,240)`. Barra de curtida legível sobre o fundo escuro do modal
nos dois temas.

**Desktop, 1366 px.** Galeria e foto aberta funcionam; duplo clique de mouse na foto já curtida não descurte.

**Painel, 375 px e 1366 px, claro e escuro.** Botão de download só com ícone no celular e com o texto "Baixar mais
curtidas" no desktop; alternância escura com ativo `rgb(203,161,53)` e inativo `rgb(37,37,35)`. Switch "Curtidas"
ligado com a descrição "Os convidados curtem as fotos da galeria e veem as mais curtidas primeiro."; desligado,
mostra o aviso do critério.

**Carregamento e erro.** Com a listagem atrasada 3 s, o cabeçalho mostra "Carregando fotos…". Com a listagem
respondendo 500 ao trocar de chip, a tela mantém a última lista carregada, sem mensagem de erro; é o comportamento
do `useInfiniteMemoryQuery` que já existia, anotado como observação.

### Observações (não bloqueiam)

- 🟢 Falha da listagem ao trocar de chip mantém a lista anterior sem aviso (comportamento anterior à feature).
- 🟢 Os botões de ação da foto aberta no painel (apagar, baixar, ocultar, apresentar) não têm `aria-label`; o novo
  "Baixar mais curtidas" tem. Anterior à feature.
- 🟢 Instabilidade intermitente do e2e de `createEvent` descrita acima.

## Ambiente

- **Postgres 16** em cluster próprio em `/var/tmp`, porta 5438, sem Docker. Os e2e usaram o setup do Jest
  (`prisma db push` num schema `test_<uuid>` apagado no teardown). Para o browser, `prisma db push` no schema
  `public` desse cluster. O cluster foi parado e o diretório apagado no fim.
- **`apps/api/.env` e `apps/web/.env.local`** não existiam. Criei os dois com valores de dev gerados na hora (segredos
  de JWT aleatórios, S3, Stripe e e-mail vazios) e apaguei no fim.
- **API** com `node dist/src/main.js` (build do `pnpm turbo run build`), porta 4000. **Web** com `next start`, porta
  3000. Um servidor estático temporário na porta 8089 foi usado e descartado: o `next/image` não carrega imagem de
  `localhost`, então as fotos de teste viraram `data:` URLs de imagens geradas (blocos coloridos com "F1" a "F8").
- Nenhum serviço do usuário estava nas portas; nada foi reaproveitado. No fim, `lsof` nas portas 3000, 4000, 5438 e
  8089 saiu vazio. Processos encerrados por PID.
- Scripts de Playwright, imagens e seed ficaram fora do repo e foram apagados.

## Dados de QA criados (todos no banco local já apagado)

- Conta `qa-guest-photo-likes@example.com`. A senha ficou num `.claude/dev-credentials.local.md` temporário,
  apagado junto com o banco.
- Eventos `qa-guest-photo-likes` (8 fotos, 3 convidados de QA com curtidas), `qa-guest-photo-likes-vazio` (1 foto sem
  curtidas) e `qa-guest-photo-likes-novo` (criado pela API para conferir o padrão da flag).
- Convidados "QA Convidado B/C/D" e "QA Convidada Nova", telefones fictícios `119000000xx` e `11977770001`.
- Nada foi enviado ao S3 nem à Stripe.

## Lacunas

| Lacuna (handoff/review) | Veredito |
|---|---|
| E2E de `likeMemory`/`unlikeMemory` | fechada aqui |
| E2E de `downloadMostLikedMemories` | fechada aqui |
| Casos novos de `listMemories` no e2e | fechada aqui |
| `updateMemory` preservando o contador no HTTP | fechada aqui (também pela rota em lote) |
| e2e de identificação ajustados e não executados | fechada aqui |
| Web sem suíte | fora de escopo; coberta pela passada no browser |
| Zip com arquivos reais do S3 | continua aberta (🔒, depende do bucket) |
| Envio real de foto e foto própria enviada pela câmera | continua aberta (🔒, depende do S3); foto própria validada com registro inserido no banco |
| Zoom do navegador durante o toque duplo | continua aberta (🔒, não reproduzível em headless) |
| Envio de foto bloqueado depois do `endAt` | continua aberta; rota fora do diff, não medida nesta rodada |

## Estado de dev alterado

Nenhum. O banco foi temporário e apagado; os `.env` criados foram removidos. No working tree ficam só os quatro
arquivos de e2e (dois novos, dois ampliados) e os artefatos desta pasta.
