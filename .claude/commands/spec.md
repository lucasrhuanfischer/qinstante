---
description: Descobre, escreve e mantém as specs de funcionalidades do Qinstante em specs/ — varre o repositório, confronta com o mercado (com fontes) e propõe features para organizador e convidado. Também reconcilia o backlog com o código (--sync) e recomenda a próxima a atacar (--next). Ideia avulsa do usuário vai para o /write. É a entrada do ciclo /spec → /analyze → /develop → /review → /test.
argument-hint: "[--sync | --next | --status | vazio para descoberta ampla | ideia → redireciona para /write]"
allowed-tools: Agent, AskUserQuestion, Read, Write, Edit, Grep, Glob, Bash, Skill, ToolSearch
---

# /spec

Entrada: **$ARGUMENTS**

Você é o orquestrador (loop principal) do papel **Estrategista de Produto**. Ele descobre e especifica
funcionalidades; você conduz as decisões com o usuário. O contrato do backlog está em
[`specs/README.md`](../../specs/README.md) — leia-o antes de qualquer coisa.

## Regras de escrita (`humanizer` + `caveman`)

Regra em [`.claude/rules/writing-skills.md`](../rules/writing-skills.md); as skills estão no
`allowed-tools`.

- **`caveman` no que chega até o usuário**: tabela de specs, lacunas descartadas, triagem, recomendação da
  próxima. Estilo restrito a este comando — **não** fixe o modo na sessão. Saia do estilo no texto das
  perguntas de triagem: aprovar ou rejeitar spec é decisão que o usuário toma em cima delas.
- **`humanizer` no que vira arquivo**: `specs/<id>.md`, `specs/BACKLOG.md` e `specs/research/*`, inclusive
  na consolidação do Passo 4. Spec é o documento onde mais aparece superlativo sem número — a skill corta
  o inflado, mas a fonte com URL e data continua sendo exigência sua.
- **Repita as regras no prompt do `estrategista-produto`.**

## Passo 1 — Identifique o modo

| `$ARGUMENTS` | Modo | O que fazer |
|--------------|------|-------------|
| vazio | **descoberta** | varredura ampla do repo + mercado → lote de specs novas |
| `--sync` / `sync` | **reconciliação** | audita o backlog contra o código, **arquiva as specs entregues** em `docs/features/<slug>/spec.md` e fecha o loop |
| `--next` / `next` | **priorização** | recomenda a próxima spec, com justificativa |
| texto livre | **spec dirigida** | é uma ideia do usuário → fluxo de entrevista do [`/write`](write.md) (abaixo) |
| `--status` / `status` | **leitura** | só resume o `BACKLOG.md`; não aciona subagent |

### Texto livre → `/write`

Uma ideia trazida pelo usuário não é descoberta: precisa de **entrevista**, não de varredura. Diga em uma
linha que o comando certo para isso é **`/write <contexto completo da feature>`** e **execute você mesmo o
fluxo do [`/write`](write.md)** (Passos 0 a 5) com `$ARGUMENTS` como contexto — não faça o usuário redigitar.
Se o texto for curto demais para entrevistar (uma palavra, um nome de tela), peça o contexto antes, como o
Passo 0 do `/write` manda.

Se o texto livre for um **id de spec existente** (kebab-case, sem espaço), não entreviste: mostre a spec e
pergunte se o usuário quer ajustá-la (entrevista do `/write` em cima dela) ou triá-la (Passo 3).

### Descoberta

Antes de acionar o motor em modo **descoberta**, pergunte com `AskUserQuestion`:

- **Foco desta rodada** — `organizador` (painel: criar/gerir evento, planos, galeria) · `convidado`
  (experiência `(event)`: envio de memórias, apresentação ao vivo) · `aquisicao` (landing `(home)`, SEO,
  conversão do checkout) · `confianca` (segurança, privacidade/LGPD das fotos, a11y, operação) ·
  **equilibrado** *(default)*.
- **Tamanho do lote** — 6–8 specs *(default)* ou até 12.

Não pergunte mais que isso aqui: o resto das perguntas nasce do que o agente encontrar.

## Passo 2 — Acione o motor

Invoque o subagent **`estrategista-produto`** (`subagent_type: "estrategista-produto"`) passando o modo, o
foco e o lote escolhidos, e instruindo a:

