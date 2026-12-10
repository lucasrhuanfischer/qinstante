---
slug: guest-challenges-ranking
title: Desafios fotográficos e ranking para os convidados
task: -
spec: guest-challenges-ranking
branch: api/feat/guest-challenges-ranking
epic: -
updated: 2026-12-10 19:44
---

# Pipeline — Desafios fotográficos e ranking para os convidados

| etapa   | status  | quando           | artefato        | resumo (1 linha) |
|---------|---------|------------------|-----------------|------------------|
| analyze | done    | 2026-12-10 18:26 | analyze/plan.md | Flag `challenges_enabled` (banco `false`, API `true` em evento novo) e `challenge_prize` em `event`; tabelas `challenge` e `guest_challenge_queue`, `memory.challenge_id`; migration aditiva; 10 desafios semeados na primeira vez que a flag liga; pontos calculados na hora a partir das fotos visíveis (ocultar, apagar, remover desafio e desclassificar derrubam sozinhos); fila sorteada sob demanda, pular vai para o fim; ranking do convidado (top 10, "Ana S.", posição própria, prêmio) e do organizador (telefone só no pódio); Web com switch no `EventForm` e no `criar-evento`, tela `desafios` e cartão + modal de ranking na frente do convidado; 19 decisões, 5 perguntas |
| develop | done    | 2026-12-10 19:08 | develop/handoff.md | Migration `20261210185029_challenges` (aditiva, aplicada só no banco local); 9 use cases novos em `useCases/challenge/` + semente no `createEvent`/`updateEvent` + `challengeId` no `createMemory`; Web com switch no cadastro e no onboarding, página `desafios`, cartão do desafio e modal de ranking carregado sob demanda; API 333 unit e 114 e2e, Web lint e typecheck ok; 7 desvios no handoff |
| review  | done    | 2026-12-10 19:13 | review/review.md | Nada bloqueante; migration aditiva e segura para o deploy automático; posse e escopo do token conferidos nas 11 rotas; `UpdateMemoryDTO` passou a omitir `challengeId`; API lint/typecheck ok e 333 unit passando, Web lint/typecheck ok; 9 itens para o `/test` medir |
| test    | done    | 2026-12-10 20:30 | test/report.md  | D1–D5 corrigidos e retestados no browser (entrada para Desafios no cartão de destaque e na tabela, trava no "Pular", copy do ranking final, altura do prêmio, contador); API 333 unit e 116 e2e (2 novos no `updateEvent`), `pnpm check` ok; envio real com S3 🔒 |
| observe | pending | -                | -               | - (opcional)     |

## Notas

- `/analyze` autônomo em 2026-12-10, sem perguntas ao usuário. As decisões D1–D19 estão no plano, cada uma
  com a alternativa descartada.
- Depende da `guest-identity`, implementada no mesmo working tree e ainda não commitada. A migration desta
  feature tem FK para `event_guest` e precisa vir depois da `20261210180838_event_guest_table`.
- A D16 muda o comportamento da `guest-identity`: o cartão "Participar" só aparece com a flag de desafios
  ligada.
- O envio real da foto do desafio no `/test` depende de bucket S3 de dev (🔒). Vínculo e ponto ficam provados
  pelo e2e com S3 mockado e por inserção direta no Postgres local.
- O `/develop` acrescenta ao item 9 do `docs/PRE-PRODUCTION.md` a segunda FK em `memory`.
- A spec continua `approved` no arquivo: este `/analyze` rodou com escrita restrita a
  `docs/features/guest-challenges-ranking/`. Marcar `status: in-progress` e
  `feature: guest-challenges-ranking` fica para o orquestrador.
- `/develop` autônomo em 2026-12-10: item 9 do `docs/PRE-PRODUCTION.md` passou a cobrir as duas FKs em
  `memory`. Desvios e pendências em `develop/handoff.md`.
- `/review` autônomo em 2026-12-10 na branch `api/feat/guest-challenges-ranking` (nome validado pelo regex,
  reutilizada). Decisões (b) e (c) do handoff mantidas, com recomendação no `review/review.md`.
- `/test` autônomo em 2026-12-10: `test = blocked` por dois defeitos 🟡 sem risco de dado (D1 navegação até a
  página Desafios, D2 duplo toque em "Pular"). O harness do subagent recusou gravar o `test/report.md`; o
  conteúdo foi devolvido ao orquestrador para ele gravar. O `test/criterios-aceite.md` está gravado.
- Reteste no orquestrador em 2026-12-10: os cinco defeitos do `/test` foram corrigidos e medidos de novo; `test = done`. O `test/report.md` foi gravado pelo orquestrador, porque o harness do subagent recusou a escrita.
