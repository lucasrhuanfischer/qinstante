# Relatório de teste — guest-challenges-ranking

`/test` autônomo em 2026-12-10, no worktree `/home/user/qinstante-guest`, branch
`api/feat/guest-challenges-ranking` (código já commitado e pushado; nada commitado aqui).

## Veredito

**Bloqueado por dois defeitos de produção de severidade média**, nenhum de segurança nem de dado:

1. A página Desafios não tem entrada no painel para o evento em destaque nem na tabela de eventos. O
   organizador com um único evento, que é o caso mais comum, só chega lá digitando a URL.
2. Duplo clique em "Pular" dispara duas requisições, e dois toques a cerca de 120 ms pulam dois desafios
   diferentes quando a API responde rápido.

O resto do comportamento medido bate com o plano: regra de pontos, desempate, posse, ranking sem dado
pessoal, telefone só no pódio, janela do evento, flag e semente. Há ainda três defeitos baixos (🟢) e duas
observações que não bloqueiam.

## Gates

| Comando | Resultado |
|---|---|
| `pnpm --filter @qinstante/api test` | 54 suítes, 333 testes, todos passando |
| `pnpm --filter @qinstante/api test:e2e` (antes do teste novo) | 29 suítes, 114 testes, todos passando |
| `pnpm --filter @qinstante/api test:e2e` (com o teste novo) | 29 suítes, 116 testes, todos passando |
| `pnpm --filter @qinstante/api typecheck` (depois do teste novo) | ok |
| `pnpm exec eslint` no `updateEvent.controller.e2e-spec.ts` | ok |
| `pnpm check` (sem `--force`) | ok: lint (Web com os 2 avisos antigos de `paginationTable` e `useQueryParams`), typecheck, 333 unit, build da API e da Web |
| `pnpm --filter @qinstante/web build` + `next start` | build ok; usado para conferir o carregamento do `RankingModal` em produção |

O `pnpm check` rodou antes do teste novo; o arquivo novo passou depois por eslint, typecheck e pela suíte
e2e inteira.

## Teste criado

`apps/api/src/module/event/useCases/event/updateEvent/updateEvent.controller.e2e-spec.ts`, dois casos:

- `should turn challenges on from the multipart form and seed the default challenges only once`: o `PUT`
  multipart com `challengesEnabled="true"` liga a flag e grava os dez títulos padrão; apagar todos, mandar
  `"false"` e depois `"true"` não semeia de novo.
- `should keep challenges and the prize when the form is sent without the flag`: o `PUT` sem o campo mantém a
  flag, e um `challengePrize` no corpo não muda o prêmio gravado.

Faixa cara justificada: o que está em prova é a conversão da string `"true"`/`"false"` do multipart pelo
`ValidationPipe` e a contagem real no Postgres, inclusive das linhas apagadas. O unitário recebe o boolean já
convertido e um fake, então não alcança nenhum dos dois.

## Decisões de custo por use case

| Use case | Teste novo | Por quê |
|---|---|---|
| `updateEvent` | e2e (acima) | Lacuna aberta pelo `/review`; prova a conversão do multipart e a semente no banco |
| `createEvent` | não | e2e já cobre default ligado, dez títulos em ordem e `false` sem semente |
| `listChallenges`, `createChallenge`, `updateChallenge`, `deleteChallenge`, `updateChallengePrize` | não | Unitários cobrem posse, admin, limite, trim e prêmio nulo; o guard é o `JwtAuthGuard` de sempre. Medi a rota inteira por `curl` nesta rodada |
| `findCurrentChallenge`, `skipChallenge` | não | e2e cobre fila em paralelo, `finished`, posição do `skip`, 403 e 400 anônimo |
| `createMemory` | não | e2e com S3 mockado cobre vínculo, outro evento e não-UUID |
| `getGuestChallengeRanking`, `getOrganizerChallengeRanking` | não | e2e cobre a regra de pontos inteira, desclassificado, telefone do pódio e 404 |
| `seedDefaultChallenges` | não | unitário + os dois e2e de evento |

