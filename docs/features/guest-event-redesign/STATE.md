---
slug: guest-event-redesign
title: Novo layout da experiência do convidado (início, galeria e ranking)
task: -
spec: guest-event-redesign
branch: api/feat/guest-event-redesign
epic: -
updated: 2026-12-11 00:54
---

# Pipeline — Novo layout da experiência do convidado (início, galeria e ranking)

| etapa   | status  | quando           | artefato        | resumo (1 linha) |
|---------|---------|------------------|-----------------|------------------|
| analyze | done    | 2026-12-11 00:09 | analyze/plan.md | Sem migration; `GET /v1/memory` ganha `fromChallenge` e `mine` (convidado do token, 400 sem identificação) e `MemoryDTO.challengeId`; `me.name` e `me.pointsToPodium` no ranking do convidado; rota nova `GET /v1/event/:eventId/guest-count` (dono ou admin); Web com topo novo, capa, `RankingCard`, `ChallengeCard` compacto, dock no layout com o envio movido da página, galeria com filtros e selo, ranking em folha e "Convidados identificados" no painel; 21 decisões, 4 perguntas |
| develop | done    | 2026-12-11 00:27 | develop/handoff.md | API: filtros `fromChallenge`/`mine`, `challengeId` no DTO, `me.name`/`pointsToPodium`, rota `guest-count` com unit e e2e (349 unit, 129 e2e); Web: topo, capa, cartões, dock com envio no layout, galeria com filtros e selo, folha do ranking e contagem no painel; lint e typecheck ok, telas não abertas em navegador |
| review  | done    | 2026-12-11 00:30 | review/review.md | Sem bloqueante; corrigidos na Web o pódio da folha (crash se o `top` pular posição), foco da folha, `onClose` estável e `aria-label` do chip; números cruzados do `BACKLOG.md`; lint/typecheck das duas apps e `web build` ok; 9 commits propostos (3 API, 4 Web, specs, features); PR depende da `guest-challenges-ranking` |
| test    | done    | 2026-12-11 01:40 | test/report.md | D1 (galeria presa em 12 fotos), D2 (foco da folha) e D3 (câmera dupla) corrigidos e retestados no browser, mais os nits de "falta N" no encerrado e do plural no painel; 129 e2e e 349 unit, build da Web ok; regra de contagem medida e válida; envio real com S3 🔒 |
| observe | pending | -                | -               | - (opcional)     |

## Notas

- `/analyze` autônomo em 2026-12-11, sem perguntas ao usuário. As decisões D1–D21 estão no plano, cada uma
  com a alternativa descartada.
- Depende da `guest-challenges-ranking`, que ainda não está na `main`. A branch desta feature saiu da branch
  dela.
- Os protótipos em `mockups/` mostram contagem de convidados na galeria e de participantes no ranking. Pela
  regra da spec, o convidado não vê esses números; o plano tira os dois textos.
- A spec continua `approved` no arquivo. Marcar `status: in-progress` fica para o orquestrador.

- `/test` 2026-12-11: o harness recusou gravar `test/report.md`; o conteúdo foi devolvido ao orquestrador para gravar. `test/criterios-aceite.md` foi gravado.
- Reteste no orquestrador em 2026-12-11: os três defeitos do `/test` foram corrigidos e medidos de novo; `test = done`. O `test/report.md` foi gravado pelo orquestrador, porque o harness do subagent recusou a escrita.
