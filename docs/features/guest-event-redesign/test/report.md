# Relatório de testes — Novo layout da experiência do convidado

Data: 2026-12-11. Branch: `api/feat/guest-event-redesign` (worktree `qinstante-guest`, commits da feature já feitos; os artefatos de `docs/features/guest-event-redesign/` ainda não estão commitados).

## Veredito

**Bloqueado.** A API está correta e todos os gates passam, mas a galeria do convidado não carrega além das 12 fotos mais recentes nos celulares atuais (375×812, 390×844, 430×932): a página não tem altura para rolar e a rolagem infinita nunca dispara. Num evento com 59 fotos, o convidado vê 12. Há ainda dois defeitos 🟡 (foco da folha do ranking e câmera acionada duas vezes) e quatro nits.

A regra do usuário foi medida e vale: o convidado não vê contagem de convidados nem de participantes em tela nenhuma (início, galeria nos três filtros, folha do ranking, anônimo, identificado, desclassificado, encerrado) nem em resposta de rota do convidado. "Convidados identificados" só aparece no painel, para o dono e o admin.

## Gates

| Comando | Resultado |
|---------|-----------|
| `pnpm --filter @qinstante/api test:e2e` | 30 suítes, 129 testes, todos passando (schema `test_<uuid>` temporário no Postgres :5438) |
| `NODE_EXTRA_CA_CERTS=… NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1 pnpm check` | exit 0. Lint: API 0 problemas, Web 0 erros e 2 avisos antigos (`paginationTable`, `useQueryParams`). Typecheck das duas apps ok. Jest unit: 56 suítes, 349 testes passando. Build da API e da Web ok. Turbo sem cache (0 cached) |

Não usei `--force`: o turbo não tinha cache para esta árvore.

## Testes criados e decisões de custo

Nenhum teste novo. Cada use case tocado já tinha a cobertura que o comportamento pede:

| Use case | O que já cobria |
|----------|-----------------|
| `listMemories` | unit: `fromChallenge` com `hidden: false`, `mine` com e sem `guestId`, anônimo → `GuestNotIdentified`, organizador ignora `mine`. e2e: `where` real do Prisma, `whitelist` descartando `guestId` da query, filtros combinados, 400 para anônimo |
| `getGuestChallengeRanking` + `pointsToPodium` | unit da função pura com pódio incompleto, 1º/2º/3º, 12º, sem pontos e empate no desempate; e2e com 4 pontuando |
| `countEventGuests` | unit: dono, outro organizador, inexistente, admin. e2e: guard montado (401 com `event-token`), soft delete do `count`, desclassificado e anonimizado contados |

Os defeitos achados estão na Web, que não tem suíte; a cobertura deles é a passada no navegador abaixo.

## Verificação da API contra o ambiente local (`node` + `fetch` na API :4100)

| Verificação | Resultado |
|-------------|-----------|
| `mine=true&guestId=<Rafael>` com o token de Lucas | 200, `meta.total` 3, só as fotos de Lucas (2 de desafio e 1 comum) |
| `mine=true` com token anônimo | 400 `Identifique-se para ver as suas fotos` |
| `fromChallenge=true` no evento principal | 200, `meta.total` 53, todas com `challengeId`, nenhuma oculta |
| Sem filtro | `meta.total` 59 (a foto oculta fica fora) |
| `mine` + `fromChallenge` (Lucas) | 2 |
| Token do evento desligado listando o evento principal | 404 `Evento não encontrado` |
| `me` no ranking | Lucas 12º, 2 pts, `pointsToPodium` 4, `name` "Lucas M."; Bruno 4º empatado com a 3ª em 5 pts → 1; Julia 3ª → `null`; Zeca sem pontos → posição `null`, 6; Dora desclassificada → `me: null`; evento com 2 pontuando → `null` para todos; evento encerrado → `state: finished`, Tito 4º empatado → 1 |
| `GET /v1/event/<id>/guest-count` | dono 200 `{ identified: 14 }`; admin 200 14; outro organizador 404 `Evento não encontrado`; evento inexistente 404; só `event-token` 401; sem credencial 401. Banco: 15 convidados, 1 desclassificado (contado), 1 apagado (fora) |
| Chaves das respostas do convidado (`/challenge/ranking`, `/challenge/current`, `/event/guest/:id`, `/auth/sign-in-by-token`, `/memory`, `/event/slug/:slug`) | nenhuma chave de contagem de convidados ou participantes. `/challenge/current` tem `identified: true`, um booleano sobre o próprio convidado |
| `POST /v1/memory` depois do `endAt` | 403 `Esse recurso só pode ser acessado enquanto o evento estiver em andamento` |

