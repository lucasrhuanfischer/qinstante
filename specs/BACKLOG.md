# Backlog de funcionalidades

Índice priorizado das specs em `specs/`. **Esta é a fonte da ordem**; o arquivo de cada spec é a fonte do
conteúdo. Contrato, statuses e frontmatter: [`README.md`](README.md).

`specs/` contém **apenas o que não foi entregue**. Spec concluída é arquivada junto da feature e passa a
constar na seção [Entregues](#entregues).

> **Última auditoria:** 2026-12-15 · **origem:** `/spec --sync` dentro de um `/cycle` · **`main` em:**
> `fa0d3ed` (merge da PR #23).
>
> **O que esta rodada fez:**
> 1. Mediu a defasagem: desde a auditoria de 2026-10-29 entraram na `main` 17 PRs (#7 a #23), e nenhuma tinha
>    sido reconciliada. Cinco specs estavam entregues com o status antigo no arquivo.
> 2. Conferiu no código da `main` o corte de MVP de cada uma, com `CI ok` verde no SHA de merge
>    (`gh api .../commits/<sha>/check-runs`), e arquivou as cinco em `docs/features/<slug>/spec.md`:
>    [`web-seo-baseline`](../docs/features/web-seo-baseline/spec.md) (PR #7),
>    [`event-memory-ownership-checks`](../docs/features/event-memory-ownership-checks/spec.md) (PR #16),
>    [`guest-identity`](../docs/features/guest-identity/spec.md),
>    [`guest-challenges-ranking`](../docs/features/guest-challenges-ranking/spec.md) e
>    [`guest-event-redesign`](../docs/features/guest-event-redesign/spec.md) (as três pela PR #19). Os deploys
>    da API das PRs #16 e #19 falharam no smoke de `/health-check`; o da PR #20 (`ba8fc13`) passou e leva o
>    mesmo código, e o da `fa0d3ed` também passou.
> 3. Registrou a deriva de cada entrega no topo do corte de MVP da spec arquivada. Duas pedem atenção:
>    a reentrada do convidado passou a ser só pelo telefone, sem limite de tentativas (PR #22), e os desafios
>    ganharam o modo lista, padrão em evento novo (PR #20). Ver [Deriva](#deriva-registrada-nesta-rodada).
> 4. Corrigiu os links que o arquivamento quebrou (specs entre si, nota de pesquisa) e marcou como "só na
>    branch" os links para `docs/features/trial-event-and-passwordless-auth/`, que não existe na `main`.
> 5. Reconferiu as correções pontuais contra a `main`: três foram resolvidas por PRs sem spec, uma em parte,
>    e duas pendências de revisão sem dono entraram na tabela.
> 6. Recalculou elegíveis e lotes. `guest-photo-likes` passou a ter a dependência satisfeita.
>
> A `humanizer` não estava instalada nesta máquina; os cortes de estilo foram aplicados à mão.
>
> **Rodadas anteriores:** 2026-12-15 (`/write` de `guest-photo-likes`), 2026-12-11 (`guest-event-redesign`),
> 2026-12-10 (`/write` de `guest-identity` e `guest-challenges-ranking`), 2026-10-29 (`/spec --sync` sobre a
> branch do trial), 2026-10-22 (`/write` retroativo do trial e do SEO) e 2026-10-21 (semeadura inicial).

## Contadores

Sobre as **7 specs em `specs/`**, contadas do frontmatter em 2026-12-15, mais as 5 arquivadas em
`docs/features/`.

| status | qtd |
|--------|-----|
| `proposed` | 4 |
| `approved` | 0 |
| `in-progress` | 2 |
| `done` (arquivadas) | 5 |
| `deferred` | 1 |
| `rejected` | 0 |
| `superseded` | 0 |

**Por audiência (fila):** `organizador` 3 · `convidado` 1 · `admin` 0 · `interno` 3.
**Por esforço:** P 3 · M 4 · G 0. **Por valor:** alto 4 · médio 3 · baixo 0.
**Por origem:** `discovery` 3 · `user` 2 · `finding` 2.

> **Elegíveis: 2 de 7.** [`guest-photo-likes`](guest-photo-likes.md) (`in-progress`, dependência entregue) e
> [`shared-contracts-package`](shared-contracts-package.md) (`proposed`, sem dependência, mas com a
> recomendação estacionada de esperar o trial, D2). As outras quatro dependem de
> `trial-event-and-passwordless-auth`, cuja branch está parada desde 2026-10-29 (ver D14).

> **Lacuna do convidado, reavaliada em 2026-12-15: coberta pela entrega.** Desde 2026-12-11 o convidado tem
> identidade, desafios, ranking e o layout novo na `main`, e `guest-photo-likes` está na fila. A descoberta
> ampla da frente do convidado segue adiada por decisão do usuário (2026-10-29). A pré-condição registrada
> continua aberta: sem bucket S3 de desenvolvimento, nenhum `/test` mede o envio real de foto (ver
> [Infra local](#infra-local-testes-e-processo)).

## Em andamento fora do backlog

Nenhuma feature sem spec em execução.

A branch `api/feat/trial-event-and-passwordless-auth` (`cca8b90`, último commit em 2026-10-29) continua fora da
`main`: 74 commits à frente e 124 atrás. Os commits de carona que ela levava (`2990c49`, hardening da API, e
`b371bb2`, mobile e Tailwind dinâmico) entraram na `main` pela PR #7, junto com o SEO.

`docs/features/guest-photo-likes/` está sendo escrito pelo pipeline nesta rodada; a spec segue `approved`
até o orquestrador marcar o início.

## Ordem recomendada

Respeita `depends_on` e prioriza valor × esforço × custo de adiar.

> **Critério de execução, sem exceção:** o que uma rodada autônoma consegue provar. O `/cycle` não
> provisiona infraestrutura, então spec cujos critérios dependem de conta em provedor volta com parte dos
> critérios 🔒 não verificados.

| # | id | valor · esforço | situação |
|---|----|-----------------|----------|
| 1 | [`guest-photo-likes`](guest-photo-likes.md) | médio · M | `in-progress` (aprovada em 2026-12-15 pelo usuário; em execução no `/cycle`). Dependência `guest-identity` entregue na `main` pela PR #19. Curtidas nas fotos, independentes dos desafios: contagem visível para todos, chip "Mais curtidas", convidado não curte a própria foto, flag ligada por padrão em evento novo e desligável só na edição, download das até 25 mais curtidas no painel. **Escolhida pelo usuário para esta rodada** |
| 2 | [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | alto · M | `in-progress`. Corte construído e testado na branch em 2026-10-29 (pipeline em `docs/features/trial-event-and-passwordless-auth/`, só na branch). Parada há seis semanas, 124 commits atrás da `main`, que mudou o `createEvent`, o `EventForm` e o onboarding nesse meio tempo. A #3 a #5 esperam por ela. Destino depende do usuário (D14) |
| 3 | [`transactional-email-resend`](transactional-email-resend.md) | alto · P | `proposed`, **bloqueada** pelo merge da #2. Operação (conta, DNS, variáveis, entrega) e o remetente `nao-responda@qinstante.com.br` |
| 4 | [`magic-link-rate-limit`](magic-link-rate-limit.md) | alto · P | `proposed`, **bloqueada** pelo merge da #2. Em série depois da #3: as duas alteram `configuration.ts` |
| 5 | [`design-tokens-contrast`](design-tokens-contrast.md) | médio · M | `proposed`, **bloqueada** pelo merge da #2, só porque as telas do trial fazem parte da medição. Abordagem decidida: escurecer o dourado do fundo, texto branco mantido |
| 6 | [`shared-contracts-package`](shared-contracts-package.md) | médio · M | `proposed`, elegível, com a recomendação estacionada de esperar a #2 (D2) |

### Fora da fila

| id | status | motivo |
|----|--------|--------|
| [`stripe-webhook-authentication`](stripe-webhook-authentication.md) | `deferred` | adiada pelo usuário em 2026-10-29; a rota pública do webhook continua aceitando evento forjado até ela voltar à fila. O risco segue em `docs/PRE-PRODUCTION.md` §2 |

## Lotes paralelos

Para rodar o ciclo em 2 ou 3 workspaces do Conductor ao mesmo tempo. Calculado em 2026-12-15 a partir do
`contends_on` de cada spec, lido do disco, pelo algoritmo de
[`/spec-audit` §6](../.claude/skills/spec-audit/SKILL.md): elegíveis → ordem do backlog → guloso por
disjunção → teto de 3. Todos os caminhos declarados existem na `main` `fa0d3ed`.

**A ordem recomendada e estes lotes respondem perguntas diferentes.** A ordem diz *o que vale mais a pena
fazer*; o lote diz *o que pode ser feito junto sem uma spec pisar na outra*. Se você só vai rodar uma
coisa, rode a #1 da ordem.

### Agora

| lote | specs | o que toca (`contends_on`) | por que não colide |
|------|-------|----------------------------|--------------------|
| 1 | `guest-photo-likes`, `shared-contracts-package` | curtidas: `GuestIdentityForm/index.tsx`, `detalhes/(components)/MemoryModal/index.tsx`, `memory.repository.ts`; contratos: `apps/api/Dockerfile`, `turbo.json`, `apps/web/src/shared/types/dtos/index.ts` | os dois conjuntos são disjuntos |

Por que cada spec ficou fora do lote 1:

- **`shared-contracts-package`** está no lote por não colidir, mas a recomendação estacionada (D2) é esperar
  o trial. Na prática, o lote desta rodada é só `guest-photo-likes`.
- **`transactional-email-resend`**, **`magic-link-rate-limit`** e **`design-tokens-contrast`**: sem
  colisão com o lote; barradas pela dependência do trial, que não está na `main`.
- **`trial-event-and-passwordless-auth`**: `in-progress`, fora do cálculo.

**Nota de processo:** só **um** workspace roda a auditoria (`/cycle --audit-only` ou o job de auditoria);
os demais usam `--no-audit`. Sem isso, o `BACKLOG.md` é reescrito por vários agents ao mesmo tempo.

**A ressalva honesta:** lote disjunto em `contends_on` **reduz** conflito, não elimina. As curtidas vão mexer
nos tipos de memória da Web (`apps/web/src/lib/services/memory/types.ts` e, se exportar DTO novo,
`apps/web/src/shared/types/dtos/`), a mesma área que o pacote de contratos reorganiza. Se as duas rodarem
juntas, o pacote de contratos rebaseia depois.

## Deriva registrada nesta rodada

| id | especificado | implementado | leitura |
|----|--------------|--------------|---------|
| `guest-identity` | reentrada com nome e telefone, limite de tentativas por telefone | reentrada só pelo telefone, sem conferir o nome e sem limite (`identifyEventGuest.service.ts:26-30`, commit `808d462`); rota nova `POST /event-guest/lookup` que diz se o telefone existe e devolve o nome público | entrou pela PR #22, mergeada pelo usuário: a spec ficou para trás. O efeito em segurança vai para D15 |
| `guest-challenges-ranking` | um desafio por vez, sorteado | modo `list` (próximos cinco desafios para marcar) padrão em evento novo, `draw` mantido nos antigos (migration `20261211200000_event_challenge_mode_column`); prêmio pedido no onboarding, com switch desligado por padrão | PRs #20 e #23, mergeadas pelo usuário: a spec ficou para trás |
| `event-memory-ownership-checks` | 404 em `GET`/`PUT /event/:id` e nas rotas de memória | também em `DELETE /event/:id`, `PUT /event/:eventId/config/:id` e `GET /event/guest/:id` | o pipeline ampliou o corte para o mesmo defeito; spec curta demais |
| `web-seo-baseline` | `noindex` em `/entrar/magic` | a rota não existe na `main` | o item segue com o trial |

## Precisam de decisão

| # | pergunta | recomendação | por quê |
|---|----------|--------------|---------|
| D12 | Métrica de sucesso dos desafios: mais fotos por convidado em eventos com o recurso e pelo menos 30% dos convidados que enviam foto entrando nos desafios? | confirmar | proposta na spec arquivada de `guest-challenges-ranking`; o recurso já está em produção e ninguém mede |
| D14 | O que fazer com a branch do trial, parada desde 2026-10-29 e 124 commits atrás da `main`? | rebasear sobre a `main` e levar ao merge, ou declarar a spec `deferred` e soltar `design-tokens-contrast` da dependência | três specs da fila esperam por ela, e o conflito cresce a cada PR que mexe em `createEvent`, `EventForm` e onboarding |
| D15 | A reentrada só pelo telefone ficou sem limite de tentativas, e `POST /event-guest/lookup` responde se um telefone está no evento e com que nome. Aceitar como está? | aceitar a reentrada só pelo telefone e pôr um limite por sessão de acesso no `lookup` e no `identify`, como correção pontual | quem tem o QR consegue testar telefones em série e entrar como outro convidado (pontos, "Minhas", e as curtidas que vêm aí). O limite por telefone que existia saiu junto com a conferência do nome |
| D16 | A identificação do convidado está em produção sem a política de privacidade (`docs/PRE-PRODUCTION.md` §8, marcado "antes de ligar a identificação"). Priorizar a página? | sim, antes de `guest-photo-likes` ir para produção | as curtidas levam mais convidados a se identificar; o item depende de advogado para definir o controlador do dado |

Resolvidas nesta rodada: **D13** (quem não participa continua enviando foto anônima) está no código da
`main`, com o envio sem identificação mantido na entrega da PR #19.

## Decisões estacionadas (§5.1)

Decisões que apareceram em duas rodadas com a mesma resposta. Saem do relatório e só voltam quando você
mexer nelas ([`cycle-policy` §5.1](../.claude/cycle-policy.md)).

| # | decisão | resposta registrada | dono | volta quando |
|---|---------|---------------------|------|--------------|
| D2 | Aprovar `shared-contracts-package` agora ou esperar o trial entrar na `main`? | esperar (rodadas de 2026-10-22 e 2026-10-29) | usuário | a branch do trial estiver na `main`, ou D14 decidir outro destino para ela |
| D3 | Aprovar `transactional-email-resend` e `magic-link-rate-limit` juntas, e-mail primeiro? | sim, em série, e-mail primeiro (rodadas de 2026-10-22 e 2026-10-29) | usuário | você triar as duas |

## Dependências e bloqueios

| spec | `depends_on` | situação em 2026-12-15 |
|------|--------------|------------------------|
| [`guest-photo-likes`](guest-photo-likes.md) | `guest-identity` | ✅ satisfeita: entregue na `main` pela PR #19 |
| [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | — | ✅ sem dependência; construída na branch, fora da `main` |
| [`transactional-email-resend`](transactional-email-resend.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita |
| [`magic-link-rate-limit`](magic-link-rate-limit.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita |
| [`design-tokens-contrast`](design-tokens-contrast.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita |
| [`stripe-webhook-authentication`](stripe-webhook-authentication.md) | `trial-event-and-passwordless-auth` | ⏸ `deferred`; a dependência também não está satisfeita |
| [`shared-contracts-package`](shared-contracts-package.md) | — | ✅ sem dependência formal; espera por recomendação (D2) |

## Todas as specs

| id | título | audiência | valor | esforço | status | origem | depende de |
|----|--------|-----------|-------|---------|--------|--------|------------|
| [`guest-photo-likes`](guest-photo-likes.md) | Curtidas nas fotos da galeria do convidado | convidado | médio | M | `in-progress` | user | `guest-identity` |
| [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | Evento trial grátis pela home, com conta sem senha e acesso por magic link | organizador | alto | M | `in-progress` | user | — |
| [`transactional-email-resend`](transactional-email-resend.md) | E-mail transacional em produção via Resend | organizador | alto | P | `proposed` | discovery | ⛔ `trial-event-and-passwordless-auth` |
| [`magic-link-rate-limit`](magic-link-rate-limit.md) | Limite de envio nos endpoints de magic link e cadastro passwordless | interno | alto | P | `proposed` | discovery | ⛔ `trial-event-and-passwordless-auth` |
| [`design-tokens-contrast`](design-tokens-contrast.md) | Contraste de texto dos tokens do design system | organizador | médio | M | `proposed` | finding | ⛔ `trial-event-and-passwordless-auth` |
| [`shared-contracts-package`](shared-contracts-package.md) | Pacote de contratos compartilhados entre API e Web | interno | médio | M | `proposed` | discovery | — |
| [`stripe-webhook-authentication`](stripe-webhook-authentication.md) | Autenticação do webhook de pagamento da Stripe | interno | alto | P | `deferred` | finding | ⛔ `trial-event-and-passwordless-auth` |

## Entregues

Specs concluídas e **arquivadas** junto da feature que as implementou. Conferidas no código da `main`
`fa0d3ed` em 2026-12-15.

| id | entregue em | PR (merge, `CI ok`) | spec arquivada |
|----|-------------|---------------------|----------------|
| `web-seo-baseline` | 2026-10-29 | #7 (`2cb46b4`, verde; deploy verde) | [`docs/features/web-seo-baseline/spec.md`](../docs/features/web-seo-baseline/spec.md) |
| `event-memory-ownership-checks` | 2026-12-11 | #16 (`5306226`, verde; deploy falhou no smoke, o seguinte passou) | [`docs/features/event-memory-ownership-checks/spec.md`](../docs/features/event-memory-ownership-checks/spec.md) |
| `guest-identity` | 2026-12-11 | #19 (`b628f06`, verde; deploy falhou no smoke, o seguinte passou) | [`docs/features/guest-identity/spec.md`](../docs/features/guest-identity/spec.md) |
| `guest-challenges-ranking` | 2026-12-11 | #19 (`b628f06`, idem) | [`docs/features/guest-challenges-ranking/spec.md`](../docs/features/guest-challenges-ranking/spec.md) |
| `guest-event-redesign` | 2026-12-11 | #18 na branch da #19, que levou à `main` (`b628f06`, idem) | [`docs/features/guest-event-redesign/spec.md`](../docs/features/guest-event-redesign/spec.md) |

## Tarefas diretas entregues (sem spec)

PRs mergeadas na `main` sem spec nem pasta em `docs/features/`. `CI ok` lido do SHA de merge.

| PR | o que entregou | merge | `CI ok` |
|----|----------------|-------|---------|
| #7 (carona) | hardening da API (`2990c49`), mobile e Tailwind dinâmico (`b371bb2`), posse no delete de memória, mensagem de rede em pt-BR, compose com `name: qinstante`, correção do Polaroid | `2cb46b4` | verde |
| #8 | `@nestjs/swagger` preso ao TypeScript do workspace | `b0e7891` | verde (deploy cancelado) |
| #9 | dias de acesso antes do preço na tabela de planos | `6e05d11` | sem check no SHA (CI cancelado) |
| #10 | eventos concluídos quando o acesso do convidado expira | `90af73b` | sem check no SHA (CI cancelado) |
| #11, #12, #13 | gestão de usuários pelo admin (troca de senha, ordenação, exclusão) e download em lotes de 25 fotos | `91f736a`, `bc5433a`, `8c4c838` | verde |
| #14 | onboarding de criação de evento passo a passo | `cc9665e` | verde |
| #15 | moldura do celular visível no escuro na prévia do convidado | `d2cb07e` | verde |
| #20 | modo lista dos desafios, câmera pela linha do desafio, prévia da foto refeita | `ba8fc13` | verde; deploy verde |
| #21 | Polaroid em tela pequena e formulário do evento reorganizado | `1dfb41c` | verde |
| #22 | prévia do onboarding no estilo do convidado, reentrada só pelo telefone, upload antes da transação, mensagem de timeout do proxy em pt-BR | `bcb22cb` | verde; deploy verde |
| #23 | prêmio dos desafios no onboarding, fundo da página do convidado | `fa0d3ed` | verde; deploy verde |

## Achados: correções pontuais, não specs

A auditoria e as revisões anotam aqui, com `arquivo:linha`, o que é pequeno demais para spec. Os caminhos
valem para a `main` `fa0d3ed`, salvo os marcados "só na branch" (a do trial).

**Critério usado em 2026-10-29 para separar spec de correção pontual.** Vira spec o que precisa competir por
prioridade com as outras specs: falha de segurança com exposição em produção, mudança de contrato em várias
rotas, decisão de produto ou visual, ou coordenação de operação no deploy. Fica aqui o que é localizado,
cabe em menos de um dia e não pede decisão de produto, mesmo quando leva uma migration aditiva.

### API

| achado | onde | correção sugerida | situação |
|--------|------|-------------------|----------|
| Trial pela API com a flag desligada (R3): `POST /event` com `isTrial=true` cria trial para qualquer conta logada mesmo com `TRIAL_SIGNUP_ENABLED` desligada | `createEvent.service.ts` (só na branch) | se a flag tiver de desligar a feature inteira, `createEvent` recusa `isTrial` com ela desligada | registrado em 2026-10-29, aceito pelo usuário no `/review` |
| A conversão do trial não é registrada (D3): `Event.endTrial()` apaga `is_trial` e nada guarda que o evento foi trial | `event.ts`, `event.prisma` (só na branch) | coluna anulável `trial_converted_at` em migration aditiva, preenchida pelo `endTrial` | registrado em 2026-10-29 |
| Token do magic link em texto puro | `magicLink.repository.ts` (só na branch) | gravar e buscar o sha256 do token | registrado em 2026-10-29 |
| Exclusão de conta com magic link falha: FK `magic_link_user_id_fkey` com `ON DELETE RESTRICT`. Com a exclusão de usuário pelo admin já na `main` (PR #13), o defeito aparece assim que o trial entrar | migration do trial (só na branch) | migration nova com `CASCADE`, ou o `deleteUser` apagando os links antes | registrado em 2026-10-29; reconferido em 2026-12-15 |
| Frase do trial vencido só aparece com `?t=` na URL | `jwtEventAuth.guard.ts`, `validateEventAccess.service.ts` (só na branch) | responder `TRIAL_ACCESS_EXPIRED` com `code` para trial fora da janela | registrado em 2026-10-29 |
| E-mail em claro na tabela `log` nas rotas públicas de auth (`/auth/sign-in` na `main`; `/auth/magic-link` e `/auth/sign-up-passwordless` na branch). `phone` já é mascarado; `email` não | `apps/api/src/shared/interceptors/logRequest.interceptor.ts:16-25` | acrescentar `email` a `SENSITIVE_KEYS` | registrado em 2026-10-29; continua aberto em 2026-12-15 |
| Cadastro sem senha: pedidos simultâneos dão 500 em vez de 409, e o e-mail sai dentro da transação | `signUpPasswordless.service.ts` (só na branch) | tratar a unicidade como 409 e enviar o e-mail depois do commit | registrado em 2026-10-29 |
| Drift entre schema e migrations: `event_payment_id_key` e `plan_type_key` existem no schema e em nenhuma migration, e `event_slug_unique_active` é parcial na migration e total no schema. O próximo `migration:create` vai propor os três de novo, e o de slug sem o `WHERE` quebra a reutilização de slug de evento excluído | `apps/api/prisma/schema/event.prisma:5,34`, `apps/api/prisma/schema/billing.prisma:24` | tirar o `@@unique([slug])` do schema e manter só a migration; criar os outros dois índices em migration própria depois de conferir duplicatas em produção | pendência sem dono da revisão de `guest-identity` (2026-12-10), registrada em 2026-12-15. Afeta quem gerar a próxima migration, inclusive `guest-photo-likes` |
| ~~Admin sem `userId` no `PUT /event/:id` vira dono do evento~~ | `updateEvent.controller.ts:40` | — | resolvido na `main`: o admin usa o `userId` do corpo, e o service mantém o dono quando ele vem vazio |

### Web

| achado | onde | correção sugerida | situação |
|--------|------|-------------------|----------|
| `EventForm` gera slug sem tirar acento: "Jô" gera um slug com "ô", que a API recusa | `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventForm/index.tsx:46` | usar um `slugify` que tire acento (o helper existe só na branch do trial) | continua aberto em 2026-12-15 |
| ~~Proxy da Web com a API fora do ar responde "fetch failed" em inglês~~ | `apps/web/src/app/api/v1/[...path]/route.ts:179-194` | — | resolvido pela PR #22 (`4cb51b0`): timeout e falha de conexão respondem em pt-BR |
| "1 fotos": plural fixo | `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventCard/index.tsx:135,170`, `eventos/(pages)/[id]/detalhes/page.tsx:200` | singular para 1 | em parte: a galeria do convidado já trata o singular (`GalleryHeader/index.tsx:17-22`); o painel não |
| A 320 px, "Receber link de acesso por e-mail" quebra no hífen | `/entrar` (só na branch) | hífen inseparável ou `whitespace-nowrap` | registrado em 2026-10-29 |
| Avisos de hidratação em dev: id aleatório do `InstagramEmbed`, `<div>` dentro de `<p>` no `subTitle` do `Container`, `<details>` do FAQ | `apps/web/src/app/(home)/components/Home.tsx:177`, `apps/web/src/shared/components/ui/container/index.tsx:23`, `apps/web/src/app/(home)/components/Faq/index.tsx:8` | id estável no embed; `subTitle` em `<div>`; `suppressHydrationWarning` no `<details>` (opcional) | continua aberto em 2026-12-15 |
| Chunk de 810 KB com o barrel do antd na home e no painel | build (`.next/static/chunks/`) | descobrir qual import puxa o barrel e importar por caminho | registrado em 2026-10-29; não remedido nesta rodada |
| Imagem OG: logo de 512x512 e capa declarados como 1200x630 | `apps/web/src/shared/seo/metadata.ts:108-109,129-130` | arte de 1200x630 e dimensões reais. Precisa de arte | continua aberto em 2026-12-15 |
| `/_not-found` sai com duas meta robots | `apps/web/src/shared/seo/metadata.ts:87-89` | não emitir robots no layout em 404 | opcional |
| Hero da home, decisões visuais aceitas como estão | `Home.tsx` | se voltar ao tema: `sm:` nos véus, parágrafo mais curto, parada intermediária no degradê | aceito pelo usuário em 2026-10-29 |
| ~~Botão flutuante de tema sem nome acessível~~; `/entrar` com dois `h1` | `apps/web/src/shared/components/ui/themeToggleButton/index.tsx:17`; `/entrar` (só na branch) | um só `h1` em `/entrar` quando o trial entrar | botão resolvido na `main` (`aria-label="Alternar tema"`); o `h1` duplo é da branch do trial |

### Infra local, testes e processo

| achado | onde | correção sugerida | situação |
|--------|------|-------------------|----------|
| O compose monta o bind em `/var/lib/postgresql3/data`, que o Postgres não usa, e o `.env` local de quem copiou o antigo aponta para o mesmo caminho do Postgres de outro projeto | `apps/api/docker-compose.db.yml:14`, `apps/api/.env.example:9` | destino do bind corrigido e valor próprio do projeto no `.env.example` | continua aberto em 2026-12-15 |
| `pnpm dev:api` passa pelo Turbo, que não repassa variável da linha de comando | `package.json:10`, `turbo.json:97-103` | documentar que a variável vai no `.env`, ou `passThroughEnv` no `dev` | continua aberto em 2026-12-15 |
| e2e instável em paralelo: os workers do Jest dividem o banco | `apps/api/jest.config-e2e.ts` | `--runInBand` ou `testTimeout` maior, e `$disconnect` no `afterAll` | o job `API · e2e (Postgres)` passou nos merges #16, #19 e #20; segue em observação |
| Sem bucket S3 de desenvolvimento: o `/test` não mede upload | `apps/api/.env` (local), `apps/api/.env.example:12-15` | bucket de desenvolvimento com ciclo de vida curto e credencial própria | continua aberto; nas quatro features do convidado o envio real ficou 🔒 |
| O valor `feature: -` quebra o parse YAML estrito (js-yaml 4.1.0) | `specs/README.md:106`, `specs/TEMPLATE.md:12` e a linha `feature:` de seis specs da fila | trocar por `feature: "-"` no README, no template e nas specs, na mesma mudança | continua aberto em 2026-12-15 |
| Os planos das features apontam para a spec com um `../` a mais (`../../../../specs/<id>.md` a partir de `docs/features/<slug>/analyze/`), e o alvo agora é `../spec.md` | `docs/features/*/analyze/plan.md:3`, `docs/features/web-seo-baseline/review/review.md:4` | trocar pelo caminho da spec arquivada | registrado em 2026-12-15; fora do escopo de escrita da auditoria |
| `docs/PRE-PRODUCTION.md` atrasado em relação ao deploy: §3 (download sem autenticação) e §9 (FKs em `memory`) já foram para produção (deploy `ba8fc13` verde) e as verificações pós-deploy estão sem marcar; §8 (política de privacidade) era pré-condição da identificação, que já está no ar | `docs/PRE-PRODUCTION.md` §3, §8, §9 | rodar as verificações de §3 e §9 em produção e marcar; §8 vai para D16 | registrado em 2026-12-15 |

## Lacunas avaliadas e **não** especificadas

Nenhuma ainda. O `/spec` registra aqui o que considerou e descartou, com o motivo, para não repropor.