## Verificar no `/test` (lista do `review.md`)

1. **Foto pelo cartão pontua e a pelo botão principal não — confirmado, com o envio real 🔒.** Em 375 px, a
   prévia mostrou "Foto do desafio: Tire uma foto da noiva", igual ao título do cartão. O `FormData`
   interceptado levou `challengeId` e a parte `image`. Com a resposta da API simulada (201), apareceu
   "Desafio cumprido! +1 ponto". Pelo "Tirar uma foto", a prévia não teve a linha, o `FormData` não teve
   `challengeId` e o alerta foi "Memória salva com sucesso". Sem S3, o `POST /v1/memory` real responde 500
   "Erro ao salvar foto, tente novamente mais tarde". Inseri a `memory` da convidada de QA no banco com o
   mesmo `challenge_id`: o cartão passou para "Desafio 2 de 10" e o modal mostrou "Sua posição: 12º, com 1
   ponto.".
2. **Contraste no escuro em 375 px — confirmado.** Medi com cor composta (alfa sobre o fundo real): título do
   cartão 16,49:1, rótulo "Desafio N de M" e "Ver ranking" 4,93:1, "Pular" 8,88:1; linhas da tabela 12,58:1
   e cabeçalho 12,46:1; selo "Desclassificado" 5,28:1; "Desclassificar/Readmitir" 4,93:1; texto do
   `PopConfirm` 13,96:1; no modal, nome 16,49:1, posição 4,93:1, "Sua posição" 11,32:1, prêmio 14,54:1. O
   "Ver ranking" da galeria tem fundo `matte-black` sobre o `champagne-dark` (5,28:1) e texto 4,93:1. O
   trilho do switch desligado fica em 2,3:1 contra o fundo do cartão; no claro, o padrão do antd dá 1,8:1,
   então o escuro está mais visível que o claro. A borda do bloco do switch (1,59:1) e a das linhas da
   tabela (1,17:1) são decorativas; o conteúdo se sustenta sem elas.
3. **Duplo clique em "Pular" — derrubado.** O `dblclick` disparou dois `POST /v1/challenge/<id>/skip` com o
   mesmo id no mesmo milissegundo; nesse caso o desafio seguinte não foi pulado. Dois toques com 120 ms de
   intervalo dispararam o `POST` de um desafio e, 166 ms depois, o de outro: o segundo toque pulou o desafio
   que acabara de aparecer. Ver D2.
4. **`RankingModal` sob demanda — confirmado em produção.** No `next start`, o chunk do modal (4,2 kB, 2,0 kB
   com gzip) não veio no carregamento de `/evento/qa-challenges-api` nem de `/fotos` e chegou no primeiro
   toque em "Ver ranking", seguido de um `GET /challenge/ranking`. No `next dev` o chunk aparece no
   carregamento de `/fotos`; é artefato do modo dev. Com a página parada por 61 s depois de fechar o modal,
   nenhuma requisição saiu.
5. **Switch no `editar` — confirmado.** O evento desligado abriu com `aria-checked="false"`; o evento com
   prêmio abriu com `true`. Salvar sem mexer enviou `challengesEnabled=true` e o banco manteve a flag e o
   prêmio. O e2e novo cobre o mesmo caso.
6. **Flag desligada no meio da festa — confirmado como a decisão (b) descreve.** Desliguei pelo `editar`.
   Com navegação interna para a galeria, "Ver ranking" continuou e o modal mostrou "Os desafios estão
   desligados.". Ao voltar para a tela de envio, o cartão sumiu. Ao recarregar, a galeria deixou de mostrar
   o botão. O projeto usa `refetchOnWindowFocus: false`, então quem fica parado na tela de envio continua
   vendo o cartão até sair dela.