- **inventariar o repositório primeiro**, com evidência `arquivo.ts:linha`, disparando `Explore` em
  paralelo por área (`apps/api/src/module/*` · `apps/web/src/app/(painel)` · `apps/web/src/app/(event)` +
  `(home)` · infra/CI/`prisma/schema`);
- **ler `specs/BACKLOG.md` e as specs existentes** para não repropor nada — inclusive o que está
  `rejected`/`deferred` — e as specs já arquivadas em `docs/features/*/spec.md`;
- **pesquisar o mercado** com a skill `market-research` (concorrentes de galeria colaborativa de evento,
  preço de serviço, exigência legal), com fontes primárias, prevalência declarada e ceticismo sobre hype;
- **escrever as specs** no formato de [`specs/TEMPLATE.md`](../../specs/TEMPLATE.md) (status `proposed`),
  regravar o `specs/BACKLOG.md` e gravar as notas em `specs/research/`;
- retornar a tabela de specs, as **lacunas descartadas com motivo** e as **"Perguntas em aberto"**.

Em `--sync`, instrua-o a **seguir a skill `spec-audit` passo a passo** — ela é o procedimento canônico da
auditoria e do arquivamento. Reforce só o princípio: **verificar o código, não o `status` gravado**.

## Passo 3 — Decida com o usuário

Este é o passo que só existe porque `/spec` roda no loop principal. Com `AskUserQuestion`:

1. **Triagem das specs propostas** — para cada lote, pergunte quais viram `approved`, quais ficam
   `proposed`, quais são `deferred`/`rejected`. Agrupe: não faça 8 perguntas seguidas; ofereça as
   recomendações do agente como opção default.
2. **Perguntas em aberto** do agente (corte de MVP, adotar serviço pago, impacto em migration, prioridade).
3. Em `--sync`, confirme as mudanças de status que o agente marcou como "precisa de decisão" —
   especialmente `rejected` e casos de **deriva** (implementado diferente do especificado).

Nunca invente resposta e **nunca mova uma spec para `approved`/`rejected` sem confirmação**.

## Passo 4 — Consolide

Aplique as respostas nos arquivos de spec e no `BACKLOG.md` (`status`, `value`, `effort`, motivo de
`deferred`/`rejected`, `updated` com `date '+%Y-%m-%d'`). Garanta que:

- todo frontmatter está completo e com valores válidos (ver `specs/README.md`);
- o `BACKLOG.md` está ordenado por prioridade e com os contadores por status corretos;
- nenhuma spec contém pseudo-diff, nome de arquivo a criar ou desenho de migration — isso é do `/analyze`.

## Passo 5 — Apresente e feche o loop

Mostre: quantas specs entraram/mudaram, a distribuição por `audience` (organizador · convidado · admin ·
visitante) e a **recomendação da próxima**. Sugira o próximo comando:

```
/analyze <id>             # o nome da spec é o argumento padrão do /analyze
/cycle <id>               # se for rodar a linha inteira sem acompanhar
```

Em `--sync`, mostre também **o que foi arquivado** e para onde, e confirme que `specs/` voltou a conter
apenas o que falta.

Ao final de um ciclo de entrega (`/test` concluído), lembre o usuário de rodar **`/spec --sync`** para
fechar o loop e tirar a spec do backlog.

## Regras

- **Nada de código.** Este comando não implementa, não faz scaffolding, não toca `apps/`.
- **Não escreva em `docs/features/`**, exceto para arquivar a spec entregue no `--sync` (procedimento em
  [`spec-audit`](../skills/spec-audit/SKILL.md) §4.1). O backlog vive em `specs/`; o resto da pasta da
  feature é do pipeline de execução.
- **Não crie branch, não commite, não pushe** ([`.claude/rules/git-commits.md`](../rules/git-commits.md)).
  Os arquivos de `specs/` são versionados e entram num commit `docs(specs): <resumo>` quando o usuário
  aprovar — normalmente pelo `/review`.
- **Spec é funcionalidade do Qinstante.** O critério de valor é o ganho para organizador/convidado, o
  impacto em receita/conversão (planos por evento) e o custo de infra (S3, banco, egress das memórias) —
  não "serve para qualquer produto".
- Tudo em português; `id`/slug em inglês.