## Verificar no `/test` (lista do `review.md`)

| # | Item | Veredito |
|---|------|----------|
| 1 | "Minhas" só traz as fotos do token | **Confirmado** (e2e e chamada direta acima) |
| 2 | Convidado não vê contagem | **Confirmado.** Texto das telas varrido por `convidad`/`participant` em todos os estados: nenhuma ocorrência. `guest-count` com `event-token` → 401 |
| 3 | Fim da página e da grade fora do dock | **Confirmado** para a sobreposição: com a grade toda carregada em 375×667, a última linha termina 26 px acima do dock; nas outras alturas a folga é de 67 a 114 px. Área segura do iPhone **🔒 não verificável** no Chromium (inset 0; o `bottom` computado é 14 px). A medição revelou o defeito D1 |
| 4 | Folha do ranking | **Derrubado em parte.** Abre pelo cartão e pelo chip; fecha no X, no véu e no Esc; trava o scroll (`body.style.overflow = hidden`, volta a vazio ao fechar); o foco volta ao gatilho; o botão de fechar não ganha anel em toque (`:focus-visible` falso); os dois chunks `RankingSheet_index_tsx_*.js` só baixam no primeiro toque e nenhum na reabertura. Mas **o foco não vai para o botão de fechar** ao abrir (D2) |
| 5 | Pódio e linha fixa | **Confirmado** para 1, 2, 3 e mais de 3 pontuando, sem pontos, desclassificado, anônimo e evento encerrado (valores na seção de evidências) |
| 6 | `challengeId` no envio | **Confirmado** com o `POST /v1/memory` interceptado: "Fotografar desafio" envia `challengeId` do desafio mostrado; "Tirar foto" depois de cancelar uma foto de desafio e "Da galeria" na galeria enviam sem. Depois do envio na galeria, a página refaz o `GET /v1/memory` (invalidação). A foto aparecer de fato na grade é **🔒** (sem S3 local) |
| 7 | Troca de filtro | **Confirmado**: durante a busca o cabeçalho mostra "Carregando fotos…" e a grade 12 esqueletos; o total acompanha o filtro; estados vazios corretos; "Desafios" some com desafios desligados; "Minhas" some para anônimo; nenhuma navegação de página |
| 8 | Depois de "Participar" | **Confirmado**: o cartão escuro some e entram "Você ainda não pontuou · Faltam 6 para o pódio" e o cartão do desafio, sem navegação |
| 9 | Capa | **Confirmado**: em 375 px com DPR 2 o `/_next/image` pede `w=750` (100vw × 2); sem foto, degradê champagne nos dois temas |
| 10 | Câmera lenta com toque duplo | **Confirmado o defeito** (D3): com o `getUserMedia` atrasado em 800 ms, dois toques em "Tirar foto" chamam a câmera duas vezes |
| 11 | Painel | **Confirmado**: "–" enquanto a rota responde (atrasada 2,5 s de propósito), depois "15 Convidados identificados" para dono e admin; em 375 px a linha quebra sem estourar a largura (`scrollWidth` ≤ largura) |

## Defeitos

### D1 🔴 Galeria presa nas 12 primeiras fotos em celulares de tela alta

