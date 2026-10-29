# Qinstante

SaaS mobile-first para eventos sociais (casamentos): o organizador cria um evento e compartilha um link/QR code; os convidados enviam fotos sem cadastro, que viram uma galeria coletiva.

Monorepo **pnpm workspaces + Turborepo**:

```
apps/
  api/   @qinstante/api   NestJS 10 + Fastify + Prisma 6 + Postgres  → VPS Hostinger (Docker)
  web/   @qinstante/web   Next.js 16 + React 19                       → Vercel
packages/                  (reservado: contratos/DTOs compartilhados)
docs/                      arquitetura, fluxo de IA e artefatos por feature (docs/features/)
specs/                     backlog de funcionalidades (entrada do /write, /spec e /cycle)
.claude/                   agents, comandos, regras, hooks e skills do Claude Code
```

## Começando

Pré-requisitos: Node 22.13.0 (`nvm use`), pnpm 10.15.1 (`npm i -g pnpm@10.15.1` — o Corepack do Node 22.13 falha na verificação de assinatura), Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
pnpm db:up        # Postgres :5438 + Mailpit (e-mails de dev em http://localhost:8025)
pnpm db:migrate
pnpm dev          # API :4000 (Swagger /docs) + Web :3000
```

| Comando (raiz)   | O que faz                                              |
| ---------------- | ------------------------------------------------------ |
| `pnpm dev`       | API + Web em paralelo                                  |
| `pnpm dev:api` / `pnpm dev:web` | Só uma app                              |
| `pnpm lint` / `lint:fix` | ESLint de todas as apps                        |
| `pnpm typecheck` | TypeScript de todas as apps                            |
| `pnpm test`      | Testes unitários (API)                                 |
| `pnpm test:e2e`  | e2e da API (precisa do Postgres)                       |
| `pnpm build`     | Build de todas as apps                                 |
| `pnpm check`     | Tudo que o CI roda                                     |

Visão geral para humanos e IA: [`CLAUDE.md`](CLAUDE.md). Desenvolvimento com IA (`/write`, `/spec`, `/analyze` … `/cycle`): [`docs/AI-WORKFLOW.md`](docs/AI-WORKFLOW.md).

## CI/CD

```
PR ──► CI (só o que mudou) ──► "CI ok" (check obrigatório)
                │
main ──► CI ──► API mudou? ──► build imagem ──► Docker Hub ──► Hostinger VPS ──► smoke /health-check
           └──► Web: Vercel builda sozinha (preview em PR, produção na main)
```

### Configuração única (GitHub)

**Settings → Environments → `production`**

| Tipo     | Nome                     | Valor                                                                 |
| -------- | ------------------------ | --------------------------------------------------------------------- |
| Variable | `DOCKERHUB_USERNAME`     | usuário do Docker Hub (também aceito como secret)                     |
| Secret   | `DOCKERHUB_TOKEN`        | access token do Docker Hub                                            |
| Secret   | `HOSTINGER_API_KEY`      | hPanel → Perfil → API                                                 |
| Secret   | `API_ENV_FILE` *(opcional)* | `.env` de produção da API (`KEY=valor` por linha). Se ausente, valem as variáveis do painel da Hostinger |
| Variable | `HOSTINGER_VM_ID`        | ID do VPS                                                             |
| Variable | `HOSTINGER_PROJECT_NAME` | nome do projeto Docker **que já existe** no VPS (hPanel → VPS → Docker Manager) |
| Variable | `API_URL`                | ex. `https://api.qinstante.com.br` (usado no smoke test)              |
| Variable | `API_IMAGE` *(opcional)* | padrão `guilhermebittelbrunn/event-mvp`                               |

**Settings → Branches → `main`**: exigir PR + status check **`CI ok`**.

### Vercel

Project → Settings → General → **Root Directory = `apps/web`** (mantém Framework = Next.js; a Vercel detecta o pnpm workspace sozinha). Reconecte o projeto ao novo repositório em Settings → Git. O `apps/web/vercel.json` pula builds quando nada da web mudou.

### Rollback da API

Cada deploy publica `:<sha-curto>` no Docker Hub. Para voltar: no `API_ENV_FILE` (ou painel), defina `API_IMAGE_TAG=sha-xxxxxxx` e rode **Actions → Deploy API → Run workflow**.
