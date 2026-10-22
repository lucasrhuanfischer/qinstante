# Pipeline de tarefas com agents

Como uma tarefa caminha neste repositório, de ponta a ponta, com o Claude Code. Complementa [`AI-WORKFLOW.md`](AI-WORKFLOW.md) (o que está **instalado**: skills, harness, hooks, agendamento); aqui é o **fluxo de trabalho**.

Artefatos em português; código, branch e mensagens de commit em inglês.

## O pipeline

```
Descobrir/especificar → Planejar → Desenvolver → Revisar → QA        (+ opcional)
/spec | /write        → /analyze → /develop    → /review → /test      /observe · /mediate
   ↑                                                          │
   └──────────────── /spec --sync fecha o ciclo ──────────────┘

           /cycle = a linha inteira de uma vez, sem parar para perguntar
```

Cada papel é um **slash command** (roda no loop principal e **pergunta antes de decidir**) apoiado por um **subagent** (o motor autônomo que faz o trabalho pesado).

O ciclo é fechado de propósito. O `/spec` e o `/write` alimentam o pipeline a partir do backlog em [`specs/`](../specs/README.md); no fim, `/spec --sync` **audita o backlog contra o código**. Sem esse retorno, o backlog vira lista de desejos que parece confiável.

> Por que comandos e não só agents? Subagents rodam sozinhos e **não pausam para perguntar**. Os comandos rodam no loop principal e usam `AskUserQuestion` (dúvida de produto, gate de commit, confirmação para subir a app).

O estado vive **no disco**, por feature, em `docs/features/<slug>/`: cada etapa lê o que a anterior deixou, sem depender da conversa.

## Comandos