`GuestPhotoGrid` usa `react-infinite-scroll-component`, que só pede a página seguinte num evento de rolagem. No celular a página pede 12 fotos (`useResponsiveLimit({ mobile: 12 })`); com o cabeçalho compacto e as células de 124 px, a página inteira cabe na tela e não há rolagem.

Repro: evento com mais de 12 fotos, convidado em `/evento/<slug>/fotos`, viewport 375×812. Rolar até o fim.

| Viewport | Altura do documento | Fotos depois de rolar | Páginas pedidas |
|----------|---------------------|-----------------------|-----------------|
| 375×812 | 812 (igual à tela) | 12 de 59 | 1 |
| 390×844 | 844 | 12 de 59 | 1 |
| 430×932 | 932 | 12 de 59 | 1 |
| 375×667 | 771 | 59 de 59 | 1 a 5 |

Mesmo efeito com "Desafios" (53 fotos). Não medi se o layout anterior já tinha o problema; pela altura dos blocos antigos ele ficava perto do limite. Correção sugerida para o `/develop`: pedir a próxima página quando o conteúdo não preenche a tela (sentinela com `IntersectionObserver` no fim da grade) ou subir o limite do celular para algo que sempre passe da altura da tela (24, por exemplo).

### D2 🟡 Foco não entra na folha do ranking

O `review.md` registra como corrigido que o foco vai para o botão de fechar ao abrir. Medido em 375 px, abrindo pelo toque e pelo Enter: durante 1,5 s depois de abrir, `document.activeElement` continua no gatilho (o cartão de posição ou o chip), atrás do véu. Na reabertura acontece o mesmo. Provável causa: o `focus()` roda quando o contêiner ainda tem `visibility: hidden` (classe `invisible` em transição), e o navegador ignora foco em elemento invisível. A devolução do foco ao fechar funciona.

Repro: convidado identificado no início, Tab até o cartão de posição, Enter; o próximo Tab sai da folha.

### D3 🟡 "Tirar foto" aciona a câmera duas vezes

Sem o `loading` do antd, nada trava o botão enquanto `isCapturing` é verdadeiro. Com `getUserMedia` levando 800 ms, dois toques em "Tirar foto" no dock geraram duas chamadas. No Android isso pode abrir dois pedidos de câmera e trocar a foto da prévia pela segunda captura. No Safari do iOS o caminho é o `input` com `capture`, não medido.

Repro: Chrome no celular com câmera lenta, dois toques rápidos em "Tirar foto".

### Nits 🟢

- **Data da capa:** sai "Quinta-feira, 10 de dezembro às 19:00". O plano pedia "…, 19:00" e o protótipo "· 19h". Legível, só diverge do protótipo.
- **"Falta N" depois do fim:** com o evento encerrado, a folha diz "Ranking final" e a linha fixa de Tito ainda diz "1 ponto · falta 1 para o pódio". Não há mais como pontuar.
- **Progresso do desafio:** "DESAFIO 3 DE 10" vem com 2 segmentos preenchidos (os cumpridos); o protótipo preenche 3. Coerente com os dados, diferente do protótipo.
- **Plural fixo no painel:** pelo código, um evento com um convidado mostra "1 Convidados identificados". Não reproduzi no navegador.

## Critérios de aceite

Checklist completo em `test/criterios-aceite.md`.

