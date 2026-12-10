---
slug: event-memory-ownership-checks
title: Checagem de dono nas rotas de evento e de memória, e edição de evento pelo organizador
task: -
spec: event-memory-ownership-checks
branch: api/fix/event-memory-ownership-checks
epic: -
updated: 2026-12-10 18:11
---

# Pipeline — Checagem de dono nas rotas de evento e de memória

| etapa   | status  | quando           | artefato        | resumo (1 linha) |
|---------|---------|------------------|-----------------|------------------|
| analyze | done    | 2026-12-10 17:34 | analyze/plan.md | 404 para recurso de outra conta em GET/DELETE `/event/:id`, config do evento, `/event/guest/:id` e GET/PUT/bulk de memória (admin isento); guard dual `JwtUserOrEventAuthGuard` + `@GetRequester()` em `GET /memory` e `POST /memory/download` (convidado só vê e baixa foto visível do próprio evento); 400 da edição reproduzido por e2e e corrigido na tela e no `UpdateEventDTO`; sem migration, sem env; 12 decisões registradas |
| develop | done    | 2026-12-10 17:50 | develop/handoff.md | 404 para recurso alheio nas 9 rotas do plano (admin isento); guard dual `JwtUserOrEventAuthGuard` + `@GetRequester()` em `GET /memory` e no download; 400 da edição reproduzido por e2e e corrigido na API e na tela; `@GetRequester()` corrigido em relação ao plano (passport grava o evento em `request.user`); unit 194/194 e e2e 79/79 |
| review  | done    | 2026-12-10 17:55 | review/review.md | Sem bloqueante; checagem de dono conferida nas 9 rotas, guard dual e `@GetRequester()` confirmados; `apps/api/CLAUDE.md` ganhou o aviso do `@GetUser()` em rota de convidado; 2 decisões em aberto (admin sem `userId` vira dono no `PUT /event/:id`, formato do `Requester`); lint/typecheck ok, unit 194/194; plano de 16 commits, o de artefatos depois do `/test` |
| test    | done    | 2026-12-10 18:11 | test/report.md  | Sem defeito de produção; unit 194/194, e2e 80/80, `pnpm check` verde; 12 critérios aprovados (curl + browser 375/1440, claro/escuro), 2 🔒 (conteúdo do download sem S3, curl de produção); admin com `userId` vazio mantém o dono |
| observe | pending | -                | -               | - (opcional)     |

## Notas

- `/analyze` em modo autônomo sobre a `main` `cbdd9c4`. A `main` já tem a checagem de dono no delete de
  memória (simples e em lote) e no `PUT /event/:id`; a spec, escrita sobre a `239008f`, descreve essas partes
  como exclusivas da branch do trial. O plano registra o que já está entregue na §0.
- Desvio de escopo adotado: `DELETE /event/:id`, `PUT /event/:eventId/config/:id` e `GET /event/guest/:id`
  entram no corte (mesmo defeito, mesmo recurso). Decisões D2 a D4 do plano.
- O guard dual e o `@GetRequester()` são a base das specs `guest-identity` e `guest-challenges-ranking`.
- Ambiente local sem bucket S3: o conteúdo do download e o upload do convidado ficam 🔒 no `/test`; memórias de
  QA entram por seed.
- `/develop` autônomo: desvio no `@GetRequester()` (o desenho do plano dava 500 para o convidado), registrado no topo do `develop/handoff.md`.
- `/review` autônomo: `review = done` marcado a pedido do orquestrador, que executa os commits com a aprovação do usuário. O commit `docs(features)` fica para depois do `/test`.
- `/test` autônomo: Playwright direto (sem a CLI `agent-browser` na máquina). O harness do subagent recusou gravar `test/report.md`; o conteúdo foi devolvido ao orquestrador para gravação. Dados de QA no banco local listados no relatório.
