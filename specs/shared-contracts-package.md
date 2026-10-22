---
id: shared-contracts-package
title: Pacote de contratos compartilhados entre API e Web
status: proposed
value: médio
effort: M
audience: interno
area: [packages/contracts, apps/api, apps/web]
source: discovery
depends_on: []
contends_on: [apps/api/Dockerfile, turbo.json, apps/web/src/shared/types/dtos/index.ts]
feature: -
updated: 2026-10-21
---

# Pacote de contratos compartilhados entre API e Web

## Problema

Os tipos que a Web usa para falar com a API são cópia manual dos DTOs da API. Toda mudança de contrato
exige lembrar de atualizar os dois lados no mesmo PR, e o typecheck não pega quando alguém esquece: a Web
compila contra um tipo que a API já não devolve, e o erro aparece em produção, no celular de um convidado.
A regra "contrato no mesmo PR" hoje depende só de revisão humana.

## O que já existe no repo

- `apps/api/src/module/event/dto/event.dto.ts` (65 linhas) e
  `apps/web/src/shared/types/dtos/event/event.ts` (72 linhas) — o mesmo `EventDTO` escrito duas vezes, com
  convenções diferentes (2 × 4 espaços de indentação, `strict: false` × `strict`).
- `apps/web/src/lib/services/auth/types.ts:1-25` — `SignUpResponse`, `SignInResponse` montados à mão sobre
  o envelope `{ data, meta }`.
- `pnpm-workspace.yaml:1-3` — já declara `packages/*`; `packages/` não existe.
- `.github/workflows/ci.yml:29-37` — o filtro `shared` já inclui `packages/**`, então mudança no pacote
  dispara os jobs das duas apps.
- `apps/web/vercel-ignore.sh` — já considera `../../packages` ao decidir se builda.
- `apps/api/Dockerfile:15-31` — copia só `apps/api`; um pacote do workspace não entra na imagem.
- `commitlint.config.js` — o escopo `contracts` já está previsto.
- **Lacuna:** nenhum tipo é compartilhado; não há fonte única do contrato.

## Evidência

- **Operação:** o `CLAUDE.md` da raiz declara o contrato API ↔ Web como a razão do monorepo, e a regra de
  ouro 1 existe porque a sincronização é manual.
- **A pesquisar:** como monorepos NestJS + Next.js costumam compartilhar contrato (pacote de tipos puros ×
  geração a partir do OpenAPI do Swagger × ts-rest/tRPC), com fonte de nível 2–4 (doc do Turborepo, doc do
  NestJS sobre OpenAPI, repositórios de referência). Grave a nota via `/market-research`.

## Proposta — corte de MVP

- [ ] `packages/contracts` (`@qinstante/contracts`, `private: true`) com tipos TypeScript puros, sem
      dependência de runtime: o `BaseDTO`, o envelope `{ data, meta }` e os DTOs de **um** domínio
      (`event`) como piloto.
- [ ] A API devolve tipos compatíveis com o pacote (o `toDTO` do mapper anotado com o tipo do pacote), e a
      Web importa do pacote em vez da cópia local para o domínio piloto.
- [ ] `pnpm check` e o CI pegam a divergência: mudar um campo no pacote quebra o typecheck do lado que não
      acompanhou.
- [ ] A imagem Docker da API e o build da Vercel continuam funcionando com o pacote.

### Regras de negócio

- O pacote só tem tipos. Validação (class-validator na API, Yup na Web) continua em cada app.

### Fora do corte

- Migrar todos os domínios (`user`, `memory`, `billing`): uma tarefa por domínio, depois do piloto.
- Geração automática a partir do Swagger.
- Compartilhar enums de erro ou mensagens.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `packages/contracts` | pacote novo, `tsconfig`, script de `typecheck`/`build` se necessário |
| `apps/api` | dependência do pacote, `toDTO` do domínio piloto tipado com ele, `Dockerfile` copiando o pacote |
| `apps/web` | dependência do pacote, imports do domínio piloto trocados |
| Contrato API ↔ Web | o mesmo, agora com fonte única para `event` |
| Infra/env | `turbo.json` (ordem de build do pacote), `Dockerfile` da API |

## Riscos e trade-offs

- `strict: false` na API e `strict` na Web: um tipo que a Web exige não nulo pode ser preenchido com `null`
  pela API sem o compilador da API reclamar. O pacote reduz a divergência, não a elimina.
- Mudar o `Dockerfile` mexe no deploy automático da API. Erro ali derruba a publicação; precisa de build
  da imagem medido no `/test`.
- Se a feature de trial ainda estiver fora da `main`, os DTOs que ela adiciona ficam fora do piloto e
  precisam ser migrados depois.

## Sinais de pronto

- Alterar um campo de `EventDTO` no pacote sem atualizar a Web faz `pnpm typecheck` falhar.
- A imagem da API builda e sobe com `/health-check` respondendo.
- A Web builda na Vercel sem mudança de Root Directory.

## Perguntas em aberto

- Pacote com `build` (emitindo `.d.ts`) ou consumido direto do fonte TypeScript? — **recomendação:** fonte
  direto (`main` apontando para `src/index.ts`), se o `nest build` e o Turbopack aceitarem; senão, build.
- Esperar a feature de trial entrar na `main` antes de começar? — **recomendação:** sim, para o piloto não
  colidir com os DTOs de auth que ela altera.