7. **Tabela do organizador em 375 px — confirmado.** `.ant-table-content` com `scrollWidth` 560 e
   `clientWidth` 311 e `overflow-x: auto`; a página ficou com `scrollWidth` 375, sem estouro.
8. **Convidado anônimo — confirmado.** Com a flag ligada, "Participar" aparece, sem cartão nem "Ver
   ranking". Com a flag desligada, nenhum dos três aparece, também na galeria.
9. **Fluxos 1 a 13 do plano:** ver a tabela de critérios. Os fluxos 1, 2, 3, 6, 7, 8, 10, 11, 12 e 13 foram
   percorridos no browser; 4, 5 e 9 por `curl` e SQL, com o resultado conferido no browser.

## Critérios de aceite

| # | Critério | Status | Meio |
|---|---|---|---|
| 1 | Evento novo nasce ligado e com dez desafios | PASS | browser (cadastrar como admin; `POST` com `challengesEnabled=true`, 201, 10 linhas), `curl`, e2e |
| 2 | Evento antigo desligado liga pela edição | PASS | browser (`editar`, switch `false` → `true`, 200, 10 desafios) |
| 3 | Semente só na primeira vez | PASS | browser + SQL (apaguei os 10, desliguei, liguei: 0 ativos, 10 no total) e e2e novo |
| 4 | Onboarding: switch, prévia e revisão | PASS | browser escuro 375 (switch `true`, o cartão da prévia some e volta, revisão "Desafios Ligados"); o envio final não foi feito (Stripe) |
| 5 | Salvar sem mexer preserva flag e prêmio | PASS | browser + e2e novo |
| 6 | Título de 3 a 120 com trim | PASS | `curl` (2, 121, só espaços e "  ab  " → 400 com a frase; 3 e 120 → 201); browser (o Yup barra "ab" e o selo mostra a frase ao toque) |
| 7 | Teto de 50 desafios | PASS na API, UI não coberta | `curl` (51º → 400 "Cada evento pode ter no máximo 50 desafios."); o botão desabilitado em 50 não foi aberto no browser |
| 8 | Prêmio vazio vira nulo, teto de 280 | PASS | `curl` (`""`, `null`, só espaços e ausente → `null`; 280 → 200; 281 → 400); browser salvou e exibiu o prêmio |
| 9 | Posse: dono, outro organizador, admin, anônimo | PASS | `curl` (404 "Evento não encontrado" para outro organizador em listar, criar, remover, prêmio e ranking; admin 200; sem token 401; desafio de outro evento 404 "Desafio não encontrado") |
| 10 | Página Desafios acessível pela navegação | **FALHOU** | browser (D1) |
| 11 | Anônimo vê "Participar" só com a flag ligada | PASS | browser + `curl` |
| 12 | Desafios um por vez, ordem própria, sem duplicar | PASS | browser ("Desafio 1 de 10"); `curl` (5 convidados com os três primeiros diferentes; duas visitas em paralelo → 10 linhas, 10 desafios, 10 posições) |
| 13 | Pular vai para o fim; erros por estado | PASS | `curl` + SQL (os dois pulados foram para as posições 10 e 11; anônimo 400, antes do início 400, depois do fim 403, desafio inexistente ou de outro evento 404) |
| 14 | Duplo clique em "Pular" | **FALHOU** | browser (D2) |
| 15 | Foto pelo cartão leva o desafio, botão principal não | PASS | browser com resposta simulada |
| 16 | `challengeId` inválido ou de outro evento | PASS | `curl` (não-UUID → 400 `["desafio informado não é válido"]`); e2e (outro evento → 201 sem vínculo) |
| 17 | Um ponto por desafio, só com foto visível | PASS | SQL + `curl` (fotos repetidas no mesmo desafio contam uma vez; com 1 visível, 1 oculta e 1 apagada, o convidado fica com 1; remover o desafio tirou o ponto; foto anônima não conta; ocultar derrubou 3 → 2 e `completed` 2, reexibir voltou a 3) |
| 18 | Empate por quem fechou antes | PASS | SQL + `curl` (dois convidados com 2 pontos; quem fechou 2 min antes ficou em 2º) |
| 19 | Ranking do convidado sem dado pessoal | PASS | browser + `curl` (top 10 no formato "Ana C."; 11º e 12º veem a própria posição; sem ponto, "Você ainda não pontuou."; chaves só `position`, `name`, `points`) |
| 20 | Ranking do organizador: telefone no pódio, desclassificar | PASS | browser + `curl` (telefone formatado só nos três primeiros; anonimizar o 3º zerou o telefone dele; desclassificar o 2º levou o 4º ao pódio, com telefone, e o desclassificado ao fim da tabela com o selo; "Readmitir" devolveu) |
| 21 | Antes do início o cartão avisa a data | PASS | browser escuro ("Os desafios começam em 12 de dezembro de 2026.") |
| 22 | Depois do fim só resta o ranking final | PASS | browser (redireciona para `/fotos`; modal "Ranking final" com o prêmio e a lista); `curl` (identificar → 403) |
| 23 | Ranking final não convida o anônimo | **FALHOU** (🟢) | browser (D3) |
| 24 | Flag desligada no meio da festa | PASS | browser (item 6 acima) + `curl` (o organizador ainda vê 3/2/2 pontos) |
| 25 | Modal sob demanda, sem polling | PASS | browser em `next start` + 61 s parado |
| 26 | Escuro e 375 px | PASS | medição de contraste e de largura (itens 2 e 7 acima) |
| 27 | Envio real com S3 | 🔒 não verificado | sem bucket de dev; o e2e com S3 mockado cobre o vínculo |

