---
slug: guest-photo-likes
title: Curtidas nas fotos da galeria do convidado
task: -
spec: guest-photo-likes
branch: claude/cool-cannon-glq55u
epic: -
updated: 2026-12-16 00:20
---

# Pipeline — Curtidas nas fotos da galeria do convidado

| etapa   | status  | quando           | artefato        | resumo (1 linha) |
|---------|---------|------------------|-----------------|------------------|
| analyze | done    | 2026-12-15 23:16 | analyze/plan.md | Contador `memory.like_count` + tabela `memory_like` (único por foto e convidado) e flag `event.likes_enabled` (banco `false`, API `true` em evento novo), migration aditiva; `PUT`/`DELETE /v1/memory/:id/like` idempotentes, contador fora do `toPersistence`; `likeCount`/`likedByMe`/`isMine` no `MemoryDTO` por requisitante; `orderBy=likeCount` com desempate; download `mais-curtidas.zip` (até 25, `01_`) em rota do organizador reaproveitando o zip existente; `identify` e `lookup` sem `EventEndAtGuard`; Web com pílula, coração e toque duplo, chip congelado pela opção `live` da query, modal de identificação com título e retomada da curtida, alternância e botão no painel, switch no `EventForm`; 19 decisões, 6 perguntas; sem pré-requisito de infra |
| develop | done    | 2026-12-15 23:40 | develop/handoff.md | Slice API → Web implementado: migration `20261215233000_memory_likes` (aditiva, validada num Postgres descartável), `likeMemory`/`unlikeMemory`/`downloadMostLikedMemories`, `likeCount`/`likedByMe`/`isMine` na listagem, identificação até o `availableUntil`; Web com pílula, coração, toque duplo, chip congelado, modal "Entre para curtir", alternância, botão de download e switch no `EventForm`; API lint/typecheck ok e 401 testes passando, Web lint/typecheck ok; e2e novos ficam para o `/test` |
| review  | done    | 2026-12-15 23:45 | review/review.md | Sem bloqueante; 2 correções na Web (reversão da curtida só na foto que falhou; lista recarregada após a identificação nos chips ao vivo, "Mais curtidas" segue congelado); migration só com a feature; API lint/typecheck ok e 401 testes, Web lint/typecheck ok; 11 itens para o `/test`; 13 commits propostos; branch `claude/cool-cannon-glq55u` fora do padrão, mantida por imposição do ambiente |
| test    | done    | 2026-12-16 00:20 | test/report.md | Sem defeito de produção; 30 e2e novos (curtir/descurtir, download das mais curtidas, ordenação por curtidas, contador preservado ao ocultar), API 401 unit e 164 e2e passando, gates da web ok; os 11 itens do review medidos no browser (375 px e desktop, claro e escuro), 1 derrubado a favor do produto; 🔒 zip real e envio de foto (S3); e2e de `createEvent` instável em 2 de 15 execuções completas |
| observe | pending | -                | -               | - (opcional)     |

## Notas

- `/analyze` autônomo dentro do `/cycle` em 2026-12-15, sem perguntas ao usuário. Decisões D1–D19 e perguntas
  P1–P6 no plano, cada uma com a alternativa descartada ou a opção adotada.
- A branch do workspace é `claude/cool-cannon-glq55u`. Nome final e criação ficam com o `revisor-codigo` no
  `/review`.
- Os e2e de `identifyEventGuest` e `lookupEventGuest` que esperavam 403 depois do fim do evento mudam para
  sucesso: a regra mudou com a spec.
- A spec continua `approved` no arquivo. Marcar `status: in-progress` e `feature: guest-photo-likes` fica para o
  orquestrador.
- A skill `humanizer` não estava disponível nesta sessão; os cortes de estilo foram feitos à mão.
- `/develop` autônomo em 2026-12-15: 8 desvios pequenos registrados no handoff, nenhum contra decisão do plano. E2E de
  identificação ajustados e não executados (sem `.env` da API na máquina).
- `/review` autônomo em 2026-12-15: branch mantida em `claude/cool-cannon-glq55u` (o ambiente só permite push nela); o nome
  reprova no regex do padrão e a PR deve sair de `repo/feat/guest-photo-likes`. Nada commitado.
- `/test` autônomo em 2026-12-15/16: Postgres temporário sem Docker, `.env` de dev criados e apagados, browser via
  Playwright (a CLI `agent-browser` não está instalada). Nada commitado nem adicionado ao índice.