| Critério | Status | Meio |
|----------|--------|------|
| Topo com logo centralizada e ícone de tema | PASS | navegador: logo centralizada, botão de 44 px com `aria-label="Alternar tema"`, troca para `dark` e persiste depois de recarregar; diff do `ThemeToggleButton` só acrescenta a variante `icon` |
| Capa em largura total com nome e data | PASS | navegador: capa 375×240, foto clara legível sob o gradiente, degradê sem foto, `w=750` em DPR 2 |
| Descrição abaixo da capa | PASS | navegador: com e sem descrição |
| Cartão de posição | PASS | navegador: 12º "2 pontos · faltam 4 para o pódio"; 3º "5 pontos · no pódio"; 4º empatado "5 pontos · falta 1 para o pódio"; sem pontos "Faltam 6 para o pódio"; pódio incompleto "Cumpra um desafio para entrar no ranking"; desclassificado "Ranking da festa · Veja quem está no pódio" |
| Cartão "Participar" | PASS | navegador: "Desafios valendo prêmio" com prêmio, "Desafios da festa" sem; identificação pelo formulário troca os cartões sem navegação |
| Desafios desligados | PASS | navegador: início só com capa, descrição e dock; galeria com "Todas"/"Minhas", sem chip e sem selo em 2 fotos com `challengeId` |
| Cartão compacto do desafio | PASS | navegador: "DESAFIO 3 DE 10" com segmentos; 15 desafios → barra contínua; antes do início "Os desafios começam em 12 de dezembro de 2026."; encerrado → início redireciona |
| "Pular" não pula dois | PASS | navegador: duplo clique → 1 pulo; toque 42 ms depois da troca → ignorado; 5 toques → 1 pulo |
| Só "Fotografar desafio" leva o desafio | PASS | navegador + `POST` interceptado |
| Barra inferior fixa | FALHOU | navegador: posições, rótulos, links sem recarga, desabilitado com prévia aberta e folga até a grade passam; toque duplo na câmera falha (D3); área segura 🔒 |
| Enviar pela galeria | não coberto (🔒) | prévia na galeria e refetch da lista medidos; envio real depende de S3 |
| Dock depois do fim | PASS | navegador (sem dock, redireciona para `/fotos`, `padding-bottom` 32 px) + API 403 |
| Cabeçalho da galeria sem contagem | PASS | navegador: "59 fotos", "53 fotos de desafio", "3 fotos suas", "1 foto sua", chip "12º"/"4º"/"Ranking" |
| Filtros da galeria | PASS | navegador + API |
| "Minhas" não aceita outro convidado | PASS | e2e + API local |
| Selo de troféu | PASS | navegador: selo só em foto de desafio, `aria-label="Foto de desafio"` |
| Estados vazios e rolagem infinita | FALHOU | estados vazios passam; rolagem infinita falha (D1) |
| Folha do ranking | FALHOU | tudo passa exceto o foco ao abrir (D2) |
| Linha fixa na folha | PASS | navegador: "Você · Lucas M." / "2 pontos · faltam 4 para o pódio"; Julia "no pódio"; anônimo vê o convite; desclassificada sem linha |
| "Faltam N" pela API | PASS | unit + e2e + API local |
| "Convidados identificados" no painel | PASS | navegador, dono 375 px claro/escuro, admin 1280 px claro/escuro |
| Contagem protegida | PASS | e2e + API local |
| Tema, celular e desktop | PASS | navegador: em 375×812 o cartão do desafio termina em 578 px e o dock começa em 726 px, sem rolar; desktop com conteúdo de 768 px e dock de 448 px |
| Fidelidade aos protótipos | PASS | comparação lado a lado em 375 px dos sete protótipos com início, galeria e folha nos dois temas |

## Evidências e2e

Playwright com Chromium, 375×812 em DPR 2 com toque, e 1280×800; fuso `America/Sao_Paulo`; tema escuro pela chave `theme-store`. Os prints ficaram em `test/e2e/` (ignorado pelo git); o texto abaixo é a prova.