## Defeitos

### D1 🟡 — Página Desafios sem entrada no painel para o evento em destaque e na tabela de eventos

O atalho "Desafios" existe só no menu do `EventCard` em modo lista, usado em "Outros eventos" da home
`/painel`. O cartão "Próximo evento" (`EventCard` com `detailed`) tem só os ícones de QR code e de editar. A
tabela de `/painel/eventos` (`EventsTable`) oferece "Editar, Fotos, Acessos, Excluir", sem "Desafios", e o
`editar` também não leva à página. O organizador com um único evento não acha a página, e é nela que ficam o
prêmio, a lista e o ranking com o telefone do pódio para entregar o prêmio. O `/review` registrou o modo
`detailed` sem atalho como decisão (c), contando com o menu da tabela de eventos, mas a tabela usa outro
componente.

- Repro: entrar como `qa-challenges@example.com`. Em `/painel`, o cartão "QA challenges API" mostra só os
  ícones de QR e de editar. Em `/painel/eventos`, o menu "⋮" da linha mostra "Editar, Fotos, Acessos,
  Excluir". Só o menu de "Outros eventos", na home, tem "Desafios".
- Correção sugerida: acrescentar a ação "Desafios" (`TrophyOutlined`, rota
  `/painel/eventos/${event.id}/desafios`) ao `actionsForConfirmedStatus`, e ao menu de pagamento pendente,
  em `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventsTable/index.tsx`, e um
  terceiro ícone com `TrophyOutlined` no modo `detailed` do `EventCard`.

### D2 🟡 — "Pular" aceita o segundo clique

O `ChallengeCard` usa `skipMutation.isPending` para barrar o segundo clique, mas o estado só chega na
renderização seguinte. Dois cliques no mesmo ciclo disparam dois `POST` com o mesmo id, o que é inofensivo,
porque a API move o mesmo desafio para o fim. O caso que importa é outro: com a API local respondendo em
menos de 120 ms, o botão volta a ficar habilitado antes do segundo toque, e esse toque pula o desafio que
acabou de aparecer. Nada se perde, porque o pulado vai para o fim da fila, mas o convidado pula um desafio
que não leu. No celular, com rede lenta, o botão tende a continuar desabilitado; num wi-fi bom, o caso
aparece.

