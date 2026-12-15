# Backlog de funcionalidades

Índice priorizado das specs em `specs/`. **Esta é a fonte da ordem**; o arquivo de cada spec é a fonte do
conteúdo. Contrato, statuses e frontmatter: [`README.md`](README.md).

`specs/` contém **apenas o que não foi entregue**. Spec concluída é arquivada junto da feature e passa a
constar na seção [Entregues](#entregues).

> **Rodada de 2026-12-15 (`/write`):** entrou [`guest-photo-likes`](guest-photo-likes.md), curtidas nas
> fotos da galeria do convidado, com chip "Mais curtidas" e download das mais curtidas no painel. A ideia é
> do usuário, que fechou as decisões de produto na entrevista. A spec depende de `guest-identity` e entra na
> ordem como #7, logo depois da cadeia do convidado (#4 a #6), que já está construída; na prática, é a
> próxima entrega nova depois de `event-memory-ownership-checks`. Sem pesquisa nova: reaproveitada a nota
> [`research/guest-gamification.md`](research/guest-gamification.md). Os contadores foram recontados do
> frontmatter e passaram a incluir `guest-event-redesign`, que faltava na contagem anterior. O status das
> outras specs não foi reauditado nesta rodada.
>
> **Rodada de 2026-12-10 (`/write`):** entraram duas specs com o convidado como público, a
> partir de uma ideia do usuário (desafios fotográficos e ranking na tela do QR code):
> [`guest-identity`](guest-identity.md), a identificação por nome e telefone que serve de fundação, e
> [`guest-challenges-ranking`](guest-challenges-ranking.md), que depende dela. O usuário aprovou as duas na mesma rodada. Elas entram na ordem logo
> depois de `event-memory-ownership-checks`, por decisão do usuário. Nota de pesquisa nova:
> [`research/guest-gamification.md`](research/guest-gamification.md). O resto do backlog não foi reauditado
> nesta rodada.
>
> **Última auditoria:** 2026-10-29 · **origem:** `/spec --sync` · **`main` em:** `239008f` · **branch auditada:**
> `api/feat/trial-event-and-passwordless-auth` (`8edbcfa`, 71 commits à frente da `main`, nenhum pushado:
> `git branch -r --contains HEAD` não devolve nada).
>
> **O que esta rodada fez:**
> 1. Conferiu no código as duas specs `in-progress`. O corte inteiro de
>    [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) e de
>    [`web-seo-baseline`](web-seo-baseline.md) está construído e passou pelo `/test` na branch, mas nada está
>    na `main` (`git grep` na `main` por `signUpPasswordless`, `isTrial`, `faqItems` e `X-Robots-Tag` não
>    encontra nada). As duas continuam `in-progress` e **nada foi arquivado**.
> 2. Reescreveu as duas specs para refletir as decisões do pipeline (deriva aceita pelo usuário): no trial, a
>    conversão aceita `pending_payment`, a janela do convidado é `min(7, accessDays)`, o CTA segue a flag
>    `TRIAL_SIGNUP_ENABLED`, o teto conta fotos apagadas e ocultas e o delete de memória checa dono; no SEO,
>    a página de evento não emite `og:url` (DS1), ganhou o cabeçalho `X-Robots-Tag` e o hero foi ajustado.
> 3. Reduziu [`transactional-email-resend`](transactional-email-resend.md) ao delta de operação (conta,
>    DNS, variáveis e verificação de entrega). Com a decisão do remetente (item 8), a spec voltou a alterar
>    `configuration.ts` e o `.env.example`.
> 4. Atualizou [`magic-link-rate-limit`](magic-link-rate-limit.md): o consumo atômico do link entrou na
>    branch, o limite de envio não. Achado novo: `POST /auth/magic-link` não depende da flag do trial, então
>    o SMTP configurado já abre a cota para abuso.
> 5. Escreveu três specs `proposed` a partir dos follow-ups do pipeline:
>    [`event-memory-ownership-checks`](event-memory-ownership-checks.md),
>    [`stripe-webhook-authentication`](stripe-webhook-authentication.md) e
>    [`design-tokens-contrast`](design-tokens-contrast.md), com as notas de pesquisa
>    [`research/api-authorization-and-webhooks.md`](research/api-authorization-and-webhooks.md) e
>    [`research/wcag-contrast.md`](research/wcag-contrast.md). Achado novo desta auditoria: `GET /memory`
>    não tem guard e devolve fotos ocultas de qualquer evento.
> 6. Registrou os demais follow-ups como correções pontuais (ver [Achados](#achados-correções-pontuais-não-specs)).
> 7. Moveu as decisões D2 e D3, que apareceram pela segunda vez com a mesma resposta, para
>    [Decisões estacionadas](#decisões-estacionadas-51).
> 8. Aplicou as decisões da triagem do usuário em 2026-10-29: `event-memory-ownership-checks` segue
>    `proposed` e absorveu o 400 ao editar evento pelo painel (saiu da tabela de pontuais);
>    `stripe-webhook-authentication` foi adiada (`deferred`); `design-tokens-contrast` tem a abordagem
>    decidida (escurecer o dourado do fundo, texto branco mantido); a descoberta do convidado fica para
>    depois; o remetente do e-mail é `nao-responda@qinstante.com.br`, o que devolveu código (e
>    `configuration.ts`) a `transactional-email-resend`.
>
> **Rodadas anteriores:** 2026-10-22 (`/write` retroativo do trial e do SEO) e 2026-10-21 (semeadura inicial,
> três specs `discovery`).

## Contadores

Sobre as **12 specs em `specs/`**, contadas do frontmatter em 2026-12-15. Nenhuma spec arquivada em
`docs/features/`.

| status | qtd |
|--------|-----|
| `proposed` | 4 |
| `approved` | 4 |
| `in-progress` | 3 |
| `done` (arquivadas) | 0 |
| `deferred` | 1 |
| `rejected` | 0 |
| `superseded` | 0 |

**Por audiência:** `organizador` 4 · `convidado` 4 · `admin` 0 · `interno` 4.
**Por esforço:** P 4 · M 7 · G 1. **Por valor:** alto 6 · médio 6 · baixo 0.
**Por origem:** `discovery` 3 · `user` 6 · `finding` 3.

> **Elegíveis: 1 de 12**, `shared-contracts-package`, a única `proposed` com `depends_on` vazio; a própria
> spec recomenda esperar o trial (D2, estacionada). `guest-identity` depende de
> `event-memory-ownership-checks`, e `guest-challenges-ranking` depende de `guest-identity`. As outras quatro
> `proposed` dependem de
> `trial-event-and-passwordless-auth`, que não está na `main`, e `stripe-webhook-authentication` está
> `deferred`. **O próximo passo do backlog é o merge da branch**, não uma spec. `guest-photo-likes` depende de
> `guest-identity`, que ainda consta como `approved` aqui; a contagem de elegíveis não foi refeita contra o
> código nesta rodada.

> **Lacuna do backlog, reavaliada em 2026-12-10: parcialmente coberta.** Desde o `/write` de 2026-12-10,
> duas specs têm o **convidado** como público (`guest-identity` e `guest-challenges-ranking`). A descoberta
> ampla da frente do convidado continua adiada. O texto abaixo é de 2026-10-29.
>
> Em 2026-10-29, nenhuma spec tinha o **convidado** como
> público. Os únicos itens da frente `(event)` são correções pontuais (frase do trial vencido para quem
> volta pelo cookie), a galeria vazia ilegível no escuro, que entrou em `design-tokens-contrast`, e dois
> buracos de segurança que expõem as fotos dele (`event-memory-ownership-checks`).
>
> **Decisão do usuário em 2026-10-29:** não rodar a descoberta do convidado agora. A lacuna fica registrada,
> com uma pré-condição para quando ela voltar: provisionar um bucket S3 de desenvolvimento (correção
> pontual em [Infra local](#infra-local-testes-e-processo)). Hoje o `.env` local aponta para o bucket de
> produção, e nenhum `/test` consegue medir o envio de foto, que é a ação principal do convidado.

## Em andamento fora do backlog

Nenhuma feature. A branch `api/feat/trial-event-and-passwordless-auth` leva também os commits de carona
`2990c49` (hardening da API, webhook idempotente, soft delete em `memory`) e `b371bb2` (mobile e Tailwind
dinâmico), revisados na seção "Carona da branch" do
[`review.md`](../docs/features/trial-event-and-passwordless-auth/review/review.md). Quando a branch entrar na
`main`, eles vão para [Tarefas diretas entregues](#tarefas-diretas-entregues-sem-spec).

## Ordem recomendada

Respeita `depends_on` e prioriza valor × esforço × custo de adiar. As #4 e #5 entraram logo depois da #3 por decisão do usuário em 2026-12-10, apesar de valerem menos que a
#8 e a #9: o usuário quer a frente do convidado antes da operação de e-mail. As #1 e #2 estão `in-progress`, com o
pipeline completo em `docs/features/<id>/`; falta o merge.

> **Critério de execução, sem exceção:** o que uma rodada autônoma consegue provar. O `/cycle` não
> provisiona infraestrutura, então spec cujos critérios dependem de conta em provedor volta com parte dos
> critérios 🔒 não verificados.

| # | id | valor · esforço | situação |
|---|----|-----------------|----------|
| 1 | [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | alto · M | `in-progress` (feature [`trial-event-and-passwordless-auth`](../docs/features/trial-event-and-passwordless-auth/STATE.md), etapas até `test` em `done`). Corte construído e testado na branch; falta o merge. A #3 a #6 esperam por ela |
| 2 | [`web-seo-baseline`](web-seo-baseline.md) | médio · P | `in-progress` (feature [`web-seo-baseline`](../docs/features/web-seo-baseline/STATE.md), etapas até `test` em `done`). Mesma branch da #1, entra na `main` junto. Search Console e Sharing Debugger ficam 🔒 até o deploy |
| 3 | [`event-memory-ownership-checks`](event-memory-ownership-checks.md) | alto · M | `approved` em 2026-12-10, construída sobre a `main` sem esperar a #1 (decisão do usuário). Vulnerabilidade que já está em produção: qualquer conta lê ou edita evento alheio pelo id, e `GET /memory` sem login devolve fotos ocultas. Inclui o 400 ao editar evento pelo painel, a reproduzir na `main`. Vem antes de ligar a flag do trial, que barateia a criação de conta. Se o merge atrasar, `GET /memory` e o download podem começar antes |
| 4 | [`guest-identity`](guest-identity.md) | alto · M | `approved` (`/write` de 2026-12-10), depende da #3 (em construção). Nome + telefone sem verificação, reentrada com limite de tentativas por telefone, desclassificação, telefone anonimizado quando o acesso expira. Fundação da #5 e de recursos futuros do convidado. Posição decidida pelo usuário |
| 5 | [`guest-challenges-ranking`](guest-challenges-ranking.md) | médio · G | `approved` (`/write` de 2026-12-10), **bloqueada** pela #4. Desafios em ordem aleatória por convidado, 1 ponto por desafio, ranking top 10, prêmio em texto livre. Valor médio: 1 de 5 concorrentes verificados tem o recurso, e nenhum publica efeito em número de fotos |
| 6 | [`guest-event-redesign`](guest-event-redesign.md) | médio · M | `in-progress` (feature [`guest-event-redesign`](../docs/features/guest-event-redesign/STATE.md)), aprovada em 2026-12-11 pelo usuário, depende da #5. Novo layout do convidado (início com capa, barra inferior fixa, galeria com filtros, ranking em folha) e contagem de convidados identificados só no painel |
| 7 | [`guest-photo-likes`](guest-photo-likes.md) | médio · M | `approved` (`/write` de 2026-12-15, aprovada pelo usuário), depende da #4. Curtidas nas fotos, independentes dos desafios: contagem visível para todos, chip "Mais curtidas", convidado não curte a própria foto, flag ligada por padrão em evento novo e desligável só na edição, download das até 25 mais curtidas no painel. Posição decidida pelo usuário: próxima entrega nova depois da #3 |
| 8 | [`transactional-email-resend`](transactional-email-resend.md) | alto · P | `proposed`, **bloqueada** pelo merge da #1. Operação (conta, DNS, variáveis, entrega) mais a troca do remetente padrão para `nao-responda@qinstante.com.br`. É o que permite ligar o trial em produção |
| 9 | [`magic-link-rate-limit`](magic-link-rate-limit.md) | alto · P | `proposed`, **bloqueada** pelo merge da #1. Logo depois da #8, em série: as duas alteram `configuration.ts`, e com SMTP configurado `POST /auth/magic-link` gasta cota mesmo com o trial desligado |
| 10 | [`design-tokens-contrast`](design-tokens-contrast.md) | médio · M | `proposed`, **bloqueada** pelo merge da #1 (as telas do trial fazem parte da medição). Abordagem decidida: escurecer o dourado do fundo, texto branco mantido |
| 11 | [`shared-contracts-package`](shared-contracts-package.md) | médio · M | `proposed`, elegível, mas a recomendação estacionada é esperar a #1 entrar na `main` (D2) |

### Fora da fila

| id | status | motivo |
|----|--------|--------|
| [`stripe-webhook-authentication`](stripe-webhook-authentication.md) | `deferred` | adiada pelo usuário em 2026-10-29 na triagem do `/spec --sync`; a rota pública do webhook continua aceitando evento forjado até ela voltar à fila. O risco segue descrito em `docs/PRE-PRODUCTION.md` §2 |

## Lotes paralelos

Para rodar o ciclo em 2 ou 3 workspaces do Conductor ao mesmo tempo. Calculado em 2026-10-29 a partir do
`contends_on` de cada spec, lido do disco, pelo algoritmo de
[`/spec-audit` §6](../.claude/skills/spec-audit/SKILL.md): elegíveis → ordem do backlog → guloso por
disjunção → teto de 3. Todos os caminhos declarados existem no disco.

**A ordem recomendada e estes lotes respondem perguntas diferentes.** A ordem diz *o que vale mais a pena
fazer*; o lote diz *o que pode ser feito junto sem uma spec pisar na outra*. Se você só vai rodar uma
coisa, rode a #1 da ordem.

### Agora

**Elegíveis: 1 de 10.** Só `shared-contracts-package`, com a recomendação estacionada de esperar (D2). Não há
lote para rodar antes do merge da branch.

| lote | specs | o que toca (`contends_on`) | por que não colide |
|------|-------|----------------------------|--------------------|
| 1 | `shared-contracts-package` | `apps/api/Dockerfile`, `turbo.json`, `apps/web/src/shared/types/dtos/index.ts` | spec única |

### Projeção para depois do merge da branch

Vale só quando `trial-event-and-passwordless-auth` estiver na `main`. A próxima auditoria recalcula.
`stripe-webhook-authentication` não entra: está `deferred`. `guest-identity` e `guest-challenges-ranking`
também não: dependem de `event-memory-ownership-checks` e, a segunda, de `guest-identity`. O mesmo vale
para `guest-photo-likes`, que depende de `guest-identity`. Os `contends_on` dessas specs não foram cruzados
com os lotes abaixo; a próxima auditoria recalcula.

| lote | specs | o que toca (`contends_on`) | por que não colide |
|------|-------|----------------------------|--------------------|
| 1 | `event-memory-ownership-checks`, `transactional-email-resend`, `design-tokens-contrast` | posse: `updateEvent.service.ts`, `downloadMemories.controller.ts`, `listMemories.controller.ts`; e-mail: `configuration.ts`, `apps/api/.env.example`; contraste: `globals.css`, `ui/button/index.tsx` | os três conjuntos são disjuntos |
| 2 | `magic-link-rate-limit`, `shared-contracts-package` | limite: `configuration.ts`, `main.ts`, `[...path]/route.ts`; contratos: `Dockerfile`, `turbo.json`, `dtos/index.ts` | os dois conjuntos são disjuntos |

Por que cada spec ficou fora do lote 1 da projeção:

- **`magic-link-rate-limit`**: colide com `transactional-email-resend` em
  `apps/api/src/shared/config/configuration.ts` (o e-mail troca o remetente padrão; o limite lê os tetos por
  env). Roda em série, depois do e-mail, que é também a ordem estacionada em D3.
- **`shared-contracts-package`**: sem colisão no `contends_on`; ficou fora pelo teto de 3 e pela
  recomendação de esperar (D2). O piloto é o domínio `event`, que `event-memory-ownership-checks` também
  mexe nos use cases.

**Nota de processo:** só **um** workspace roda a auditoria (`/cycle --audit-only` ou o job de auditoria);
os demais usam `--no-audit`. Sem isso, o `BACKLOG.md` é reescrito por vários agents ao mesmo tempo.

**A ressalva honesta:** lote disjunto em `contends_on` **reduz** conflito, não elimina. A correção pontual do
"fetch failed" do proxy mexe em `[...path]/route.ts`, o mesmo arquivo de `magic-link-rate-limit`: rode as
duas em série. E, se a correção do 400 de `event-memory-ownership-checks` for no `buildFormData`
(`apps/web/src/shared/utils/helpers/formDataHelper.ts`), ela atinge todo formulário com `FormData`.

## Precisam de decisão

| # | pergunta | recomendação | por quê |
|---|----------|--------------|---------|
| D1 | ~~Aprovar `trial-event-and-passwordless-auth`?~~ Aprovada em 2026-10-22 | — | — |
| D4 | ~~Aprovar `web-seo-baseline`?~~ Aprovada em 2026-10-22 | — | — |
| D6 | ~~Aprovar `stripe-webhook-authentication`?~~ Adiada (`deferred`) pelo usuário em 2026-10-29 | — | a pergunta sobre a assinatura `stripe-signature` fica na spec até ela voltar à fila |
| D7 | ~~Abordagem de contraste?~~ Decidido em 2026-10-29: escurecer o dourado do fundo, texto branco mantido | — | registrado em `design-tokens-contrast` |
| D8 | ~~O 400 ao editar evento?~~ Decidido em 2026-10-29: entra em `event-memory-ownership-checks`, com reprodução na `main` antes da correção | — | — |
| D9 | ~~Rodar `/spec` focado no convidado?~~ Decidido em 2026-10-29: não agora; pré-condição registrada (bucket S3 de dev) | — | ver a lacuna em [Contadores](#contadores) |
| D10 | ~~Remetente do e-mail?~~ Decidido em 2026-10-29: `nao-responda@qinstante.com.br` | — | registrado em `transactional-email-resend` |
| D12 | Métrica de sucesso dos desafios: mais fotos por convidado em eventos com o recurso e pelo menos 30% dos convidados que enviam foto entrando nos desafios? | confirmar | não foi perguntada na entrevista; está como proposta em `guest-challenges-ranking` |
| D13 | Quem não participa dos desafios continua enviando foto anônima? | confirmar | suposição da análise, registrada como decisão proposta nas duas specs |

## Decisões estacionadas (§5.1)

Decisões que apareceram em duas rodadas com a mesma resposta. Saem do relatório e só voltam quando você
mexer nelas ([`cycle-policy` §5.1](../.claude/cycle-policy.md)).

| # | decisão | resposta registrada | dono | volta quando |
|---|---------|---------------------|------|--------------|
| D2 | Aprovar `shared-contracts-package` agora ou esperar o trial entrar na `main`? | esperar (rodadas de 2026-10-22 e 2026-10-29) | usuário | a branch do trial estiver na `main` |
| D3 | Aprovar `transactional-email-resend` e `magic-link-rate-limit` juntas, e-mail primeiro? | sim, em série, e-mail primeiro (rodadas de 2026-10-22 e 2026-10-29); já refletido na ordem e nos riscos das duas specs | usuário | você triar as duas |

## Dependências e bloqueios

| spec | `depends_on` | situação em 2026-10-29 |
|------|--------------|------------------------|
| [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | — | ✅ sem dependência. Construída e testada na branch, fora da `main` |
| [`web-seo-baseline`](web-seo-baseline.md) | — | ✅ sem dependência. Construída e testada na mesma branch, fora da `main` |
| [`event-memory-ownership-checks`](event-memory-ownership-checks.md) | — | dependência removida em 2026-12-10: construída sobre a `main` |
| [`stripe-webhook-authentication`](stripe-webhook-authentication.md) | `trial-event-and-passwordless-auth` | ⏸ `deferred`; a dependência também não está satisfeita |
| [`transactional-email-resend`](transactional-email-resend.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita: idem |
| [`magic-link-rate-limit`](magic-link-rate-limit.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita: idem |
| [`design-tokens-contrast`](design-tokens-contrast.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita: idem |
| [`shared-contracts-package`](shared-contracts-package.md) | — | ✅ sem dependência formal; espera por recomendação (D2) |
| [`guest-identity`](guest-identity.md) | `event-memory-ownership-checks` | ⛔ não satisfeita: spec `proposed` (situação em 2026-12-10) |
| [`guest-challenges-ranking`](guest-challenges-ranking.md) | `guest-identity` | ⛔ não satisfeita: spec `approved`, ainda não entregue (situação em 2026-12-10) |
| [`guest-event-redesign`](guest-event-redesign.md) | `guest-challenges-ranking` | não reauditada nesta rodada |
| [`guest-photo-likes`](guest-photo-likes.md) | `guest-identity` | não reauditada: a spec de `guest-identity` consta como `approved` (situação em 2026-12-15) |

## Todas as specs

| id | título | audiência | valor | esforço | status | origem | depende de |
|----|--------|-----------|-------|---------|--------|--------|------------|
| [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | Evento trial grátis pela home, com conta sem senha e acesso por magic link | organizador | alto | M | `in-progress` | user | — |
| [`web-seo-baseline`](web-seo-baseline.md) | SEO base da web (indexação, metadata e dados estruturados) | organizador | médio | P | `in-progress` | user | — |
| [`event-memory-ownership-checks`](event-memory-ownership-checks.md) | Checagem de dono nas rotas de evento e de memória, e edição de evento pelo organizador | interno | alto | M | `approved` | finding | — |
| [`stripe-webhook-authentication`](stripe-webhook-authentication.md) | Autenticação do webhook de pagamento da Stripe | interno | alto | P | `deferred` | finding | ⛔ `trial-event-and-passwordless-auth` |
| [`guest-identity`](guest-identity.md) | Identificação do convidado por nome e telefone, com reentrada | convidado | alto | M | `approved` | user | ⛔ `event-memory-ownership-checks` |
| [`guest-challenges-ranking`](guest-challenges-ranking.md) | Desafios fotográficos e ranking para os convidados | convidado | médio | G | `approved` | user | ⛔ `guest-identity` |
| [`guest-event-redesign`](guest-event-redesign.md) | Novo layout da experiência do convidado (início, galeria e ranking) | convidado | médio | M | `in-progress` | user | `guest-challenges-ranking` |
| [`guest-photo-likes`](guest-photo-likes.md) | Curtidas nas fotos da galeria do convidado | convidado | médio | M | `approved` | user | `guest-identity` |
| [`transactional-email-resend`](transactional-email-resend.md) | E-mail transacional em produção via Resend | organizador | alto | P | `proposed` | discovery | ⛔ `trial-event-and-passwordless-auth` |
| [`magic-link-rate-limit`](magic-link-rate-limit.md) | Limite de envio nos endpoints de magic link e cadastro passwordless | interno | alto | P | `proposed` | discovery | ⛔ `trial-event-and-passwordless-auth` |
| [`design-tokens-contrast`](design-tokens-contrast.md) | Contraste de texto dos tokens do design system | organizador | médio | M | `proposed` | finding | ⛔ `trial-event-and-passwordless-auth` |
| [`shared-contracts-package`](shared-contracts-package.md) | Pacote de contratos compartilhados entre API e Web | interno | médio | M | `proposed` | discovery | — |

## Entregues

Specs concluídas e **arquivadas** junto da feature que as implementou. Nenhuma ainda: as duas features
concluídas no pipeline estão fora da `main`.

| id | entregue em | spec arquivada |
|----|-------------|----------------|
| — | — | — |

## Tarefas diretas entregues (sem spec)

Nenhuma registrada ainda. Tarefa executada pelo pipeline sem spec (correção pontual, achado de auditoria)
entra aqui com o slug de `docs/features/` e a PR. Os commits de carona da branch do trial entram aqui depois
do merge.

## Achados: correções pontuais, não specs

A auditoria e as revisões anotam aqui, com `arquivo:linha`, o que é pequeno demais para spec. Os caminhos
abaixo valem para a branch `api/feat/trial-event-and-passwordless-auth`; o que só existe nela está marcado.

**Critério usado em 2026-10-29 para separar spec de correção pontual.** Vira spec o que precisa competir por
prioridade com as outras specs: falha de segurança com exposição em produção, mudança de contrato em várias
rotas, decisão de produto ou visual, ou coordenação de operação no deploy. Fica aqui o que é localizado,
cabe em menos de um dia e não pede decisão de produto, mesmo quando leva uma migration aditiva.

### API

| achado | onde | correção sugerida | situação |
|--------|------|-------------------|----------|
| Trial pela API com a flag desligada (R3): `POST /event` com `isTrial=true` cria trial para qualquer conta logada mesmo com `TRIAL_SIGNUP_ENABLED` desligada. Pela tela não há caminho | `apps/api/src/module/event/useCases/event/createEvent/createEvent.service.ts:103-104,136-143` (só na branch) | se a flag tiver de desligar a feature inteira, `createEvent` recusa `isTrial` com ela desligada | registrado em 2026-10-29, aceito pelo usuário no `/review` |
| A conversão do trial não é registrada (D3): `Event.endTrial()` apaga `is_trial` e nada guarda que o evento foi trial, então o sinal de pronto "percentual de trials convertidos" fica sem instrumento | `apps/api/src/module/event/domain/event/event.ts:191-201`, `apps/api/prisma/schema/event.prisma:13` (só na branch) | coluna anulável `trial_converted_at` em migration aditiva, preenchida pelo `endTrial`; consultas do funil usam `is_trial or trial_converted_at is not null`. Migration em commit próprio | registrado em 2026-10-29 (decisão D3 do `/analyze`) |
| Token do magic link em texto puro: quem ler o banco entra com um link ainda válido | `apps/api/src/module/auth/repositories/implementations/magicLink.repository.ts:24-25` (só na branch) | gravar e buscar o sha256 do token. Links em aberto no deploy deixam de valer, o que custa no máximo 30 minutos | registrado em 2026-10-29 (revisão do trial) |
| Exclusão de conta com magic link falha: a FK `magic_link_user_id_fkey` é `ON DELETE RESTRICT`, e toda conta sem senha tem magic link | `apps/api/prisma/migrations/20260615010715_trial_event_and_magic_link/migration.sql:25` (só na branch) | migration nova trocando para `CASCADE`, ou o `deleteUser` apagando os links antes. Nunca editar a migration existente | registrado em 2026-10-29 (follow-up 4 do plano do trial) |
| Frase do trial vencido só aparece com `?t=` na URL. Quem volta por `/evento/<slug>` recebe 401 sem `code` do guard do convidado, porque o `eventToken` vence em `availableUntil`, e vê o texto genérico | `apps/api/src/shared/guards/jwtEventAuth.guard.ts`, `apps/api/src/module/event/domain/event/services/validateEventAccess/validateEventAccess.service.ts:40`, `apps/web/src/shared/context/EventContext.tsx:29` (só na branch) | o guard ou o `validateEventAccess` responde `TRIAL_ACCESS_EXPIRED` com `code` para trial fora da janela. Frente do convidado | registrado em 2026-10-29 (follow-up 9 da revisão, medido no reteste) |
| E-mail em claro na tabela `log` nas rotas públicas de auth (`/auth/magic-link`, `/auth/sign-up-passwordless`, e `/auth/sign-in` já na `main`). O token é mascarado | `apps/api/src/shared/interceptors/logRequest.interceptor.ts:69-70` | mascarar `email` no `redactSensitive`. Dado pessoal em log é ponto de LGPD | registrado em 2026-10-29 (revisão do trial) |
| Cadastro sem senha: dois pedidos simultâneos com o mesmo e-mail dão 500 na constraint única, não 409; e o e-mail sai dentro da transação, então um commit que falha deixa um link apontando para nada | `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.service.ts:32-46`, `signUpPasswordless.controller.ts:26` (só na branch) | tratar a violação de unicidade como 409 e enviar o e-mail depois do commit | registrado em 2026-10-29 (revisão do trial) |

### Web

| achado | onde | correção sugerida | situação |
|--------|------|-------------------|----------|
| `EventForm` gera slug sem tirar acento: "Jô" gera um slug com "ô", que a API recusa | `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventForm/index.tsx:39` | usar o `slugify` de `apps/web/src/shared/utils/helpers/slugify.ts` (só na branch) | registrado em 2026-10-29 |
| Proxy da Web com a API fora do ar responde 500 com a mensagem do Node ("fetch failed"), que chega em inglês às telas | `apps/web/src/app/api/v1/[...path]/route.ts:181-189` | responder com mensagem pt-BR (ou um status que a Web trate como erro de rede). Mesmo arquivo de `magic-link-rate-limit` | registrado em 2026-10-29 |
| "1 fotos": plural fixo no card do evento, no modal de exclusão e na galeria do convidado | `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventCard/index.tsx:108-113`, `eventos/(pages)/[id]/detalhes/page.tsx:219`, `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx:101` | singular para 1 | registrado em 2026-10-29 |
| A 320 px, "Receber link de acesso por e-mail" quebra no hífen de "e-mail" e deixa "mail" sozinho na linha | `apps/web/src/app/(painel)/(public)/entrar/page.tsx:170` (só na branch) | hífen inseparável (`e&#8209;mail`) ou `whitespace-nowrap` em "por e-mail" | registrado em 2026-10-29 |
| Avisos de hidratação em dev: id aleatório do `InstagramEmbed` na home, `<div>` dentro de `<p>` no `subTitle` do `Container` em `/acessos`, e o `<details>` do FAQ aberto antes da hidratação | `apps/web/src/app/(home)/components/Home.tsx:205`, `apps/web/src/shared/components/ui/container/index.tsx:23`, `apps/web/src/app/(home)/components/Faq/index.tsx:8-12` | id estável no embed; `subTitle` em `<div>`; `suppressHydrationWarning` no `<details>` (opcional, não aparece em produção) | registrado em 2026-10-29 |
| Chunk de 810 KB sem compressão, com `Collapse`, `Table`, `Select`, `Tree`, `Menu` e `Modal` do antd, carregado pela home, `/entrar`, `/cadastro`, `/entrar/magic` e o painel. Nenhum arquivo importa `Collapse`: vem do barrel do antd. Pesa no LCP do celular | build do `pnpm check` (`.next/static/chunks/`) | descobrir qual import puxa o barrel e importar por caminho | registrado em 2026-10-29 (revisão do SEO) |
| Imagem OG: o logo de 512x512 e a capa do evento são declarados como 1200x630 | `apps/web/src/shared/seo/metadata.ts:108-109,129-130` | arte de 1200x630 e dimensões reais no `og:image`. Precisa de arte | registrado em 2026-10-29 (fora do corte do SEO) |
| `/_not-found` sai com duas meta robots (`noindex` do Next e `index, follow` do layout raiz). Sem efeito prático: a resposta é 404 | `apps/web/src/shared/seo/metadata.ts:87-89` | não emitir robots no layout quando a página for 404 | registrado em 2026-10-29, opcional |
| Hero da home, decisões visuais aceitas como estão: pouca foto de 640 a 767 px, véu sobre os rostos de 1024 a 1279 px, e uma linha visível a 55% da altura no tema claro | `apps/web/src/app/(home)/components/Home.tsx:109-110` (só na branch) | se voltar ao tema: `sm:` no lugar de `md:` nos véus, parágrafo mais curto no desktop, parada intermediária no degradê | aceito pelo usuário em 2026-10-29; follow-up de design |
| Acessibilidade: o botão flutuante de tema não tem nome acessível, e `/entrar` tem dois `h1` | `apps/web/src/shared/components/ui/themeToggleButton/`, `apps/web/src/app/(painel)/(public)/entrar/page.tsx` | `aria-label` no botão; um só `h1` em `/entrar` | registrado em 2026-10-29 (`/test` do SEO, "Fora do escopo") |

### Infra local, testes e processo

| achado | onde | correção sugerida | situação |
|--------|------|-------------------|----------|
| O `.env` local da API usa `POSTGRES_VOLUME_PATH=/var/lib/postgresql/data`, o mesmo caminho do Postgres do comanda10 na VM do Docker. E o compose monta o bind em `/var/lib/postgresql3/data`, que o Postgres não usa: os dados vão para um volume anônimo, e cada `db:down` deixa um volume órfão | `apps/api/docker-compose.db.yml:14`, `apps/api/.env.example:9` | valor próprio do projeto no `.env.example` e destino do bind corrigido, numa mudança de infra local separada | registrado em 2026-10-29 (`/test` do trial) |
| `pnpm dev:api` passa pelo Turbo (`turbo run dev --filter`), e o modo estrito de env não repassa variável da linha de comando (`TRIAL_SIGNUP_ENABLED=true pnpm dev:api` não chega à API) | `package.json:10`, `turbo.json:97-103` | documentar que a variável vai no `.env`, ou acrescentar `TRIAL_SIGNUP_ENABLED` e `NEW_RELIC_ENABLED` ao `passThroughEnv` do `dev` | registrado em 2026-10-29 (`/test` do trial) |
| e2e instável em paralelo: os workers do Jest dividem o banco, e o `PrismaClient` de `@database/index` não é desconectado | `apps/api/jest.config-e2e.ts` | acompanhar o job `api-e2e`; se falhar por timeout, `--runInBand` ou `testTimeout` maior, e `$disconnect` no `afterAll` | registrado em 2026-10-29 (`/test` do trial, que rodou 47/47 em série) |
| Sem bucket S3 de desenvolvimento: o `.env` local aponta para o bucket de produção, então o `/test` não mede upload (capa grande, teto de fotos no celular, erro de rede no envio do convidado) | `apps/api/.env` (local, fora do git) | bucket de desenvolvimento com ciclo de vida curto e credencial própria; registrar no `.env.example` | registrado em 2026-10-29 (lacunas dos dois `/test`) |
| O valor `feature: -` quebra o parse YAML estrito. O js-yaml 4.1.0 lê o `-` sem valor como item de lista e falha com "bad indentation of a mapping entry" | `specs/README.md:106`, `specs/TEMPLATE.md:12` e a linha `feature:` das seis specs fora de execução (`proposed` e `deferred`) | trocar por `feature: "-"` (ou `feature: null`) no README, no template e nas specs, na mesma mudança, e conferir se o `/spec-audit` lê o campo. Testado em 2026-10-22: com aspas, todas as specs carregam | registrado em 2026-10-22; conferido aberto em 2026-10-29 |

## Lacunas avaliadas e **não** especificadas

Nenhuma ainda. O `/spec` registra aqui o que considerou e descartou, com o motivo, para não repropor.

> **Separação em 2026-10-29:** a pedido do usuário, o SEO saiu da branch do trial e segue sozinho na branch `web/feat/seo-baseline`, criada a partir da `main` com só o que não depende do trial (SEO, hardening da API `2990c49`, ajustes de UI `b371bb2`, posse no delete de memória, memórias apagadas fora das listas, mensagem de erro de rede em pt-BR, 401 em rota pública, compose com `name: qinstante`) e a correção do Polaroid. O trial continua em `api/feat/trial-event-and-passwordless-auth` e não vai junto neste merge.