- **Início identificado, claro, 375 px:** topo de 48 px; capa de 240 px com "QA Redesign Festa" e a pílula de data; descrição em cinza; cartão "12º | Você está em 12º lugar | 2 pontos · faltam 4 para o pódio | Ranking ›" de 377 a 451 px; cartão do desafio de 461 a 578 px; dock de 726 a 798 px, 351 px de largura, fundo `rgb(28, 27, 25)`; "Tirar foto" dourado no centro. Documento com 812 px, sem rolagem. Requisições: `event/guest`, `challenge/current` e `challenge/ranking`.
- **Escuro:** fundo `matte-black`, cartões em `matte-black-contrast` com borda translúcida, quadrado de posição dourado com texto escuro, "Fotografar desafio" dourado, ícone de sol dourado no topo. Igual ao protótipo escuro.
- **Anônimo:** só o `sign-in-by-token`, sem chamar o ranking; cartão escuro com "Participar".
- **Galeria:** miniatura 52 px com a capa, "QA Redesign Festa / 59 fotos", chip "🏆 12º" com rótulo "Ranking, você está em 12º lugar", pílula ativa preta (dourada no escuro), grade de 3 colunas de ponta a ponta com 3 px de vão; 6 selos entre as 12 primeiras fotos.
- **Folha do ranking:** "Ranking / Atualizado às 21:44", botões de atualizar e fechar, cartão "PRÊMIO" escuro, pódio na ordem visual Marina C. 7 pts (2), Rafael A. 9 pts (1, borda dourada), Julia S. 5 pts (3), lista de Bruno L. (4º) a Heitor D. (10º), linha fixa "12º | Você · Lucas M. | 2 pontos · faltam 4 para o pódio". Altura 690 px em 375 px; 448 px de largura no desktop. Com Elisa (7ª), a linha dela fica em destaque com "(você)". Com 2 pontuando: só Beto C. e Ana C. no pódio. Com 1: só Ana C. Sem ninguém: "Ninguém pontuou ainda. Seja o primeiro!". Encerrado: "Ranking final", prêmio "Vale-jantar para o primeiro". Atualizar desabilita o botão e gira o ícone (`animate-spin`).
- **Painel:** bloco "Gerenciando fotos", "60 Fotos" e, na linha de baixo em 375 px, "15 Convidados identificados" com o número em dourado.

O indicador "N" do `next dev` cobre parte de "Ver fotos" nos prints sem o CSS que o esconde. É coisa do modo de desenvolvimento e não aparece em produção.

## Ambiente

- **Postgres :5438:** já estava de pé; reutilizado, banco `qinstante_guest`.
- **API :4100:** subi eu (`node dist/src/main.js`, build do `pnpm check`) e derrubei pelo grupo de processos no fim. Porta 4100 livre.
- **Web :3100:** a porta já estava ocupada por um `next dev -p 3100` iniciado às 00:23, antes desta etapa (grupo de processos 4698). Não é meu; reutilizei e **deixei rodando**. A porta 3100 continua ocupada por esse processo. Quem o subiu deve derrubá-lo.
- **Portas 3000 e 4000:** não toquei.
- **Arquivos temporários:** imagens sintéticas (gradientes, sem pessoa) em `apps/web/public/images/qa-redesign/` durante o teste, apagadas no fim. Working tree sem alteração além de `docs/features/guest-event-redesign/`.

## Estado de dev alterado (banco `qinstante_guest`)

- 6 eventos de QA do usuário seed `john.doe`, ids `7e5d0000-0000-4000-8000-00000000000{1..6}`, slugs `qa-redesign`, `qa-redesign-sem-capa`, `qa-redesign-desligado`, `qa-redesign-futuro`, `qa-redesign-encerrado`, `qa-redesign-vazio`, com `event_config` e `event_access` (ids `7e5d0a00-0000-4000-8000-00000000000{1..6}`).
- 40 desafios, 92 linhas em `file` (ids `7e5d0f…`, URLs apontando para imagens que já foram apagadas), 76 memórias, 26 convidados identificados pela API com telefones fictícios (um desclassificado e um apagado por SQL), fila de desafios gerada pelos pulos.
- Conta `qa-guest-event-redesign-other@example.com` (organizador comum, sem eventos). A senha está em `.claude/dev-credentials.local.md` do worktree (gitignored).
- Nenhuma migration aplicada. Nada enviado ao S3 nem à Stripe: os envios de foto foram interceptados no navegador.

SQL de limpeza (testado com `rollback`: remove 113 filas, 76 memórias, 26 convidados, 40 desafios, 6 acessos, 6 configs, 6 eventos, 92 arquivos e 1 usuário):

