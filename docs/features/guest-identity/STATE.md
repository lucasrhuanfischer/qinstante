---
slug: guest-identity
title: Identificação do convidado por nome e telefone, com reentrada
task: -
spec: guest-identity
branch: api/feat/guest-challenges-ranking
epic: -
updated: 2026-12-10 19:10
---

# Pipeline — Identificação do convidado por nome e telefone

| etapa   | status  | quando           | artefato        | resumo (1 linha) |
|---------|---------|------------------|-----------------|------------------|
| analyze | done    | 2026-12-10 18:03 | analyze/plan.md | Tabela `event_guest` (telefone único por evento, nulo após anonimizar) e `memory.guest_id` nulo, migration aditiva; `POST /v1/event-guest/identify` para cadastro e reentrada, com token que leva `guestId`; limite de 5 tentativas em 15 min por telefone guardado no próprio registro (429); desclassificação só na API; job diário de anonimização; cartão + modal na tela de envio; 15 decisões, 4 perguntas |
| develop | done    | 2026-12-10 18:19 | develop/handoff.md | Migration `event_guest_table` aditiva aplicada no banco local; `identify` (cadastro, reentrada, 409, 429 por telefone), desclassificação só na API, job de anonimização, `memory.guest_id` pelo token; cartão + modal com aceite na tela de envio; 9 desvios registrados; api 243 unit e 98 e2e verdes, web lint e typecheck ok |
| review  | done    | 2026-12-10 18:40 | review/review.md | Nada bloqueante; migration só com o que a feature pede, sem o drift de índices (achado para o backlog); `guestId` só do token, telefone fora de resposta e log; 1 comentário no `identify` (por que sem transação); 2 decisões em aberto (telefone tomado por outra pessoa, drift); api lint/typecheck ok e 243 unit verdes, web lint/typecheck ok; 15 commits planejados |
| test    | done    | 2026-12-10 19:10 | test/report.md  | API ok (243 unit, 98 e2e, `pnpm check` verde); 3 defeitos da Web (máscara com `+55`, duplo clique, caixa do aceite no escuro) corrigidos em `27ad4e9` e medidos de novo no browser; foto vinculada fica 🔒 sem S3 |
| observe | pending | -                | -               | - (opcional)     |

## Notas

- `/analyze` autônomo em 2026-12-10, sem perguntas ao usuário. As decisões D1–D15 estão no plano, cada uma
  com a alternativa descartada.
- A branch é compartilhada com a `guest-challenges-ranking`, que depende desta e vem depois no mesmo working
  tree. O texto do cartão na tela de envio supõe que as duas saem juntas.
- Decisão em aberto 2 do review de `event-memory-ownership-checks` (formato do `Requester`): resolvida em D8.
  O `Requester` não muda nesta spec; o formato de união discriminada e o helper ficam fixados para a primeira
  rota de duas frentes.
- O envio real de foto no `/test` depende de bucket S3 de dev (🔒). O vínculo foto ↔ convidado é provado pelo
  e2e com o S3 mockado.
- O `/develop` registrou a política de privacidade e o lock da FK em `memory` no `docs/PRE-PRODUCTION.md`
  (itens 8 e 9).
- A migration foi montada a partir do `prisma migrate diff` sem o drift de índices que já existia entre
  schema e migrations (ver handoff, desvio 1).
- `/review` autônomo em 2026-12-10: branch reutilizada, nome validado pelo regex. Marcado `done` a pedido do
  orquestrador, que executa os commits com autorização do usuário. O commit `docs(features): guest-identity`
  fica para depois do `/test`.
- `/test` autônomo em 2026-12-10: `blocked` em vez de `done`, porque três critérios da Web reprovaram, todos
  reproduzidos também no `next start`. Detalhe e repro em `test/report.md`. O harness do subagent recusou
  gravar o `report.md`; o conteúdo foi entregue ao orquestrador para ele gravar.
