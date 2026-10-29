---
slug: web-seo-baseline
title: SEO base da web (indexação, metadata e dados estruturados)
task: -
spec: web-seo-baseline
branch: web/feat/seo-baseline
epic: -
updated: 2026-10-29 18:04
---

# Pipeline — SEO base da web

| etapa   | status  | quando           | artefato        | resumo (1 linha) |
|---------|---------|------------------|-----------------|------------------|
| analyze | done    | 2026-10-22 11:44 | analyze/plan.md | Plano retroativo: 8 itens já na branch e 7 deltas só em apps/web (FAQ em `<details>` com fonte única, og:url por página, canonical em /entrar e /cadastro, noindex no magic link, description da home, manifest, docs); 4 decisões registradas, nenhuma pergunta aberta |
| develop | done    | 2026-10-29 17:52 | develop/handoff.md | Segunda rodada de correção: `pb-32 sm:pb-40` no hero para o cartão da demonstração não cobrir "Ver como funciona" (16 px livres pela conta) e véu `md:` esticado (0,85 em 55%, transparente em 68%); só `Home.tsx`; `pnpm check` exit 0, CSS do build conferido, nada medido no navegador; sem commit |
| review  | done    | 2026-10-29 18:15 | review/review.md | Segunda rodada (hero): só `Home.tsx`, com `pb-32 sm:pb-40` para o cartão não cobrir "Ver como funciona" (folga de 16 px) e véu `md:` até 0,85 em 55%; CSS do build conferido; nenhum achado e nenhuma correção; `pnpm check` verde; botão, alturas, legibilidade de 768 px para cima, foto entre 640 e 767 px e rostos no desktop vão para o `/test`; plano de 1 commit `fix(web)`. As rodadas anteriores estão no mesmo arquivo |
| test    | done    | 2026-10-29 18:04 | test/report.md, test/criterios-aceite.md | Reteste 2 (hero, depois do `8edbcfa`): "Ver como funciona" tocável no centro e nos 4 cantos de 320 a 1440 px, a 16 px ou mais do cartão; altura do hero igual à prevista; parágrafo do hero com 10.32:1 ou mais no pior ponto de 320 a 1920 px. Ficam com o usuário duas decisões visuais: foto de 640 a 767 px e véu sobre os rostos no desktop |
| observe | pending | -                | -               | - (opcional)     |

## Notas

- Análise retroativa: o que a spec marca como construído está nos commits `5ff1af7` e `f5894aa`, fora da
  `main`. O plano separa "na branch" de "delta".
- A mesma branch carrega `trial-event-and-passwordless-auth`. O `/develop` do trial roda antes; o do SEO,
  depois, no mesmo working tree. `Home.tsx` e `docs/PRE-PRODUCTION.md` são editados pelas duas features (ver
  §10.8 e §10.10 do plano).
- Decisões do usuário em 2026-10-22: FAQ com o texto atual e revisão presa ao item "Ligar o evento trial" do
  `PRE-PRODUCTION.md`; `<details>`/`<summary>`; description opção B; domínio sem www.
- Branch: `api/feat/trial-event-and-passwordless-auth`, o mesmo nome proposto na revisão do trial, passa no regex.
  O orquestrador renomeou a `guilhermebittelbrunn/ai-workflow-feature-rework` em 2026-10-29, depois do "sim" do
  usuário.
- `/develop` em 2026-10-29: o working tree segue compartilhado com o trial. Em `Home.tsx`, os hunks do SEO são
  a troca do import do `Collapse` e o bloco do FAQ; o `/review` separa com `git add -p`.
- `/test` em 2026-10-29: build de produção local, API e Postgres próprios (volume temporário, derrubados no fim),
  `agent-browser` em 375 px e 1440 px nos dois temas. O harness recusou a gravação do `test/report.md` pelo
  `analista-qa`; o orquestrador do `/test` gravou o arquivo com o conteúdo integral que ele devolveu. O `criterios-aceite.md` foi gravado
  pelo próprio `analista-qa`.
- `/develop` (rodada de correção) em 2026-10-29 15:23: achados 🟡 1 e 🟡 2 do `test/report.md`, por decisão do
  usuário. O `test` continua `done` com o relatório anterior; o hero a 375 px e o cabeçalho nas rotas ficaram na
  lista "A verificar no `/test`" da seção nova do `develop/handoff.md`.
- `/test` (reteste, 2026-10-29 16:29): seção "Reteste (rodada de correção, 2026-10-29)" no fim do `test/report.md`, na mesma sessão de ambiente do reteste do trial. Os dois achados 🟡 da primeira rodada fecharam. O critério do índice do Google passou com o cabeçalho; o do hero passou a falhar porque o botão "Ver como funciona" fica coberto no celular. Decisões para o usuário: corrigir o botão, trocar `md:` por `lg:` nos véus (768 a 1023 px) e o que fazer com o hero a partir de 1024 px.
- `/develop` (segunda rodada de correção) em 2026-10-29 17:52: botão coberto e véu de 768 px para cima, por
  decisão do usuário depois do reteste. O `test` continua `blocked` até o próximo reteste; a lista do que medir
  está na seção "Segunda rodada de correção" do `develop/handoff.md`.
- `/test` (reteste 2, 2026-10-29 18:04): seção "Reteste 2 (hero, 2026-10-29)" no fim do `test/report.md`, só com o build de produção da web, sem API nem banco. O critério do hero voltou a passar e o `test` foi a `done`. Decisões condicionais para o usuário, com números e prints descritos no relatório: (A) quanto de foto aparece de 640 a 767 px; (B) véu sobre os rostos no desktop, em especial de 1024 a 1279 px.

> **Separação em 2026-10-29:** a pedido do usuário, o SEO saiu da branch do trial e segue sozinho na branch `web/feat/seo-baseline`, criada a partir da `main` com só o que não depende do trial (SEO, hardening da API `2990c49`, ajustes de UI `b371bb2`, posse no delete de memória, memórias apagadas fora das listas, mensagem de erro de rede em pt-BR, 401 em rota pública, compose com `name: qinstante`) e a correção do Polaroid. O trial continua em `api/feat/trial-event-and-passwordless-auth` e não vai junto neste merge.