- Repro: convidado identificado, em 375 px. Clicar duas vezes em "Pular" com 120 ms de intervalo. A aba de
  rede mostra dois `POST /v1/challenge/<id>/skip` com ids diferentes.
- Correção sugerida: trava síncrona com `useRef` em `handleSkip` (marca antes do `mutate`, libera no
  `onSettled`), mais um intervalo mínimo de uns 500 ms depois da troca de desafio antes de aceitar outro
  toque.

### D3 🟢 — Ranking final convida o anônimo a se identificar

No evento encerrado, o anônimo abre "Ranking final" e lê "Informe seu nome e telefone na tela de envio para
participar.". Só que, depois do fim, a identificação responde 403 e a tela de envio redireciona para
`/fotos`.

- Repro: abrir o link de convidado de `qa-challenges-encerrado` numa janela nova e tocar em "Ver ranking".
- Correção sugerida: no `RankingModal`, mostrar a frase só quando `ranking.state !== 'finished'`.

### D4 🟢 — Campo do prêmio com uma linha só

O `ChallengePrizeForm` passa `rows={3}`, mas o `TextArea` compartilhado aplica `h-11`. O campo mede 44 px em
375 px e em 1280 px, e o texto do prêmio aparece cortado na segunda linha. Um prêmio de 280 caracteres exige
rolar dentro do campo.

- Correção sugerida: `className="h-auto"` (ou `min-h-24`) no `HookFormTextArea` do prêmio.

### D5 🟢 — Contador "10 de 50" quebra em três linhas a 375 px

O `subTitle` do `Container` da lista fica espremido ao lado do título e da descrição e vira "10 / de / 50". É
cosmético; um `whitespace-nowrap` no contador resolve.

## Observações que não bloqueiam

- **Tema claro, dourado sobre branco:** o rótulo "Desafio N de M", o "Ver ranking" e a posição no modal usam
  `text-soft-gold` sobre `snow-white`/branco, com 2,32:1 e 2,42:1, abaixo do AA para texto pequeno. É o
  token da marca usado no resto do produto (breadcrumb, links), então a decisão é de design, não desta
  feature.
- **"Desafio cumprido! +1 ponto" é otimista:** o alerta depende de o envio ter levado `challengeId`, não de
  confirmação da API (a resposta não expõe o vínculo). Se o organizador desligar a flag, ou o evento passar
  do `endAt`, com o convidado parado na tela, a foto salva sem vínculo e o alerta promete o ponto. Não medi
  isso no browser; a conclusão vem da leitura do `(pages)/page.tsx` e do `resolveChallengeId`.
- O erro do Yup aparece no selo "!" do campo e só abre ao toque. É o padrão do `ErrorBadge` do repositório.
- Criar evento como organizador comum dá 500 neste ambiente porque a chave da Stripe do `.env` é fictícia.
  Por isso o evento do fluxo 1 foi criado pelo admin com "Evento de teste".

## Evidências no browser

Usei Playwright direto, porque o `agent-browser` não está instalado: Chromium com câmera falsa
(`--use-fake-device-for-media-stream`, imagem sintética), fuso `America/Sao_Paulo` e comandos em sequência. O
tema foi definido pelo `theme-store` no `localStorage`, e o `html` recebeu a classe `dark` nas passadas
escuras.

- **Painel, 375 px, claro:** `cadastrar` com o switch ligado e o texto explicativo visível. Página Desafios
  com "10 de 50", a lista dos dez títulos e a tabela com 12 participantes, com telefone só nos três
  primeiros. Criar com "ab" manteve o modal aberto e o selo mostrou "O desafio deve ter de 3 a 120
  caracteres.". Criar, editar (o modal veio preenchido) e remover pelo `PopConfirm` "Remover este desafio? Os
  pontos dele deixam de contar." funcionaram, e salvar o prêmio mostrou o alerta "Prêmio salvo".
