# Backlog de funcionalidades

Índice priorizado das specs em `specs/`. **Esta é a fonte da ordem**; o arquivo de cada spec é a fonte do
conteúdo. Contrato, statuses e frontmatter: [`README.md`](README.md).

`specs/` contém **apenas o que não foi entregue**. Spec concluída é arquivada junto da feature e passa a
constar na seção [Entregues](#entregues).

> **Última rodada:** 2026-10-22 · **origem:** `/write` retroativo das features de evento trial e de SEO da
> web.
>
> **O que esta rodada fez:**
> 1. Escreveu a spec [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md)
>    (`proposed`, `source: user`). É retroativa: a maior parte do código já está na branch
>    `guilhermebittelbrunn/ai-workflow-feature-rework`, fora da `main`, e a spec separa o que foi construído
>    do que falta para fechar o corte.
> 2. Tirou a feature da seção [Em andamento fora do backlog](#em-andamento-fora-do-backlog). As duas specs
>    que dependiam dela continuam com o mesmo `depends_on`, que agora aponta para uma spec do backlog.
> 3. Corrigiu a branch citada: o código do trial está em `guilhermebittelbrunn/ai-workflow-feature-rework`,
>    não mais em `feat/trial-event-and-passwordless-auth`.
> 4. Escreveu a spec [`web-seo-baseline`](web-seo-baseline.md) (`proposed`, `source: user`), também
>    retroativa e na mesma branch, com a nota de pesquisa
>    [`research/seo-platform-requirements.md`](research/seo-platform-requirements.md). O commit de marca
>    `f5894aa` ficou documentado nela, e a spec do trial deixou de listá-lo como carona.
> 5. Registrou um achado sobre o campo `feature: -` do frontmatter (ver [Achados](#achados-correções-pontuais-não-specs)).
> 6. Não rodou `/spec --sync` nem mediu gates.
>
> **Rodada anterior (2026-10-21):** semeadura inicial, com três specs `discovery`.

## Contadores

Sobre as **5 specs em `specs/`**, contadas do frontmatter em 2026-10-22. Nenhuma spec arquivada em
`docs/features/`.

| status | qtd |
|--------|-----|
| `proposed` | 3 |
| `approved` | 0 |
| `in-progress` | 2 |
| `done` (arquivadas) | 0 |
| `deferred` | 0 |
| `rejected` | 0 |
| `superseded` | 0 |

**Por audiência:** `organizador` 3 · `convidado` 0 · `admin` 0 · `interno` 2.
**Por esforço:** P 3 · M 2 · G 0. **Por valor:** alto 3 · médio 2 · baixo 0.
**Por origem:** `discovery` 3 · `user` 2 · `finding` 0.

> **Elegíveis: 3 de 5**, `trial-event-and-passwordless-auth`, `web-seo-baseline` e
> `shared-contracts-package` (todas com `depends_on` vazio). As duas primeiras foram aprovadas e entraram
> no `/analyze` em 2026-10-22 (`in-progress`); `shared-contracts-package` segue `proposed`. As outras duas esperam o trial entrar na `main`.

> **Lacuna do backlog:** nenhuma spec para o **convidado**, que é o público da frente mais sensível do
> produto. A próxima descoberta (`/spec`) deve olhar a experiência de `/evento/[slug]` (envio de foto em
> rede ruim, galeria, apresentação ao vivo).

## Em andamento fora do backlog

Features em execução que não nasceram de spec deste backlog, mas que specs daqui citam em `depends_on`.
Uma dependência dessas só está satisfeita quando o código está na `main`.

Nenhuma no momento. A feature `trial-event-and-passwordless-auth`, que ocupava esta seção, virou spec em
2026-10-22.

## Ordem recomendada

Respeita `depends_on` e prioriza valor × esforço × custo de adiar. A #1 e a #2 estão `in-progress` desde
2026-10-22, com plano em `docs/features/<id>/analyze/plan.md`.

> **Critério de execução, sem exceção:** o que uma rodada autônoma consegue provar. O `/cycle` não
> provisiona infraestrutura, então spec cujos critérios dependem de conta em provedor volta com parte dos
> critérios 🔒 não verificados.

| # | id | valor · esforço | situação |
|---|----|-----------------|----------|
| 1 | [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | alto · M | `in-progress` (feature [`trial-event-and-passwordless-auth`](../docs/features/trial-event-and-passwordless-auth/STATE.md)), sem dependência. Retroativa: a maior parte está construída na branch `guilhermebittelbrunn/ai-workflow-feature-rework`, fora da `main`; o esforço é o do delta (itens a até m do corte). A #3, a #4 e a #5 esperam por ela |
| 2 | [`web-seo-baseline`](web-seo-baseline.md) | médio · P | `in-progress` (feature [`web-seo-baseline`](../docs/features/web-seo-baseline/STATE.md)), sem dependência. Retroativa e na mesma branch da #1, por isso entra na `main` junto com ela. O delta é pequeno: FAQ com fonte única e no HTML inicial, `og:url` de cada página (o link de evento mostra a home no Facebook), canonical em `/entrar` e `/cadastro`, description da home, `noindex` no magic link, ajustes no manifest e no `apps/web/CLAUDE.md`. Custo de infra zero. As metas de Search Console ficam 🔒 até o deploy |
| 3 | [`transactional-email-resend`](transactional-email-resend.md) | alto · P | `proposed`. **Bloqueada** até a #1 entrar na `main`. Pela regra da #1, o CTA de trial da home só aparece com o e-mail ativo, então é esta spec que liga o trial em produção. A #1 já constrói o envio SMTP e o modo sem SMTP; depois do merge, o `/spec --sync` deve reduzir o corte desta ao provisionamento da Resend e à verificação de entrega, quase tudo 🔒 |
| 4 | [`magic-link-rate-limit`](magic-link-rate-limit.md) | alto · P | `proposed`. **Bloqueada** pela #1. Deve vir logo depois da #3, porque o limite diário do plano gratuito é compartilhado por todos os envios |
| 5 | [`shared-contracts-package`](shared-contracts-package.md) | médio · M | `proposed`, sem dependência formal. A própria spec recomenda esperar a #1 entrar na `main`, para o piloto em `event` não colidir com os DTOs que o trial altera |

## Lotes paralelos

Para rodar o ciclo em 2 ou 3 workspaces do Conductor ao mesmo tempo. Calculado em 2026-10-22 a partir do
`contends_on` de cada spec, lido do disco, pelo algoritmo de
[`/spec-audit` §6](../.claude/skills/spec-audit/SKILL.md): elegíveis → ordem do backlog → guloso por
disjunção → teto de 3.

**A ordem recomendada e estes lotes respondem perguntas diferentes.** A ordem diz *o que vale mais a pena
fazer*; o lote diz *o que pode ser feito junto sem uma spec pisar na outra*. Se você só vai rodar uma
coisa, rode a #1 da ordem.

**Elegíveis agora: 3 de 5.** O trial e o SEO já estão em execução (`in-progress`); `shared-contracts-package` ainda precisa da sua aprovação.

| lote | specs | o que toca (`contends_on`) | por que não colide |
|------|-------|----------------------------|--------------------|
| 1 | `trial-event-and-passwordless-auth`, `shared-contracts-package` | trial: `processPayment.service.ts`, `createEvent.service.ts`, `(home)/components/Home.tsx`; contratos: `apps/api/Dockerfile`, `turbo.json`, `apps/web/src/shared/types/dtos/index.ts` | os dois conjuntos de arquivos são disjuntos |
| 2 | `web-seo-baseline` | `(home)/components/Home.tsx`, `apps/web/src/shared/seo/metadata.ts`, `(painel)/(public)/entrar/layout.tsx` | spec única no lote |

**Antes de rodar o lote 1 inteiro, leia isto.** A disjunção vale para o `contends_on`, mas as duas specs
mexem no `EventDTO`. O piloto de `shared-contracts-package` é justamente o domínio `event`, e o item (g) da
spec do trial (preço antes de publicar) tende a alterar a leitura do evento. Nenhuma das duas lista os
arquivos de DTO de evento no `contends_on`. A recomendação [D2](#precisam-de-decisão) é rodar a
`trial-event-and-passwordless-auth` sozinha e deixar `shared-contracts-package` para depois do merge.

Por que cada spec ficou fora do lote 1:

- **`web-seo-baseline`**: colide com o trial em `apps/web/src/app/(home)/components/Home.tsx`, que as duas
  alteram (o trial na CTA, o SEO no FAQ). Com `shared-contracts-package` não há arquivo em comum. Além
  disso, o trial e o SEO estão na mesma branch, então o delta das duas roda em série no mesmo workspace,
  não em paralelo.
- **`transactional-email-resend`**: não é elegível, porque o `depends_on` aponta para a
  `trial-event-and-passwordless-auth`, que não está na `main`.
- **`magic-link-rate-limit`**: não é elegível pelo mesmo motivo. Quando as duas ficarem elegíveis,
  **não entram no mesmo lote**: ambas alteram `apps/api/src/shared/config/configuration.ts` e mexem no
  módulo de auth e e-mail que o trial cria. Rodam em série.

**Nota de processo:** só **um** workspace roda a auditoria (`/cycle --audit-only` ou o job de auditoria);
os demais usam `--no-audit`. Sem isso, o `BACKLOG.md` é reescrito por vários agents ao mesmo tempo.

**A ressalva honesta:** lote disjunto em `contends_on` **reduz** conflito, não elimina. O caso do
`EventDTO` acima é um exemplo.

## Precisam de decisão

| # | pergunta | recomendação | por quê |
|---|----------|--------------|---------|
| D1 | ~~Aprovar `trial-event-and-passwordless-auth`?~~ Aprovada em 2026-10-22 | aprovar | o corte foi fechado na entrevista do `/write`, a maior parte já está construída e as outras três specs esperam por ela |
| D2 | Aprovar `shared-contracts-package` agora ou esperar o trial entrar na `main`? | esperar | o piloto em `event` colide com o `EventDTO` que o trial altera, e os DTOs de auth do trial seriam migrados duas vezes |
| D3 | Quando o trial entrar, aprovar `transactional-email-resend` e `magic-link-rate-limit` juntas? | sim, em série, e-mail primeiro | o CTA de trial só aparece com e-mail ativo; sem limite de envio, a cota gratuita pode ser queimada por abuso |
| D4 | ~~Aprovar `web-seo-baseline`?~~ Aprovada em 2026-10-22 | aprovar | o corte foi fechado na entrevista do `/write`, quase tudo já está construído na mesma branch do trial, o delta é P e sem custo de infra, e corrige dois defeitos reais: o link de evento que mostra a home no Facebook e as respostas do FAQ que não chegam ao HTML |

## Decisões estacionadas (§5.1)

Nenhuma ainda. Decisão que aparecer em duas rodadas com a mesma resposta sai do relatório por um dos
caminhos de [`cycle-policy` §5.1](../.claude/cycle-policy.md).

## Dependências e bloqueios

| spec | `depends_on` | situação em 2026-10-22 |
|------|--------------|------------------------|
| [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | — | ✅ sem dependência. Código parcial na branch `guilhermebittelbrunn/ai-workflow-feature-rework`, fora da `main` |
| [`web-seo-baseline`](web-seo-baseline.md) | — | ✅ sem dependência. Código parcial na mesma branch, fora da `main` |
| [`transactional-email-resend`](transactional-email-resend.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita: spec `in-progress`, código fora da `main` |
| [`magic-link-rate-limit`](magic-link-rate-limit.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita: idem |
| [`shared-contracts-package`](shared-contracts-package.md) | — | ✅ sem dependência |

## Todas as specs

| id | título | audiência | valor | esforço | status | origem | depende de |
|----|--------|-----------|-------|---------|--------|--------|------------|
| [`trial-event-and-passwordless-auth`](trial-event-and-passwordless-auth.md) | Evento trial grátis pela home, com conta sem senha e acesso por magic link | organizador | alto | M | `in-progress` | user | — |
| [`web-seo-baseline`](web-seo-baseline.md) | SEO base da web (indexação, metadata e dados estruturados) | organizador | médio | P | `in-progress` | user | — |
| [`transactional-email-resend`](transactional-email-resend.md) | E-mail transacional em produção via Resend | organizador | alto | P | `proposed` | discovery | ⛔ `trial-event-and-passwordless-auth` |
| [`magic-link-rate-limit`](magic-link-rate-limit.md) | Limite de envio nos endpoints de magic link e cadastro passwordless | interno | alto | P | `proposed` | discovery | ⛔ `trial-event-and-passwordless-auth` |
| [`shared-contracts-package`](shared-contracts-package.md) | Pacote de contratos compartilhados entre API e Web | interno | médio | M | `proposed` | discovery | — |

## Entregues

Specs concluídas e **arquivadas** junto da feature que as implementou. Nenhuma ainda.

| id | entregue em | spec arquivada |
|----|-------------|----------------|
| — | — | — |

## Tarefas diretas entregues (sem spec)

Nenhuma registrada ainda. Tarefa executada pelo pipeline sem spec (correção pontual, achado de auditoria)
entra aqui com o slug de `docs/features/` e a PR.

## Achados: correções pontuais, não specs

A auditoria e as revisões anotam aqui, com `arquivo:linha`, o que é pequeno demais para spec.

| achado | onde | correção sugerida | situação |
|--------|------|-------------------|----------|
| O valor `feature: -` quebra o parse YAML estrito. O js-yaml 4.1.0 lê o `-` sem valor como item de lista e falha com "bad indentation of a mapping entry"; o frontmatter de todas as specs deixa de ser lido por qualquer ferramenta que use um parser estrito. | `specs/README.md:106`, `specs/TEMPLATE.md:12` e a linha 12 de cada spec | Trocar por `feature: "-"` (ou `feature: null`) no README, no template e nas specs, na mesma mudança, e conferir se o `/spec-audit` lê o campo. Testado em 2026-10-22: com aspas, todas as specs carregam. | registrado em 2026-10-22; a convenção atual continua até alguém decidir |

## Lacunas avaliadas e **não** especificadas

Nenhuma ainda. O `/spec` registra aqui o que considerou e descartou, com o motivo, para não repropor.
