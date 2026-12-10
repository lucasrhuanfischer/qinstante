---
slug: guest-challenges-ranking
title: Desafios fotográficos e ranking para os convidados
task: -
spec: guest-challenges-ranking
branch: api/feat/guest-challenges-ranking
epic: -
updated: 2026-12-10 18:26
---

# Pipeline — Desafios fotográficos e ranking para os convidados

| etapa   | status  | quando           | artefato        | resumo (1 linha) |
|---------|---------|------------------|-----------------|------------------|
| analyze | done    | 2026-12-10 18:26 | analyze/plan.md | Flag `challenges_enabled` (banco `false`, API `true` em evento novo) e `challenge_prize` em `event`; tabelas `challenge` e `guest_challenge_queue`, `memory.challenge_id`; migration aditiva; 10 desafios semeados na primeira vez que a flag liga; pontos calculados na hora a partir das fotos visíveis (ocultar, apagar, remover desafio e desclassificar derrubam sozinhos); fila sorteada sob demanda, pular vai para o fim; ranking do convidado (top 10, "Ana S.", posição própria, prêmio) e do organizador (telefone só no pódio); Web com switch no `EventForm` e no `criar-evento`, tela `desafios` e cartão + modal de ranking na frente do convidado; 19 decisões, 5 perguntas |
| develop | pending | -                | -               | -                |
| review  | pending | -                | -               | -                |
| test    | pending | -                | -               | -                |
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