- **Painel, 375 px, escuro:** `editar` do evento desligado com o switch visível; `PopConfirm` "Desclassificar
  este convidado? Ele sai do ranking dos convidados."; alerta "Convidado desclassificado"; "Readmitir este
  convidado no ranking?".
- **Painel, 1280 px, claro e escuro:** página Desafios sem estouro, contador numa linha e a tabela com as
  cinco colunas visíveis.
- **Convidado, 375 px, claro:** anônimo com "Participar"; identificação pelo modal "Participar"; cartão
  "Desafio 1 de 10"; modal do ranking com o prêmio, o top 10 e "Você ainda não pontuou.".
- **Convidado, 375 px e 1280 px escuro, 1280 px claro:** cartão "Desafio 2 de 10 / Tire uma foto do noivo";
  modal com "Sua posição: 12º, com 1 ponto."; galeria com "22 fotos" e "Ver ranking".
- **Outros estados:** evento futuro com "Os desafios começam em 12 de dezembro de 2026."; evento com a flag
  ligada e nenhum desafio com "Nenhum desafio por enquanto."; evento encerrado com "Ranking final".

Os prints estão em `docs/features/guest-challenges-ranking/test/e2e/` (`01-…` a `35-…`), que o `.gitignore`
deixa fora do git. Nenhum print mostra pessoa real: as fotos do banco apontam para o logo em
`/images/shared/qinstante-192.png`.

## Ambiente

- Postgres local :5438 do worktree (banco `qinstante_guest`), já de pé; não subi nem derrubei.
- Subi a API na 4100 (`pnpm dev`) e a Web na 3100 (`next dev -p 3100`, depois `next start -p 3100` para a
  conferência de produção), e derrubei todas pelo grupo de processo. O `pnpm check` apagou o `dist` da API no
  meio do teste e derrubou o `nest --watch`; subi a API de novo só para dois `curl` e a derrubei em seguida.
- Na conferência final, o `lsof` voltou vazio em 3100, 4100, 3000 e 4000, e o `pgrep` não achou nenhum
  `next dev`, `next start`, `next-server` ou `nest start`.

## Lacunas herdadas

| Lacuna | Veredito |
|---|---|
| e2e do CRUD do organizador e do prêmio | Continua aberta por decisão do plano. Esta rodada mediu as rotas por `curl` (posse, admin, trim, teto, prêmio), mas isso não fica no CI |
| `updateEvent` ligando a flag e semeando só no unitário | Fechada aqui com o e2e novo |
| `UpdateMemoryDTO` sem `challengeId` | Continua aberta, baixa. O e2e do ranking prova que o `PUT` mantém o vínculo |
| Web sem suíte | Fora de escopo; coberta por esta passada |
| Envio real com S3 | Continua 🔒 até haver bucket de dev |

## Dados de QA e estado de dev alterado

Tudo fica no banco local `qinstante_guest`. A conta de QA usou uma senha descartável que não foi registrada
em nenhum arquivo; as contas do seed foram usadas sem registrar senha.

- Conta `qa-challenges@example.com` (organizador comum).
- Eventos `qa-challenges` (dono admin, criado pelo formulário), `qa-challenges-api`, `qa-challenges-futuro`
  (com 50 desafios), `qa-challenges-desligado` (desafios removidos, flag ligada) e `qa-challenges-encerrado`
  (datas recuadas por SQL, prêmio próprio).
- 18 convidados com nome terminando em "QA Challenges", telefones fictícios na faixa `11 90000-01xx`, e as
  filas de desafio de cada um.
- 25 `memory` com `description = 'qa-challenges'`, inseridas por SQL, e 28 `file` com
  `name = 'qa-challenges.jpg'`.
