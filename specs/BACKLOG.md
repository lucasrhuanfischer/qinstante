# Backlog de funcionalidades

Índice priorizado das specs em `specs/`. **Esta é a fonte da ordem**; o arquivo de cada spec é a fonte do
conteúdo. Contrato, statuses e frontmatter: [`README.md`](README.md).

`specs/` contém **apenas o que não foi entregue**. Spec concluída é arquivada junto da feature e passa a
constar na seção [Entregues](#entregues).

> **Última rodada:** 2026-10-21 · **origem:** semeadura inicial, na adoção do fluxo de specs no Qinstante.
> Nenhuma auditoria `/spec --sync` rodou ainda; a primeira deve conferir o estado da feature
> `trial-event-and-passwordless-auth` e remedir os gates.
>
> **O que esta rodada fez:**
> 1. Escreveu três specs `proposed`, todas com `source: discovery`: duas que dependem da feature de trial
>    (e-mail em produção e limite de envio) e uma de base técnica (pacote de contratos).
> 2. Registrou a feature `trial-event-and-passwordless-auth` em
>    [Em andamento fora do backlog](#em-andamento-fora-do-backlog): está numa branch, sem spec, e duas specs
>    dependem dela.
> 3. Não mediu gates nem conferiu o código da branch de trial; os caminhos citados dela nas specs estão
>    marcados "a confirmar no merge".

## Contadores

Sobre as **3 specs em `specs/`**, contadas do frontmatter em 2026-10-21. Nenhuma spec arquivada em
`docs/features/`.

| status | qtd |
|--------|-----|
| `proposed` | 3 |
| `approved` | 0 |
| `in-progress` | 0 |
| `done` (arquivadas) | 0 |
| `deferred` | 0 |
| `rejected` | 0 |
| `superseded` | 0 |

**Por audiência:** `organizador` 1 · `convidado` 0 · `admin` 0 · `interno` 2.
**Por esforço:** P 2 · M 1 · G 0. **Por valor:** alto 2 · médio 1 · baixo 0.
**Por origem:** `discovery` 3 · `user` 0 · `finding` 0.

> **Elegíveis: 1 de 3**, `shared-contracts-package` (`proposed`, `depends_on` vazio), e nenhuma `approved`.
> As outras duas esperam a feature de trial entrar na `main`.

> **Lacuna do backlog:** nenhuma spec para o **convidado**, que é o público da frente mais sensível do
> produto. A próxima descoberta (`/spec`) deve olhar a experiência de `/evento/[slug]` (envio de foto em
> rede ruim, galeria, apresentação ao vivo).

## Em andamento fora do backlog

Features em execução que não nasceram de spec deste backlog, mas que specs daqui citam em `depends_on`.
Uma dependência dessas só está satisfeita quando o código está na `main`.

| feature | branch | situação | specs que dependem |
|---------|--------|----------|--------------------|
| `trial-event-and-passwordless-auth` | `feat/trial-event-and-passwordless-auth` | ainda não integrada à `main` | `transactional-email-resend`, `magic-link-rate-limit` |

- **`trial-event-and-passwordless-auth`**: o visitante cria um evento trial pela home informando só o
  e-mail, recebe uma conta passwordless com acesso por magic link e converte depois em plano pago. Introduz
  `POST /auth/sign-up-passwordless`, `POST /auth/magic-link`, `POST /auth/magic-link/verify` e a interface
  `IMailService`.

## Ordem recomendada

Respeita `depends_on` e prioriza valor × esforço × custo de adiar. **Nenhuma spec está `approved`:** a
primeira da tabela precisa da sua aprovação antes de o `/cycle` levá-la ao `/analyze`.

> **Critério de execução, sem exceção:** o que uma rodada autônoma consegue provar. O `/cycle` não
> provisiona infraestrutura, então spec cujos critérios dependem de conta em provedor volta com parte dos
> critérios 🔒 não verificados.

| # | id | valor · esforço | situação |
|---|----|-----------------|----------|
| 1 | [`transactional-email-resend`](transactional-email-resend.md) | alto · P | `proposed`. **Bloqueada** até a feature de trial entrar na `main`. Sem ela, o magic link não chega em produção. A entrega real fica 🔒 até haver conta na Resend e domínio verificado |
| 2 | [`magic-link-rate-limit`](magic-link-rate-limit.md) | alto · P | `proposed`. **Bloqueada** pela mesma feature. Deve vir logo depois da #1, porque o limite diário do plano gratuito é compartilhado por todos os envios |
| 3 | [`shared-contracts-package`](shared-contracts-package.md) | médio · M | `proposed`, sem dependência formal. A própria spec recomenda esperar a feature de trial entrar na `main`, para o piloto não colidir com os DTOs de auth |

Se a feature de trial demorar a entrar, a #3 é a única que o `/cycle` consegue levar adiante hoje, depois
da sua aprovação.

## Lotes paralelos

Para rodar o ciclo em 2 ou 3 workspaces do Conductor ao mesmo tempo. Calculado em 2026-10-21 a partir do
`contends_on` de cada spec, lido do disco, pelo algoritmo de
[`/spec-audit` §6](../.claude/skills/spec-audit/SKILL.md): elegíveis → ordem do backlog → guloso por
disjunção → teto de 3.

**A ordem recomendada e estes lotes respondem perguntas diferentes.** A ordem diz *o que vale mais a pena
fazer*; o lote diz *o que pode ser feito junto sem uma spec pisar na outra*. Se você só vai rodar uma
coisa, rode a #1 da ordem.

**Elegíveis agora: 1 de 3.** O lote 1 só fica executável depois da sua aprovação.

| lote | specs | o que toca (`contends_on`) | por que não colide |
|------|-------|----------------------------|--------------------|
| 1 | `shared-contracts-package` | `apps/api/Dockerfile`, `turbo.json`, `apps/web/src/shared/types/dtos/index.ts` | spec única no lote |

Por que cada spec ficou fora do lote 1:

- **`transactional-email-resend`**: não é elegível, `depends_on` aponta para feature fora da `main`.
- **`magic-link-rate-limit`**: não é elegível pelo mesmo motivo. Quando as duas ficarem elegíveis,
  **não entram no mesmo lote**: ambas alteram `apps/api/src/shared/config/configuration.ts`, e as duas
  mexem no módulo de auth/e-mail que a feature de trial cria. Rodam em série.

**Nota de processo:** só **um** workspace roda a auditoria (`/cycle --audit-only` ou o job de auditoria);
os demais usam `--no-audit`. Sem isso, o `BACKLOG.md` é reescrito por vários agents ao mesmo tempo.

**A ressalva honesta:** lote disjunto em `contends_on` **reduz** conflito, não elimina. Duas features ainda
podem brigar num arquivo que nenhuma das duas previu.

## Precisam de decisão

| # | pergunta | recomendação | por quê |
|---|----------|--------------|---------|
| D1 | Aprovar `shared-contracts-package` agora ou esperar a feature de trial entrar na `main`? | esperar | o piloto em `event` não colide, mas os DTOs de auth da feature de trial seriam migrados duas vezes |
| D2 | Quando a feature de trial entrar, aprovar `transactional-email-resend` e `magic-link-rate-limit` juntas? | sim, em série, e-mail primeiro | sem e-mail o magic link não funciona; sem limite a cota gratuita pode ser queimada por abuso |

## Decisões estacionadas (§5.1)

Nenhuma ainda. Decisão que aparecer em duas rodadas com a mesma resposta sai do relatório por um dos
caminhos de [`cycle-policy` §5.1](../.claude/cycle-policy.md).

## Dependências e bloqueios

| spec | `depends_on` | situação em 2026-10-21 |
|------|--------------|------------------------|
| [`transactional-email-resend`](transactional-email-resend.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita: branch `feat/trial-event-and-passwordless-auth` fora da `main` |
| [`magic-link-rate-limit`](magic-link-rate-limit.md) | `trial-event-and-passwordless-auth` | ⛔ não satisfeita: idem |
| [`shared-contracts-package`](shared-contracts-package.md) | — | ✅ sem dependência |

## Todas as specs

| id | título | audiência | valor | esforço | status | origem | depende de |
|----|--------|-----------|-------|---------|--------|--------|------------|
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

Nenhum registrado. A auditoria e as revisões anotam aqui, com `arquivo:linha`, o que é pequeno demais para
spec.

## Lacunas avaliadas e **não** especificadas

Nenhuma ainda. O `/spec` registra aqui o que considerou e descartou, com o motivo, para não repropor.
