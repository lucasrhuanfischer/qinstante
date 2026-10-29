# CLAUDE.md

Guia de entrada para o Claude Code neste repositório. **Curto de propósito**: este arquivo é sempre carregado (o que é o repo, mapa, comandos, regras de ouro). As regras **por escopo** ficam em `apps/api/CLAUDE.md` e `apps/web/CLAUDE.md`, que o Claude carrega sozinho ao trabalhar naquela árvore. As convenções transversais (contrato API ↔ Web, envelope, erros, formulários) estão em [`AGENTS.md`](AGENTS.md).

## O que é este repo

**Qinstante** é um SaaS mobile-first para eventos sociais, com foco em casamento. O organizador cria um evento e compartilha um link/QR code; os convidados entram **sem cadastro** e enviam fotos ("memórias") para uma galeria coletiva, que pode ser apresentada ao vivo na festa. A receita vem de planos pagos por evento (checkout Stripe + webhook). Está em produção em qinstante.com.br.

É um **produto**, não um boilerplate: uma spec vale pelo que entrega ao organizador ou ao convidado, pelo efeito em conversão/receita e pelo custo de infra que adiciona.

Monorepo **pnpm workspaces + Turborepo** com duas apps que antes viviam em repositórios separados (`event-mvp` e `event-client`, histórico preservado). Visão técnica completa: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

**Anti-padrões a evitar** (sempre): mudar o contrato da API sem atualizar a Web no mesmo PR; chamar a API fora do service (`fetch`/axios cru, URL hardcoded); autorização só no front; componente sem variante `dark:`; copiar convenção de uma app para a outra. Código em inglês, mensagens ao usuário em pt-BR; mudanças mínimas (não refatore fora da tarefa).

## Mapa do repositório

| App | Pacote | Caminho | Porta | Stack | Papel |
|-----|--------|---------|-------|-------|-------|
| API | `@qinstante/api` | `apps/api` | 4000 | NestJS 10 + Fastify + Prisma 6 + Postgres, DDD | Domínio, auth, pagamentos, upload S3. Swagger em `/docs`. |
| Web | `@qinstante/web` | `apps/web` | 3000 | Next.js 16 + React 19 + Tailwind 4 + antd + React Query + Yup | Landing `(home)`, painel do organizador `(painel)`, experiência do convidado `(event)`. |

`packages/` está reservado (o primeiro candidato é `packages/contracts`, DTOs compartilhados). Hoje não existe pacote nenhum.

Infra local: Postgres em `:5438` (`apps/api/docker-compose.db.yml`). Produção: API em VPS Hostinger (Docker), banco Supabase, Web na Vercel, arquivos no S3, pagamentos Stripe, New Relic.

O que **ainda falta** no produto está em [`specs/`](specs/README.md): backlog de funcionalidades com status auditado contra o código.

## Comandos essenciais

```bash
pnpm install          # instala tudo (um único pnpm-lock.yaml, na raiz)
pnpm db:up            # Postgres :5438 + Mailpit :8025 (docker-compose da API)
pnpm db:migrate       # prisma migrate deploy + generate
pnpm dev              # API :4000 + Web :3000
pnpm dev:api | dev:web
pnpm lint             # só verifica · pnpm lint:fix corrige
pnpm typecheck
pnpm test             # Jest unit da API (a Web não tem testes)
pnpm test:e2e         # e2e da API, precisa do Postgres de pé
pnpm build
pnpm check            # turbo run lint typecheck test && turbo run build — o que o CI cobra
pnpm --filter @qinstante/api <script>    # script de uma app
pnpm --filter @qinstante/web <script>
```

- Node **22.13.0** (`.nvmrc`), pnpm **10.15.1** (`packageManager`). Não use npm/yarn.
- Não rode `typecheck` da web em paralelo com o `build` da web (os dois escrevem em `.next/`). O `pnpm check` já separa.
- Prisma pelo binário local: `pnpm --filter @qinstante/api exec prisma ...`, nunca `pnpx prisma@x`.

## Regras de ouro

