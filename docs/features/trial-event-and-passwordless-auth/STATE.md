---
slug: trial-event-and-passwordless-auth
title: Evento trial grátis pela home, com conta sem senha e magic link
task: -
spec: trial-event-and-passwordless-auth
branch: api/feat/trial-event-and-passwordless-auth
epic: -
updated: 2026-10-29 16:29
---

# Pipeline — Evento trial grátis pela home, com conta sem senha e magic link

| etapa   | status  | quando           | artefato        | resumo (1 linha) |
|---------|---------|------------------|-----------------|------------------|
| analyze | done    | 2026-10-22 11:44 | analyze/plan.md | Plano retroativo: caminho feliz na branch; delta (a)-(m) da spec mais (n), editar trial apaga `isTrial`, e D4 (janela do trial limitada pelo plano); decisões D1-D6 consolidadas; sem migration nova |
| develop | done    | 2026-10-29 14:26 | develop/handoff.md | Rodada de correção pós-`/test`: contraste no escuro, botão a 360 px, trial vencido com mensagem própria no celular, erro de rede em pt-BR e posse no delete de memória (404 no individual e no lote); `pnpm check` verde (190 unit), e2e 47/47 em série |
| review  | done    | 2026-10-29 15:05 | review/review.md | Rodada de correção pós-`/test`: sem bloqueante, nenhuma correção; posse no delete com 404 e helper de erro de rede conferidos; frase do trial vencido só pelo `?t=` virou follow-up; `pnpm check` verde (190 unit); plano de 12 commits |
| test    | done    | 2026-10-29 16:29 | test/report.md, test/criterios-aceite.md | Reteste da rodada de correção: os 3 critérios que falharam passaram (textos novos com contraste de 6.09:1 ou mais, botão do link dentro da borda a 320, 360 e 375 px, frase do trial vencido pelo `?t=`, erro de rede em pt-BR); delete de memória alheia com 404 e de dono e admin com 204; 190 unit, e2e 47/47 em série, `pnpm check` verde |
| observe | pending | -                | -               | - (opcional)     |

## Notas

- Análise retroativa. O código construído está em `5db25ed`, `7c02660` e `cc00b36`, fora da `main`. O plano
  marca cada item como "Na branch" (com `arquivo:linha`) ou "Delta"; o `/develop` implementa só o delta.
- A migration `20260615010715_trial_event_and_magic_link` está na branch e não foi aplicada em produção. Não
  editar.
- A mesma branch carrega a `web-seo-baseline`. O `/develop` do trial roda antes; `Home.tsx`, `/entrar` e dois
  guias de docs são editados pelas duas (§10.6 do plano).
- `2990c49` vem de carona e é pré-requisito: webhook idempotente e soft delete em `memory`.
- Branch: `api/feat/trial-event-and-passwordless-auth` (passa no regex), renomeada pelo orquestrador em
  2026-10-29 com o "sim" do usuário, antes do primeiro commit.
- Decisões do usuário em 2026-10-22 (D1-D6) estão no fim do plano. Ficaram para o BACKLOG, como follow-up:
  aplicar o `StripeWebhookGuard` e registrar a conversão do trial (`trial_converted_at`). Até o segundo, o
  sinal de pronto "percentual de trials convertidos em pago" da spec fica sem instrumento.
- `/develop` (2026-10-22): ao derrubar o Postgres do e2e, `pnpm db:down` (`--remove-orphans`, projeto `api`) apagou os containers `comanda10-database`, `comanda10-redis` e `comanda10-rabbitmq` de outro repositório. Resolvido em 2026-10-29: containers recriados pelo orquestrador e `name: qinstante` no `apps/api/docker-compose.db.yml`.
- `/test` (2026-10-29): o harness recusou a gravação de `test/report.md` pelo subagent. O orquestrador do `/test` gravou o arquivo com o conteúdo integral que o `analista-qa` entregou.
- `/develop` (2026-10-29 14:26): rodada de correção dos achados do `/test`, na última seção do `develop/handoff.md`. O
  `test` continua `blocked` até o novo `/test`. Decisões do usuário: contraste dos tokens do design system (botões e
  rótulos abaixo de 4.5:1 em todo o produto) vai para o BACKLOG e o reteste mede só os textos novos; posse no delete
  em lote responde 404 (`MemoriesNotFound` da rota passou a 404, também para memória inexistente).
- `/test` (reteste, 2026-10-29 16:29): seção "Reteste (rodada de correção, 2026-10-29)" no fim do `test/report.md`, na mesma sessão de ambiente do reteste da `web-seo-baseline`. Banco, API e Web locais, derrubados no fim. Os três critérios voltaram a passar e entrou um critério novo sobre quem apaga memória. Pelo cookie, o trial vencido ainda mostra o texto genérico (follow-up 9 da revisão).
