# Qinstante — apps/api

API NestJS 10 (Fastify) + Prisma 6 + PostgreSQL do Qinstante. Faz parte do monorepo `qinstante`; o front que a consome está em [`apps/web`](../web).

## Rodando localmente

```bash
# na raiz do monorepo
pnpm install
cp apps/api/.env.example apps/api/.env   # ajuste POSTGRES_*, JWT_*, etc.
pnpm db:up                               # Postgres (:5438) + Mailpit (:1025 / UI :8025)
pnpm db:migrate                          # prisma migrate deploy + generate
pnpm dev:api                             # http://localhost:4000 · Swagger em /docs
```

## Scripts (dentro de `apps/api` ou `pnpm --filter @qinstante/api <script>`)

| Comando                 | O que faz                                    |
| ----------------------- | -------------------------------------------- |
| `pnpm dev`              | Nest em watch                                |
| `pnpm dev:studio`       | Nest em watch + Prisma Studio (:5555)        |
| `pnpm build`            | Build (`dist/`)                              |
| `pnpm lint` / `lint:fix`| ESLint (verifica / corrige)                  |
| `pnpm typecheck`        | `tsc --noEmit`                               |
| `pnpm test`             | Jest unit                                    |
| `pnpm test:e2e`         | Jest e2e (precisa do Postgres)               |
| `pnpm migration:create` | Cria migration (`prisma migrate dev --create-only`) |
| `pnpm migration:run`    | Aplica migrations + gera client              |

## Deploy

Automático: push na `main` com mudanças em `apps/api` → CI → imagem Docker (`apps/api/Dockerfile`, build a partir da raiz) → Docker Hub → VPS Hostinger (`apps/api/docker-compose.prod.yml`). As migrations rodam no start do container (`prisma migrate deploy`). Detalhes no [README da raiz](../../README.md#cicd).

## Convenções

Arquitetura, camadas DDD e armadilhas: **[CLAUDE.md](CLAUDE.md)**.