1. **Contrato API ↔ Web no mesmo PR.** Mudou rota, payload, resposta ou mensagem/status de erro de que a Web depende em `apps/api`? Atualize `apps/web/src/lib/services/*` e `apps/web/src/shared/types/dtos/*` no mesmo PR. É a razão do monorepo.
2. **Slice vertical na ordem certa.** `apps/api` (schema/migration Prisma → domínio → repositório + mapper → use case → controller) → `apps/web` (DTO/tipos → service → hook React Query → UI). É também a ordem dos commits.
3. **Use case é a unidade da API.** Uma pasta por ação em `src/module/<dominio>/useCases/<recurso>/<ação>/` com `controller`, `service` (`execute`), `error.ts`, `module`, `dto/` e `*.service.spec.ts`. Erro é `throw` de subclasse de `GenericErrors` (sem `Either`/`Result`), mensagem em pt-BR. Referência: `event` (`createEvent`).
4. **Resposta é `{ data, meta }`, montada pelo interceptor.** O controller devolve o DTO cru (`Mapper.toDTO`); erro sai do `HttpExceptionFilter` como `{ message, statusCode, code? }`. Não monte nenhum dos dois à mão.
5. **Persistência via repositório + mapper.** Interface + `Symbol` + implementação Prisma (`this.manager()`) + fake de teste; mapper com `toDomain`/`toPersistence`/`toDTO`. Soft delete é transparente. Escrita em vários repos vai dentro de `transactionManager.run`.
6. **Migration aplicada é imutável.** Migrations rodam sozinhas no deploy (`prisma migrate deploy` no start do container). Revise o SQL no PR; nunca edite uma migration que já foi para a `main`. Models em `prisma/schema/*.prisma`, nunca em `prisma/schema.prisma`.
7. **Autorização na API, sempre.** Organizador: `JwtAuthGuard` (+ `UserRoleGuard` para admin). Convidado: `JwtEventAuthGuard` (+ `EventEndAtGuard` quando a ação só vale durante o evento). Webhook: `StripeWebhookGuard`. Esconder botão na Web nunca é a única proteção.
8. **Na Web, a API só passa por service + `useApi()`.** Componente → hook (React Query) → service (classe em `src/lib/services/<recurso>/`) → cliente axios escolhido por `useApi()`. Nunca importe `client`/`eventClient` num componente.
9. **Formulário é React Hook Form + Yup + `HookForm*`.** Componentes de `apps/web/src/shared/components/{hookForm,form,ui}`; nada de Zod nem antd cru numa tela quando existe o wrapper. Prop de erro é `error`.
10. **Dark mode e mobile-first em todo componente.** Toda tela funciona em claro e escuro (variantes `dark:` com os tokens do tema) e foi desenhada para celular. A frente `(event)` roda no celular do convidado, em rede ruim, durante a festa: pouco JS, imagem otimizada.
11. **pt-BR direto no JSX.** Não há i18n. Textos de UI e mensagens de erro da API em português.
12. **Quem executa o produto é o QA.** Fluxo que toca `apps/web` não está pronto sem ser percorrido com a skill **`agent-browser`** (light + dark + mobile), e isso acontece **uma vez**, no `/test`, pelo `analista-qa`. O `/develop` faz smoke para se desbloquear; o `/review` lê código e roda os gates estáticos. Nenhum dos dois sobe app, dirige browser ou tira screenshot. O que a revisão não confirma lendo código vira a lista **"Verificar no `/test`"**, e afirmação herdada sem medição própria não conta como aprovada. Detalhe em [`docs/review-checklist.md`](docs/review-checklist.md).

**Referência viva** — copie o padrão destes arquivos:
- API: `apps/api/src/module/event/useCases/event/createEvent/`, `.../event/domain/event/`, `.../event/repositories/`, `.../event/mappers/event.mapper.ts`
- Web: `apps/web/src/lib/services/event/`, `apps/web/src/shared/hooks/useEventCrud.ts`, `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventForm/` (e o mesmo para `plan`)

## Onde olhar antes de codar

> Os `CLAUDE.md` de cada app são **carregados automaticamente** quando o Claude trabalha naquela pasta. Estão aqui só como referência.

| Vai mexer em… | Leia |
|---------------|------|
| `apps/api` (use cases, domínio, Prisma, guards) | [`apps/api/CLAUDE.md`](apps/api/CLAUDE.md) |
| `apps/web` (rotas, UI, hooks, services) | [`apps/web/CLAUDE.md`](apps/web/CLAUDE.md) |
| Contrato API ↔ Web, envelope, erros, formulários | [`AGENTS.md`](AGENTS.md) |
| Visão de sistema, auth, infra de produção | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Revisar um diff | [`docs/review-checklist.md`](docs/review-checklist.md) (fonte única das invariantes) |
| Planejar/analisar uma tarefa | [`docs/feature-analysis-guide.md`](docs/feature-analysis-guide.md) |
| Decidir **o que** construir | [`specs/README.md`](specs/README.md) + [`specs/BACKLOG.md`](specs/BACKLOG.md) |
| Pendência de console/infra | [`docs/PRE-PRODUCTION.md`](docs/PRE-PRODUCTION.md) |
| Vocabulário | [`docs/GLOSSARY.md`](docs/GLOSSARY.md) |
| Qualquer coisa | este `CLAUDE.md` + `.claude/rules/*` |

## CI/CD (resumo)

