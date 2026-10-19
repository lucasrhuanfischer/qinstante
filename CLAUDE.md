# CLAUDE.md — monorepo Qinstante

**Qinstante** é um SaaS mobile-first para eventos sociais (casamentos): o organizador cria um evento e compartilha link/QR code; convidados enviam fotos ("memórias") sem cadastro.

Este repositório é um **monorepo pnpm workspaces + Turborepo** com duas apps que antes viviam em repos separados (`event-mvp` e `event-client`, histórico preservado):

| Caminho     | Pacote           | Stack                                             | Guia detalhado                           |
| ----------- | ---------------- | ------------------------------------------------- | ---------------------------------------- |
| `apps/api`  | `@qinstante/api` | NestJS 10 + Fastify + Prisma 6 + Postgres, DDD    | [`apps/api/CLAUDE.md`](apps/api/CLAUDE.md) |
| `apps/web`  | `@qinstante/web` | Next.js 16 + React 19 + Tailwind 4 + antd + RQ    | [`apps/web/CLAUDE.md`](apps/web/CLAUDE.md) |
| `packages/` | —                | (reservado para pacotes compartilhados, ex. contratos/DTOs) | —                              |

> **Antes de editar uma app, leia o `CLAUDE.md` dela.** As convenções são diferentes (API: ESLint 8, 2 espaços, class-validator, Jest; Web: ESLint 9, 4 espaços, Yup, sem testes).

## Comandos (na raiz)

```bash
pnpm install          # instala tudo (um único pnpm-lock.yaml)
pnpm db:up            # Postgres + Mailpit (docker-compose da API)
pnpm db:migrate       # aplica migrations
pnpm dev              # API (:4000) + Web (:3000) juntos
pnpm dev:api | dev:web
pnpm lint | typecheck | test | build     # todas as apps via turbo (com cache)
pnpm check            # o que o CI roda: lint + typecheck + test, depois build
pnpm --filter @qinstante/api <script>    # script de uma app específica
```

- Node **22.13.0** (`.nvmrc`), pnpm **10.15.1** (`packageManager`). Não use npm/yarn.
- `pnpm lint` só verifica; `pnpm lint:fix` corrige.
- Não rode `typecheck` da web em paralelo com `build` da web (ambos escrevem em `.next/`). O `pnpm check` já separa.

## Contrato API ↔ Web (a razão do monorepo)

- A Web chama a API via proxy `apps/web/src/app/api/v1/[...path]` → `:4000/v1`. Services em `apps/web/src/lib/services/*`, tipos em `apps/web/src/shared/types/dtos/*`.
- DTOs/controllers da API em `apps/api/src/module/**/useCases/**`.
- **Mudou rota, payload, resposta ou `error.code` na API? Atualize os services/tipos da Web no mesmo commit/PR.** Ao implementar uma feature ponta a ponta: skill `new-use-case` (API) → skill `new-crud` (Web).
- Shapes de envelope: `{ data, meta }`; erros com `error.code` estável (traduzido no front).

## Fluxo de trabalho

- Branches a partir da `main`; PR obrigatório; o check **`CI ok`** precisa passar.
- Conventional Commits com escopo: `feat(api): ...`, `fix(web): ...`, `ci: ...`, `chore(repo): ...` (commitlint no hook `commit-msg`; lint-staged por app no `pre-commit`).
- Migrations Prisma rodam **automaticamente no deploy** (`prisma migrate deploy` no start do container). Revise migrations com cuidado no PR; nunca edite uma migration já aplicada.
- Revisão: agentes `api-code-reviewer` e `web-code-reviewer` (em `.claude/agents`).

## CI/CD

- `.github/workflows/ci.yml`: detecta quais apps mudaram e roda só o necessário — API (lint, typecheck, unit, build + e2e com Postgres) e Web (lint, typecheck, build).
- Push na `main` com mudança em `apps/api` → `deploy-api.yml`: imagem `apps/api/Dockerfile` (contexto = raiz) → Docker Hub (`latest` + `sha-xxxx`) → VPS Hostinger → smoke test em `/health-check`.
- Web: integração Git da Vercel (Root Directory `apps/web`); `apps/web/vercel.json` pula o build quando nada da web mudou.

## Armadilhas

- ❌ Rodar `pnpm install` dentro de uma app esperando lockfile próprio — o lockfile é só o da raiz.
- ❌ Copiar convenções de uma app para a outra (Yup ≠ class-validator, ESLint 8 ≠ 9, indentação 2 ≠ 4).
- ❌ Adicionar dependência com postinstall sem liberar em `onlyBuiltDependencies` (`pnpm-workspace.yaml`).
- ❌ Usar `pnpx prisma@x` — use o binário local (`pnpm --filter @qinstante/api exec prisma ...`).
