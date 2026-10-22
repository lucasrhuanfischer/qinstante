---
name: prisma-migration
description: Workflow de schema e migration da API (apps/api) (Qinstante) — Prisma 6 + PostgreSQL com schema MODULAR (prisma/schema/*.prisma) e soft delete. Use quando o usuário pedir "adicionar coluna/tabela", "criar migration", "mudar o schema do banco", "novo model Prisma", ou ao tocar qualquer arquivo .prisma. Cobre onde declarar models, gerar/aplicar migration com segurança e sincronizar mapper/DTO.
---

# Schema & migrations (API (apps/api))

> 📁 **Monorepo:** todos os caminhos abaixo (`src/`, `prisma/`, …) são relativos a `apps/api/`. Rode os comandos `pnpm` dentro de `apps/api` ou com `pnpm --filter @qinstante/api <script>` na raiz.

Guia do fluxo de banco deste repo. Antes, leia o `apps/api/CLAUDE.md` (persistência). O Prisma 6.9.0 é o binário local de `apps/api` (`pnpm --filter @qinstante/api exec prisma ...`); nunca `pnpx prisma@x`.

> ⚠️ **Produção:** as migrations rodam **sozinhas** no deploy (`prisma migrate deploy` no start do container, a cada merge na `main` que mexa na API). Migration precisa ser segura para rodar com a versão anterior da API ainda no ar por alguns minutos: prefira mudanças aditivas (coluna nova com default/nullable, tabela nova); remoção ou renome de coluna vai em duas etapas (deploy que para de usar → deploy que remove). Nunca edite uma migration já aplicada.

> ⚠️ **Regra de ouro:** migrations **alteram o banco** — `migration:run`/`migration:deploy` **nunca** rodam sem aval explícito do usuário. Gerar o SQL (`migration:create`) é seguro e não aplica nada.

## 1. Onde declarar models — schema MODULAR

- O `prisma/schema.prisma` tem **só** `generator` + `datasource`. O comentário no topo é explícito: **"DO NOT ADD MODELS HERE. USE MODULAR FILES IN /schema/\*.prisma"**.
- Models vão em `prisma/schema/<dominio>.prisma`: `event.prisma`, `billing.prisma`, `memory.prisma`, `shared.prisma`, `user.prisma`. Crie um arquivo novo por domínio quando fizer sentido.
- Convenção: nome do model termina em **`Model`** (`EventModel`, `MemoryModel`…), PK `id` em UUID. Relacione com os models existentes seguindo o padrão do arquivo vizinho.
- Colunas de soft delete/auditoria (`createdAt`, `updatedAt`, `deletedAt`) seguem o padrão dos models atuais — copie de um model existente para manter tipos/defaults.

## 2. Fluxo de mudança de schema

1. **Edite** o `.prisma` correto em `prisma/schema/`.
2. **Formate:** `pnpm exec prisma format` (alinha o schema; o hook de PostToolUse **não** formata `.prisma`).
3. **Gere a migration (sem aplicar):** `pnpm migration:create` → `prisma migrate dev --create-only`. Isso cria a pasta em `prisma/migrations/` com o **SQL** — **revise o SQL** (drops/alters destrutivos, NOT NULL sem default em tabela populada, índices).
4. **Regenere o client:** `pnpm generate` (atualiza tipos do `@prisma/client`).
5. **Aplique** (só com aval do usuário): `pnpm migration:run` → `prisma migrate deploy && prisma generate`. Em dev local, garanta o banco no ar (`pnpm up:db`).

> Para apenas regenerar tipos após editar schema sem migrar, `pnpm generate` basta para o `tsc` enxergar os novos campos.

## 3. Sincronize as camadas de domínio (essencial)

Mudou o model? **Atualize na mesma leva** (senão o build/teste quebra ou o campo "some"):

- **Mapper** (`mappers/<recurso>.mapper.ts`): adicione o campo em `toPersistence` (grava no banco) **e** `toDomain` (reconstrói) **e** `toDTO` (expõe ao cliente) conforme aplicável. Campos opcionais usam os helpers `toDomainOrUndefined`/`UniqueEntityID.createOrUndefined`.
- **Entity de domínio** (`domain/`): novo getter/setter sobre `props`; se for invariante, valide na factory `create()` com `Guard`.
- **DTO** (`dto/<recurso>.dto.ts` e DTOs de use case): inclua o campo onde deve aparecer na API.
- **Tipos/enums** (`shared/types/<dominio>/`): se a coluna é enum, declare o `XxxEnum` aqui e use no Mapper/DTO.
- **Fakes de teste** (`repositories/tests/entities/fakeX.ts`): inclua o campo para os specs continuarem válidos.

## 4. Soft delete — não reinvente

- Repos com `usesSoftDelete = true` já transformam `delete()` em `update { deletedAt }` e o `BaseRepository.manager()` injeta `deletedAt: null` em **todos** os finds via Proxy.
- **Não** adicione `where: { deletedAt: null }` manualmente, e **não** crie coluna de "ativo" paralela — use `deletedAt`.
- Para realmente listar deletados (raro), seria preciso contornar o `manager()` — confirme a necessidade com o usuário antes.

## 5. Seed

- `pnpm seed:run` → `ts-node prisma/seed.ts` (config em `package.json > prisma.seed`). Estrutura de apoio em `prisma/seeding/`. Atualize o seed se a tabela nova precisar de dados base.

## 6. Checklist

- [ ] Model no arquivo modular certo (`prisma/schema/*.prisma`), **não** em `schema.prisma`; nome `XxxModel`.
- [ ] `prisma format` rodado; SQL da migration revisado (sem destrutivo acidental).
- [ ] `pnpm generate` rodado; `pnpm --filter @qinstante/api typecheck` passa com os novos campos.
- [ ] Mapper (toDomain/toPersistence/toDTO), Entity, DTO e fakes sincronizados.
- [ ] `migration:run` **só** após aval do usuário; banco no ar (`pnpm up:db`) em dev.
- [ ] `pnpm test` passando.