- `.github/workflows/ci.yml` detecta o que mudou e roda só o necessário: API (lint, typecheck, unit, build + e2e com Postgres) e Web (lint, typecheck, build). O check agregador **`CI ok`** é obrigatório na `main`.
- Push na `main` que marca a API como alterada → `deploy-api.yml`: imagem `apps/api/Dockerfile` (contexto = raiz) → Docker Hub (`latest` + `sha-xxxx`) → API da Hostinger → smoke em `/health-check`. Variáveis de produção: secret `API_ENV_FILE` do environment `production`.
- Web: integração Git da Vercel (Root Directory `apps/web`); `apps/web/vercel-ignore.sh` pula o build quando nada da web mudou desde o último deploy.
- O que dispara o quê, arquivo por arquivo: [`docs/AI-WORKFLOW.md`](docs/AI-WORKFLOW.md#cicd-e-deploy-o-que-dispara-o-quê).

## Armadilhas

- ❌ `pnpm install` dentro de uma app esperando lockfile próprio: o lockfile é só o da raiz.
- ❌ Copiar convenção de uma app para a outra: class-validator ≠ Yup, ESLint 8 ≠ 9, indentação 2 ≠ 4, Jest só na API.
- ❌ Dependência com postinstall sem liberar em `onlyBuiltDependencies` (`pnpm-workspace.yaml`).
- ❌ Procurar `src/middleware.ts` na Web: no Next 16 o middleware é `apps/web/src/proxy.ts`.
- ❌ Confiar no compilador para `null`/`undefined` na API: `strict: false`.

## Trabalhando com IA neste repo

Hub do ferramental: [`docs/AI-WORKFLOW.md`](docs/AI-WORKFLOW.md).

### Pipeline de tarefas — [`docs/TASK-PIPELINE.md`](docs/TASK-PIPELINE.md)

```
/spec | /write  →  /analyze  →  /develop  →  /review  →  /test     (+ opcionais: /observe · /mediate)
descobrir/       planejar     implementar   revisar     QA
especificar
   ↑                                                      └── /spec --sync fecha o ciclo

/cycle — a linha inteira numa tacada, sem parar para perguntar (não commita)
```

O ciclo começa no **backlog** ([`specs/`](specs/README.md)). O `/spec` varre o repo e o mercado e propõe specs; o **`/write <contexto>`** transforma uma ideia sua numa spec, entrevistando você até fechar problema, público, corte de MVP e critérios de sucesso. Com a spec aprovada, rode **`/analyze <id-da-spec>`** (ou `/cycle <id>`). No fim, `/spec --sync` audita o backlog contra o código: é isso que faz disso um **loop**. Spec responde *o quê/por quê*; o plano do `/analyze` responde *como*. **`specs/` contém só o que não foi entregue.**

Cada comando roda no loop principal (pergunta antes de decidir) e aciona um subagent (`estrategista-produto`, `planejador-tarefa`, `desenvolvedor`, `revisor-codigo`, `analista-qa`). O estado da tarefa vive em `docs/features/<slug>/` (versionado): `STATE.md` é o gate, e cada etapa deixa um handoff conciso para a seguinte. Gate sequencial com bypass via `--force`.

**`/cycle`** roda a linha inteira sozinho, para quando você **não vai acompanhar**: decide pela recomendação da spec → padrão do repo → menor raio de impacto, e junta tudo num relatório final com as alternativas que descartou. Pendências de infra externa vão para [`docs/PRE-PRODUCTION.md`](docs/PRE-PRODUCTION.md). ⛔ Ele **não commita nem cria branch**.

Regras sempre em contexto: [`.claude/rules/git-commits.md`](.claude/rules/git-commits.md) (⛔ nunca commitar na `main`; só o `revisor-codigo` cria e nomeia branch; push só com seu "sim"), [`.claude/rules/code-comments.md`](.claude/rules/code-comments.md) (o padrão é **não** comentar; nunca citar os artefatos do fluxo no código) e [`.claude/rules/writing-skills.md`](.claude/rules/writing-skills.md) (`humanizer` no que vira arquivo, `caveman` no que fica na conversa).

### Skills do projeto (digite `/` para invocar)

- **`/new-use-case`** — scaffold de um use case na API (DTO → domínio → repositório → mapper → service → error → controller → module → spec), seguindo `event`.
- **`/prisma-migration`** — mudança de schema modular + migration + soft delete + sincronizar mapper/DTO.
- **`/new-crud`** — slice da Web (DTO → service → hook React Query → página/form com Yup e `HookForm*`).
- **`/spec-audit`** — reconcilia `specs/` com o código (motor do `/spec --sync`).
- **`/market-research`** — pesquisa com fontes para decidir se uma feature vale a pena (concorrentes, exigência de provedor/lei, custo); grava nota em `specs/research/`.
- **`caveman`** — estilo comprimido para a **conversa**. Nunca em arquivo, código ou commit; o par dela é a `humanizer` (global).
- **`agent-browser`** — dirige o browser para validar fluxos e layout. Exclusiva do `analista-qa`, no `/test`.
- **`vercel-react-best-practices`** — performance React/Next (essencial na frente `(event)`).
- **`frontend-design`** · **`ui-ux-pro-max`** · **`web-design-guidelines`** — direção visual, base de UI/UX e revisão de acessibilidade.
- **`copywriting`** · **`seo-audit`** · **`ai-seo`** — copy, SEO e AI search da landing `(home)`.
- **`brainstorming`** — explora a intenção e fecha o design **antes** de implementar UI nova.
- Agente **`code-reviewer`** — revisão **read-only** avulsa ("revise o diff"), mesmo checklist do `revisor-codigo`, sem editar, sem branch, sem executar o produto.
- Skills globais úteis: `/code-review`, `/security-review`, `/verify`.