```sql
begin;
delete from public.guest_challenge_queue where guest_id in (select id from public.event_guest where event_id::text like '7e5d0000-%');
delete from public.memory where event_id::text like '7e5d0000-%';
delete from public.event_guest where event_id::text like '7e5d0000-%';
delete from public.challenge where event_id::text like '7e5d0000-%';
delete from public.event_access where event_id::text like '7e5d0000-%';
delete from public.event_config where event_id::text like '7e5d0000-%';
delete from public.event where id::text like '7e5d0000-%';
delete from public.file where id::text like '7e5d0f%';
delete from public."user" where email = 'qa-guest-event-redesign-other@example.com';
commit;
```

## Lacunas

| Lacuna (handoff/review) | Veredito |
|-------------------------|----------|
| Web sem teste automatizado | continua aberta, por desenho do repo; coberta por esta passada |
| "Minhas" para anônimo depende do `GalleryFilters` | **fechada**: anônimo não vê "Minhas" e não manda `mine` (requisições conferidas) |
| `web build` não rodado | fechada no `/review` e de novo aqui, no `pnpm check` |
| Envio real com S3 | continua aberta (🔒) |
| Área segura do iPhone | continua aberta (🔒): precisa de aparelho real |
| Safari do iOS (câmera por `input capture`) | continua aberta: não há WebKit de iOS nesta máquina |

## Cross-check

Início × galeria × folha; anônimo × identificado × desclassificado; desafios ligados × desligados; antes × durante × depois do evento; com e sem capa; claro × escuro; 375 px × 1280 px; painel do dono × admin × outro organizador (API). Fica para aparelho real: iPhone com home indicator e Safari do iOS.

A skill `humanizer` não está instalada nesta máquina; os cortes de estilo foram feitos à mão.

## Reteste depois das correções

As correções foram feitas no orquestrador em 2026-12-11 e conferidas com Playwright contra a API na 4100 e a
Web na 3100, no banco `qinstante_guest`, com os mesmos eventos de QA.

| Defeito | Correção | Medição |
|---|---|---|
| D1 | `GuestPhotoGrid` pede a próxima página sempre que o conteúdo não passa da altura da tela, sem depender de um evento de scroll | 375×812: 59 de 59 fotos, 5 páginas pedidas. 430×932: 59 de 59, 5 páginas |
| D2 | A transição de `visibility` da folha só vale no fechamento; ao abrir, a folha fica visível no mesmo quadro e aceita o foco | Abrindo pelo chip da galeria com Enter, o foco vai para "Fechar ranking"; com Esc, volta para "Ver ranking" |
| D3 | `CameraButton` ganhou uma trava síncrona (`useRef`) que ignora toques enquanto a captura anterior não termina | Com `getUserMedia` atrasado em 800 ms, dois toques em "Tirar foto" geram 1 chamada |
| Nit "falta N" no encerrado | `selfDetail` recebe o estado do evento e omite "falta N para o pódio" quando o ranking é final | Lido no código e conferido pelo typecheck; o anônimo no evento encerrado não mostra o texto. O convidado identificado no evento encerrado não foi reproduzido, porque a identificação depois do fim responde 403 |
| Nit plural no painel | "1 Convidado identificado" no singular | Lido no código |

Os nits da data da capa ("às 19:00" em vez de "· 19h") e do progresso do desafio (segmentos preenchidos
pelos desafios cumpridos) ficaram como estão: o texto é legível e o progresso segue os dados.

Gates depois das correções: lint da Web sem erro (os 2 avisos antigos), typecheck da Web ok e build da Web ok.
A API não mudou. O `next dev` da porta 3100 que tinha ficado de pé da etapa de implementação caiu com o
reinício do ambiente; a API e a Web subidas para o reteste foram derrubadas e as portas 3100 e 4100 ficaram
livres.

Com isso, os critérios "Barra inferior fixa", "Estados vazios e rolagem infinita" e "Folha do ranking" passam.
Seguem 🔒 o envio real com S3, a área segura do iPhone e a câmera no Safari do iOS.