| Comando | Papel | O que faz |
|---------|-------|-----------|
| `/spec [--sync \| --next \| --status]` | Estrategista de Produto | Vazio: varre o repo, confronta com o mercado (**com fontes**) e propõe specs em `specs/`. `--sync` reconcilia o backlog com o código **e arquiva as specs entregues**; `--next` recomenda a próxima. Texto livre redireciona para o `/write`. |
| `/write <contexto livre>` | Estrategista de Produto (entrevista) | Você despeja todo o contexto da ideia. O `estrategista-produto` confronta com o repo (o que já existe, o que conflita, dependências) e levanta requisitos e dúvidas; o comando pergunta em rodadas curtas (`AskUserQuestion`, recomendação como 1ª opção) até fechar **problema, público, corte de MVP, regras de negócio, critérios de sucesso e fora de escopo**; o agent grava `specs/<id>.md` no formato do `specs/TEMPLATE.md` e atualiza o `BACKLOG.md`. No fim, pergunta se a spec vira `approved` e sugere `/analyze <id>` ou `/cycle <id>`. |
| `/analyze <id-da-spec>` | PO + Tech Lead | **O argumento padrão é o id de uma spec.** Também aceita descrição livre ou ID/link do ClickUp; vazio, oferece as specs aprovadas. Salva **o plano** em `analyze/plan.md` e inicializa o `STATE.md`. |
| `/develop [slug? / --force]` | Desenvolvedor | Lê o plano e **implementa** o slice vertical (`apps/api` → `apps/web`); smoke local; escreve `develop/handoff.md` declarando o instrumento de cada afirmação. Não cria branch nem commita. |
| `/review [foco? / --force]` | Revisor | Revisa o diff contra [`review-checklist.md`](review-checklist.md) **por leitura** + `pnpm check`, aplica correções, deixa a lista "Verificar no `/test`", **resolve a branch**, escreve `review/review.md`, **pede aprovação antes de commitar** e, ao final, pergunta se deve dar **push**. |
| `/test [foco? / manual / --force]` | QA | Gera os critérios de aceite (§9.1), roda Jest unit e e2e da API, cria os testes que faltam e percorre a Web com `agent-browser` (mobile, light, dark). **Única etapa que executa o produto.** |
| `/observe [slug?]` | Observador *(opcional)* | Observação de 2–3 parágrafos em linguagem de negócio, pronta para colar num card. Exige só o `/review`. |
| `/mediate [PR?]` | Mediador de PR *(avulso)* | Triagem dos comentários de uma PR aberta → markdown de replies com status por item. Independente do pipeline. |
| `/cycle [id? / --audit-only / --no-audit / --max-rounds N]` | Orquestrador do ciclo | Roda `/spec --sync` → `/analyze` → `/develop` → `/review` → `/test` **sem parar para perguntar**, acumulando as decisões para um relatório final. Detalhes em [`AI-WORKFLOW.md`](AI-WORKFLOW.md#cycle--o-ciclo-inteiro-numa-tacada). |
| `/commands` | — | Lista os comandos e quando usar cada um. |

> ⚠️ **Colisão de nome**: existe um `/review` global (revisão de PR do GitHub); o deste projeto tem precedência. Para revisão genérica de diff, use `/code-review`. Pelo mesmo motivo o ciclo é **`/cycle`** e não `/loop`, que é comando embutido do Claude Code.

> **`/cycle` é a exceção ao "pergunta antes de decidir".** Ele decide pela recomendação da spec → o padrão do repo → o menor raio de impacto, e leva **toda** decisão ao relatório final com a alternativa descartada. O que ele não abre mão: não commita, não pusha, não cria branch.

> `/spec` e `/write` **não** fazem parte do gate sequencial: rodam antes de existir tarefa. Uma tarefa não precisa nascer de spec: bug e ajuste pontual vão direto ao `/analyze`. Funcionalidade nova, idealmente, nasce de uma.

**`/spec` × `/write`.** O `/spec` **descobre** (varredura ampla do repo e do mercado), **reconcilia** (`--sync`) e **prioriza** (`--next`). O `/write` parte de **uma ideia sua** e a transforma em spec entrevistando você. Ideia na cabeça → `/write`. "O que falta no produto?" → `/spec`.

**Gate sequencial:** cada comando exige a etapa anterior concluída (`/develop`←`analyze`, `/review`←`develop`, `/test`←`review`). Se faltar, ele **para** e manda rodar a anterior. `--force` (ou `--skip-gate`) pula em caso legítimo (hotfix sem plano formal), e o bypass fica registrado no `STATE.md`.

### Argumentos e foco padrão

O argumento é sempre **opcional**. **Sem foco, todos usam a feature mais recente** (o `STATE.md` mais novo em `docs/features/`), e `/review`/`/test` focam nas mudanças atuais (`git diff`) à luz dos artefatos dessa feature. O foco aceita um **slug/caminho** de `docs/features/<slug>`, um caminho de arquivo ou uma descrição.

Assim o fluxo encadeia: `/analyze` gera o plano e o `STATE.md`, e os papéis seguintes leem o **handoff conciso** da etapa anterior, não o plano inteiro.

## Subagents (`.claude/agents/`)

Use via `@menção` para rodar isolado, ou deixe os comandos acionarem.

- **`estrategista-produto`** — inventaria o repo, pesquisa o mercado e escreve as specs em `specs/`; entrevista (pelo `/write`) e reconcilia o backlog com o código; **não implementa nada**. Em `docs/features/` só toca para arquivar a spec entregue (`spec.md` + o campo `spec:` no `STATE.md`).
- **`planejador-tarefa`** — análise PO + tech lead; lê ClickUp/links; escreve `analyze/plan.md` + `STATE.md`; devolve blueprint + "Perguntas em aberto".
- **`desenvolvedor`** — implementa na ordem `apps/api` (schema/migration → domínio → repositório + mapper → use case → controller) → `apps/web` (DTO → service → hook → UI); smoke local; escreve `develop/handoff.md`. **Não cria branch nem commita.**
- **`revisor-codigo`** — revisa o diff + handoff, aplica correções, **é o dono da branch**, escreve `review/review.md`, devolve o plano de commits. **Não commita nem pusha.**
- **`analista-qa`** — roda e cria testes, gera critérios em `test/`, dirige a Web com `agent-browser`. **Único agent que executa o produto**, e começa pela lista "Verificar no `/test`" do `review.md`. Não cria branch nem commita.
- **`observador-tarefa`** — observação final de negócio (`observacao.md`).
- **`mediador-pr`** — triagem de comentários de PR (`pr-review/pr-<n>.md`).
- **`code-reviewer`** — revisor **read-only** avulso, mesmo checklist do `revisor-codigo`, sem tocar em arquivo, branch ou produto.

## Regras que valem para todos

**Convenções de código** — fonte de verdade: o [`CLAUDE.md`](../CLAUDE.md) raiz + [`apps/api/CLAUDE.md`](../apps/api/CLAUDE.md) e [`apps/web/CLAUDE.md`](../apps/web/CLAUDE.md) (auto-carregados) + [`AGENTS.md`](../AGENTS.md) para o contrato entre as apps. O destilado acionável sobre um diff é [`review-checklist.md`](review-checklist.md), **fonte única** do que uma revisão cobra.

**Roteiro de análise** — [`feature-analysis-guide.md`](feature-analysis-guide.md): o checklist que o `/analyze` preenche e do qual o `/test` deriva os critérios de aceite (formato obrigatório na §9.1).

**Contrato API ↔ Web** — toda tarefa que muda rota, payload, resposta ou erro da API inclui a atualização de `apps/web/src/lib/services/*` e `apps/web/src/shared/types/dtos/*`. O plano lista os dois lados; a revisão barra o diff que mexe só num.

**Migration** — vai para produção sozinha no deploy seguinte ao merge (`prisma migrate deploy` no start do container, contra o Supabase). O plano descreve o efeito sobre dados existentes; o handoff cita o SQL; a revisão lê o SQL; migration já na `main` não se edita.

**Quem executa o produto** — regra de ouro 12: front-end não está pronto sem passar pelo `agent-browser`, e isso acontece **uma vez**, no `/test`. O `/develop` faz smoke para se desbloquear; o `/review` lê código e roda `pnpm check`. Nenhum dos dois sobe a app para validar tela nem tira screenshot. Comandos do `agent-browser` **estritamente em sequência**; confira **mobile + light + dark**. **Quem sobe, derruba**: checa a porta antes (`lsof -ti tcp:3000`, `tcp:4000`), reutiliza o que já estiver de pé e mata só os PIDs que abriu. ⛔ Nunca `pkill -f node`/`killall node`. Detalhe no [`review-checklist.md`](review-checklist.md).

**A desconfiança entre etapas tem dono.** Afirmação do handoff sem instrumento é hipótese. O `/review` derruba por **leitura** o que conseguir e converte o resto na lista **"Verificar no `/test`"**, com repro sugerido; o `/test` começa por ela. Afirmação herdada sem medição própria não vira ✅: vira 🔒 não verificado.

**Escrita** ([`.claude/rules/writing-skills.md`](../.claude/rules/writing-skills.md)) — o que **fica no repo** (plano, handoff, review, critérios, relatório, spec, observação, replies de PR) passa pelo **`humanizer`**, em português normal. O que **fica na conversa** sai no estilo **`caveman`**. Prosa comprimida nunca entra em arquivo, código ou mensagem de commit. Nos comandos, o estilo vale só enquanto o comando roda.

**Testes: o nível mais barato que prova o comportamento.** Na API, o `*.service.spec.ts` com fakes cobre regra de negócio, cada `throw` e checagem de posse. O e2e (`*.e2e-spec.ts`, supertest + Postgres) entra quando o objeto do teste é o próprio HTTP: guard, status, envelope, query real, transação, soft delete. Ele roda em todo PR que toca a API, então o motivo de cada e2e novo fica no `test/report.md`. Na Web não há suíte: a prova são os critérios de aceite medidos no browser.

**O CI é o gate final, não o `/review`.** Toda PR roda o [`ci.yml`](../.github/workflows/ci.yml) (lint, typecheck, unit, build e e2e da API; lint, typecheck e build da Web) e só entra na `main` com `CI ok`. Rodar `pnpm check` antes de commitar continua mais rápido que descobrir na PR. O `/review` e o `/test` valem pelo que a máquina não vê: camada errada, guard faltando, contrato desencontrado, copy pt-BR ruim, tela quebrada no dark ou no celular.

**Comentários no código** ([`.claude/rules/code-comments.md`](../.claude/rules/code-comments.md)) — o padrão é **não comentar**; exceção só para regra de negócio não evidente ou trecho difícil, explicando o porquê. **Nunca** referenciar o fluxo de agents (`docs/features/**`, `plan.md`, `handoff.md`, ID de card, "pedido no review").

**Git** ([`.claude/rules/git-commits.md`](../.claude/rules/git-commits.md)):

- **Nenhum commit em `main`** (nem `master`/`production`): branch nova + PR com `CI ok`. O hook `.claude/hooks/block-protected-branch-write.sh` é a rede de segurança.
- **Só o `revisor-codigo` define e cria a branch**, no padrão `<project>/<type>/<title>` (ex.: `api/feat/magic-link-rate-limit`), renomeando a branch `guilhermebittelbrunn/<cidade>` do workspace do Conductor. Valida o nome contra o padrão antes de entregar o plano. Os demais param e sinalizam.
- **Commit só com aprovação explícita**, bloco a bloco, no `/review`. Conventional Commits em inglês, `type(scope): ...`, validados pelo commitlint.
- **Push** só no fim do `/review`, depois de todos os commits, com confirmação.
- Ordem de commit: **`apps/api` → `apps/web` → `docs/features/<slug>`** (o último é `docs(features): <slug>`).

**ClickUp é somente leitura.** Nenhum agent ou comando escreve lá. Levar algo para o card é colagem manual.

## Estrutura por feature (`STATE.md` + etapas)

```
docs/features/<slug>/          ← versionado: o histórico de como a feature foi construída
  STATE.md            ← índice + gate: status por etapa (pending/in-progress/done/blocked)
  spec.md             ← a spec de origem, movida de specs/ na entrega   [/spec --sync]
  analyze/plan.md     ← blueprint (Etapa 1 + Etapa 2)              [/analyze]
  develop/handoff.md  ← blueprint→arquivos, desvios, pendências     [/develop]
  review/review.md    ← achados, correções, branch, commits         [/review]
  test/               ← criterios-aceite.md, report.md              [/test]
  observacao.md       ← resumo de negócio                           [/observe]
  pr-review/          ← triagem de comentários de PR                [/mediate]
```

Com o `spec.md` ao lado do plano, a pasta conta a história em ordem: **por que** (spec) → **como** (plano) → **o que saiu** (handoff) → **o que foi cobrado** (review) → **como foi provado** (test). Bug e ajuste pontual entram direto pelo `/analyze`, sem `spec.md`.

O `STATE.md` é a **fonte da ordem** e o **breadcrumb** entre etapas: como o contexto é limpo (`/compact`, `/clear`) entre comandos, cada um lê esse arquivo pequeno para saber o que já rodou e onde estão os artefatos.

> `docs/features/` **é versionado de propósito**: com o histórico de commits, é o registro de *por que* cada feature ficou como ficou. O `revisor-codigo` inclui a pasta no plano de commits, como último commit. Estar no repo **não** autoriza comentário de código a apontar para lá.
>
> ⛔ **Varra o artefato por segredo antes de commitar.** No projeto de origem deste fluxo, um `test/report.md` gravou a senha da conta de teste no mesmo arquivo em que afirmava que nenhuma senha tinha sido gravada. Senha, token, chave da Stripe, `eventToken` e e-mail real de convidado não entram em artefato.

### O `STATE.md` tem de fechar

O `revisor-codigo` deixa `review = in-progress` de propósito: quem aprova e commita é o orquestrador do `/review`, e é ele quem marca `done`. Esquecer isso deixa o gate mentindo (`review = in-progress` com `test = done`, o que é impossível pela ordem).

- **`/review`, depois do último commit aprovado**: marque `review = done` no `STATE.md` e preencha os commits realizados no `review.md`.
- **`/test`, ao gravar o seu `STATE.md`**: se `review` ainda estiver `in-progress` e **já houver commits da feature**, registre isso no retorno em vez de marcar `test = done` por cima. Um gate que mente é pior que um gate ausente.

## Épicos (tarefas grandes com subtarefas)

Quando a tarefa tem **subtarefas**, o `/analyze` a trata como **épico** e gera:

- `docs/features/<épico>/epic.md` + `STATE.md` do épico: visão, **fundações compartilhadas** (ex.: uma migration, um guard novo, um DTO que várias subtarefas usam), mapa de impacto por app e **sequenciamento**;
- **um plano por subtarefa**: `docs/features/<épico>/<NN>-<subtask>/analyze/plan.md` (+ `STATE.md` próprio).

O `/analyze` pergunta se deve aprofundar **todas as subtarefas agora** ou só montar o `epic.md` + stubs. Depois, **cada subtarefa roda o pipeline completo**: `/develop <subtask> → /review → /test`. A fundação vai primeiro, e a migration do épico, se houver, numa subtarefa só.

**Branch:** branch do épico `<project>/feat/<epic-slug>` (a partir de `main`); cada subtarefa é uma sub-branch `<project>/feat/<epic-slug>-<subtask>` → PR **para a branch do épico**; ao final, **1 PR do épico para `main`**.

## Exemplo de ponta a ponta

```text
0. /write "o organizador baixa o ZIP das fotos do casamento e a tela fica parada por minutos;
          queria ver o progresso e poder fechar a aba e receber o link depois"
   → o estrategista-produto lê downloadMemories (API) e useMemoryCrud (Web), nota que a rota
     está sem guard (PRE-PRODUCTION §3) e que não há e-mail transacional na main;
     pergunta: progresso só na tela ou também por e-mail? limite de fotos por ZIP? fechar a
     brecha de auth entra no corte? Fecha o corte de MVP (progresso na tela + guard de dono;
     e-mail fica fora) e grava specs/memory-download-zip-progress.md + BACKLOG.md.
   → você aprova; a spec fica approved.
1. /analyze memory-download-zip-progress
   → lê a spec e produz docs/features/memory-download-zip-progress/analyze/plan.md + STATE.md
     (analyze=done, spec: memory-download-zip-progress): JwtAuthGuard + checagem de posse no
     use case, resposta em streaming, barra de progresso no detalhes do evento;
     a spec passa a in-progress e CONTINUA em specs/.
2. /develop
   → apps/api: guard, posse, spec + e2e do 401/404; apps/web: service, hook, UI com dark e 375px;
     pnpm check; handoff declara o instrumento de cada afirmação; develop=done.
3. /review
   → revisa por leitura (contrato nos dois lados, guard, copy pt-BR), corrige, cria a branch
     api/feat/memory-download-zip-progress, deixa "Verificar no /test" (progresso real com
     300 fotos, dark no modal), commita bloco a bloco após sua aprovação
     (api → web → docs(features)); pergunta sobre o push; review=done.
4. /test
   → critérios (§9.1), Jest + e2e da API com Postgres local, passada no browser
     (mobile/light/dark) começando pela lista do review; curl sem token → 401;
     test/report.md com os valores medidos; test=done.
5. /observe            (opcional)
   → observação de negócio pronta para colar no card.
6. /spec --sync
   → confere no código que o corte de MVP foi entregue; a spec vira done e é MOVIDA
     (git mv specs/memory-download-zip-progress.md docs/features/memory-download-zip-progress/spec.md);
     o BACKLOG.md a registra em "Entregues".
```

## Skills usadas pelo pipeline

Catálogo completo em [`AI-WORKFLOW.md`](AI-WORKFLOW.md). As que o fluxo aciona diretamente:

| Skill | Onde entra |
|-------|-----------|
| `/market-research` | `/spec` e `/write` — evidência com fonte |
| `/spec-audit` | `/spec --sync` e início do `/cycle` |
| `/prisma-migration` | `/develop` — mudança de schema |
| `/new-use-case` | `/develop` — cada ação nova na API |
| `/new-crud` | `/develop` — o lado Web do slice |
| `agent-browser` | `/test` — passada no browser (exclusivo do `analista-qa`) |
| `humanizer` · `caveman` | todos — arquivo humanizado, conversa comprimida |
| `/code-review` | `/review` — passada genérica de bugs/simplificação |
| `brainstorming` | antes do `/develop`, quando a tarefa cria UI nova |
| `vercel-react-best-practices` | `/develop` e `/review` na frente `(event)` |
| `/security-review` | após o `/review`, em auth, pagamento, upload ou dado de convidado |