- Nada no S3. Nenhuma sessão na Stripe: as tentativas do organizador comum falharam na autenticação antes de
  criar sessão.
- O evento `qa-challenges-api` terminou com a flag ligada.

Limpeza:

```sql
BEGIN;
CREATE TEMP TABLE qa_ev AS SELECT id FROM event WHERE slug LIKE 'qa-challenges%';
DELETE FROM memory WHERE event_id IN (SELECT id FROM qa_ev);
DELETE FROM file WHERE name = 'qa-challenges.jpg';
DELETE FROM guest_challenge_queue WHERE guest_id IN (SELECT id FROM event_guest WHERE event_id IN (SELECT id FROM qa_ev));
DELETE FROM event_guest WHERE event_id IN (SELECT id FROM qa_ev);
DELETE FROM challenge WHERE event_id IN (SELECT id FROM qa_ev);
DELETE FROM event_access WHERE event_id IN (SELECT id FROM qa_ev);
DELETE FROM event_config WHERE event_id IN (SELECT id FROM qa_ev);
DELETE FROM event WHERE id IN (SELECT id FROM qa_ev);
DELETE FROM "user" WHERE email = 'qa-challenges@example.com';
COMMIT;
```

Rodei o script dentro de uma transação com `ROLLBACK`. Ele removeria 5 eventos, 94 desafios, 18 convidados,
131 linhas de fila, 25 memórias, 28 arquivos e 1 usuário.

## Roteiro manual que falta

- Com bucket S3 de dev: tirar a foto pelo cartão e conferir "Desafio cumprido! +1 ponto", o cartão avançando
  e o ranking somando o ponto sem recarregar.
- Depois de corrigir D1 e D2: entrar no painel com um único evento e chegar à página Desafios pelo cartão de
  destaque e pela tabela; tocar duas vezes em "Pular" e conferir que sai uma requisição só na aba de rede.
- Em 375 px, com 50 desafios, conferir o botão "Adicionar desafio" desabilitado.

## Reteste depois das correções

As cinco correções foram feitas no orquestrador, no mesmo dia, e conferidas com Playwright contra a API na 4100 e
a Web na 3100, no banco `qinstante_guest`.

| Defeito | Correção | Medição |
|---|---|---|
| D1 | Ação "Desafios" no menu da `EventsTable` (sempre que o menu mostra as outras ações) e ícone de troféu no `EventCard` em modo `detailed` | No `/painel`, o troféu do cartão "Próximo evento" levou a `/painel/eventos/<id>/desafios`. Na tabela de `/painel/eventos`, o menu da linha mostrou "Editar, Fotos, Acessos, Desafios, Excluir" em 375 px e em 1280 px, e "Desafios" abriu a página |
| D2 | Trava síncrona com `useRef` no `handleSkip`, liberada no `onSettled`, e 500 ms mínimos depois que um desafio aparece | Dois toques com 120 ms de intervalo: 1 `POST .../skip`. `dblclick`: 1 `POST`. Clique simples depois da espera: 1 `POST` |
| D3 | A frase "Informe seu nome e telefone…" só aparece quando o ranking não está `finished` | Anônimo no evento encerrado: título "Ranking final" presente, frase ausente |
| D4 | `className="h-auto min-h-24"` no campo do prêmio | O campo mede 97 px em 375 px |
| D5 | Contador da lista dentro de um `span` com `whitespace-nowrap` | "10 de 50" numa linha só, com 18 px de altura, em 375 px |

Gates depois das correções: lint da Web sem erro (os 2 avisos antigos seguem), typecheck da Web ok e `pnpm check`
ok. A API e a Web subidas para o reteste foram derrubadas pelo PID; as portas 3100 e 4100 ficaram livres.

Com isso, os critérios 10, 14 e 23 passam. O critério 7 segue coberto só na API e o 27 segue 🔒 por falta de
bucket S3 de dev.
