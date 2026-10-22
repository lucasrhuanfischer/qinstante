# Trabalhando com IA neste repo

Este repositório vem integrado com o **Claude Code**. Este guia é o **hub**: o que está configurado e quando usar cada coisa.

> **Vai executar uma tarefa?** O fluxo (`/spec` ou `/write` → `/analyze → /develop → /review → /test`, fechando com `/spec --sync`) está em [`TASK-PIPELINE.md`](TASK-PIPELINE.md). Este documento cobre o **ferramental**.

## O que está configurado

| Artefato | Caminho | Para quê |
|----------|---------|----------|
| Memória do projeto | [`CLAUDE.md`](../CLAUDE.md) | Lido sempre. Mapa, comandos, regras de ouro, ponteiros. **Curto** de propósito. |
| Convenções transversais | [`AGENTS.md`](../AGENTS.md) | Contrato API ↔ Web, envelope, erros, hooks/services, formulários, tema. |
| Regras por escopo | [`apps/api/CLAUDE.md`](../apps/api/CLAUDE.md), [`apps/web/CLAUDE.md`](../apps/web/CLAUDE.md) | Auto-carregados ao trabalhar em cada app. |
| Regras globais de conduta | `.claude/rules/*.md` | Sempre em contexto: commits/branches, comentários no código, escrita. |
| Pipeline de tarefas | [`TASK-PIPELINE.md`](TASK-PIPELINE.md) | Comandos, subagents, `STATE.md`, gates, épicos. |
| Backlog de funcionalidades | [`specs/`](../specs/README.md) | O que **ainda falta** no produto, com status auditado contra o código. A spec entregue sai daqui e vai para `docs/features/<slug>/spec.md`. |
| Roteiro de análise | [`feature-analysis-guide.md`](feature-analysis-guide.md) | Checklist de tech lead + formato dos critérios de aceite (§9.1). |
| Checklist de revisão | [`review-checklist.md`](review-checklist.md) | **Fonte única** das invariantes que uma revisão cobra. |
| Arquitetura | [`ARCHITECTURE.md`](ARCHITECTURE.md) | Produto, públicos, auth, persistência, infra de produção, CI/CD. |
| Glossário | [`GLOSSARY.md`](GLOSSARY.md) | Evento, memória, `eventToken`, `availableUntil`, use case, `GenericErrors`… |
| Pendências de produção | [`PRE-PRODUCTION.md`](PRE-PRODUCTION.md) | O que depende de console, DNS ou decisão, com passo a passo e verificação. |
| Slash commands | `.claude/commands/*` | `/spec`, `/write`, `/analyze`, `/develop`, `/review`, `/test`, `/observe`, `/mediate`, `/cycle`, `/commands`. |
| Subagents | `.claude/agents/*` | Os motores do pipeline + o `code-reviewer` read-only. |
| Skills do projeto | `.claude/skills/*` | Procedimentos invocáveis com `/`. |
| Harness | `.claude/settings.json` + `.claude/hooks/` | Permissões, format ao editar, bloqueio de commit em branch protegida. |
| Agendamento | `.claude/cycle-schedule.jsonc` + `scripts/cycle-runner.sh` | `/cycle` fora do horário, via launchd. |

## Comandos

| Comando | Para quê |
|---------|----------|
| `/spec` | Descoberta ampla (varre o repo e o mercado, propõe specs), `--sync` (reconcilia o backlog com o código) e `--next` (recomenda a próxima). Texto livre redireciona para o `/write`. |
| `/write <contexto>` | Transforma **uma ideia sua** numa spec. Você despeja o contexto; o `estrategista-produto` confronta com o repo e levanta requisitos e dúvidas; o comando pergunta em rodadas curtas até fechar problema, público, corte de MVP, regras, critérios de sucesso e fora de escopo; grava `specs/<id>.md` e atualiza o `BACKLOG.md`. No fim, pergunta se a spec vira `approved` e sugere `/analyze <id>` ou `/cycle <id>`. |
| `/analyze` · `/develop` · `/review` · `/test` | As etapas do pipeline. Detalhe em [`TASK-PIPELINE.md`](TASK-PIPELINE.md). |
| `/observe` | Observação final em linguagem de negócio. |
| `/mediate` | Triagem de comentários de uma PR aberta. |
| `/cycle` | A linha inteira sem parar para perguntar (abaixo). |
| `/commands` | Lista os comandos do fluxo e quando usar cada um. |

## Subagents (`.claude/agents/`)

| Agent | Papel |
|-------|-------|
| `estrategista-produto` | Descobre e especifica o que vale construir → `specs/<id>.md` + `specs/BACKLOG.md`. Motor do `/spec` e do `/write`. |
| `planejador-tarefa` | Analisa e planeja (PO + tech lead) → `analyze/plan.md`. |
| `desenvolvedor` | Implementa o slice vertical (`apps/api` → `apps/web`) → `develop/handoff.md`. |
| `revisor-codigo` | Revisa e corrige o diff por **leitura** + gates estáticos, **dono da branch**, propõe os commits → `review/review.md`. Não executa o produto. |
| `analista-qa` | Roda e cria testes (Jest/e2e na API), critérios de aceite e a passada no browser → `test/`. **Único agent que executa o produto.** |
| `observador-tarefa` | Observação final de negócio → `observacao.md`. |
| `mediador-pr` | Triagem de comentários de PR → `pr-review/pr-<n>.md`. |
| `code-reviewer` | Revisão **read-only** avulsa ("revise o diff"), sem tocar em arquivo, branch ou produto. |

`code-reviewer` e `revisor-codigo` aplicam o **mesmo** [`review-checklist.md`](review-checklist.md): o primeiro só relata; o segundo corrige, resolve a branch e monta os commits.

## Skills do projeto

Digite `/` no Claude Code para invocar.

### Scaffolding (criadas para este repo)

- **`/new-use-case`** — um use case na API, de ponta a ponta: DTO (`@Validated*`) → domínio (`static create` + `Guard`) → repositório (interface + `Symbol` + Prisma + fake) → mapper → service → `error.ts` → controller com guard → module → `.service.spec.ts`. Segue `createEvent`.
- **`/prisma-migration`** — mudança no schema modular (`prisma/schema/*.prisma`), `migration:create`, revisão do SQL, soft delete, e a sincronização de mapper, DTO, fakes e tipos da Web.
- **`/new-crud`** — o lado Web de um recurso: DTO → service + registro no `Client` → hooks `useFindXById`/`useXCrud` → página e formulário com Yup, `FormContainer`, `HookForm*` e `dark:`. Segue `event`/`plan`.

Para um recurso novo inteiro: `/prisma-migration` → `/new-use-case` (uma vez por ação) → `/new-crud`.

### Descoberta (criadas para este repo)

- **`/market-research`** — pesquisa **com fontes** para decidir se uma feature vale a pena: concorrentes de galeria de casamento/evento, exigência de provedor (Stripe, AWS, Vercel) ou de lei (LGPD), custo de infra. Hierarquia de fontes (lei/regulador > doc de provedor > página do produto > blog nunca), prevalência medida sobre um painel declarado ("5 de 8"). Grava nota em `specs/research/<topico>.md` com `collected`/`revalidate_after`.
- **`/spec-audit`** — reconcilia `specs/` com o **código** (não com o `status` gravado), cruza com `docs/features/*/STATE.md`, detecta deriva e regressão, regrava o `BACKLOG.md`. Motor do `/spec --sync`.

### Da comunidade (orientação)

- **`agent-browser`** — automação de browser para navegar, preencher, clicar e tirar screenshot. Base da passada do `/test` e **exclusiva do `analista-qa`**. Carregue o uso real com `agent-browser skills get core` (e `... get dogfood` para QA exploratório). Requer `npm i -g agent-browser && agent-browser install`.
- **`vercel-react-best-practices`** — regras de performance React/Next. Prioridade na frente `(event)`.
- **`frontend-design`** · **`ui-ux-pro-max`** — direção visual e base consultável de UI/UX.
- **`web-design-guidelines`** — revisão de UI contra guidelines de interface e acessibilidade.
- **`copywriting`** · **`seo-audit`** · **`ai-seo`** — copy, SEO técnico e AI search da `(home)`.
- **`brainstorming`** — fecha o design com você **antes** de codar UI nova (tem gate de aprovação).
- **`caveman`** — estilo comprimido para a **conversa**. Nunca em arquivo. O par dela é a `humanizer` (global), obrigatória antes de salvar prosa. Fronteira em [`writing-skills.md`](../.claude/rules/writing-skills.md).

> Skill nova da comunidade: `npx skills add <repo> --skill <nome>` e **mova** a pasta de `.agents/skills/<nome>` para `.claude/skills/<nome>`, que é onde o Claude Code descobre skills do projeto.

## Quem executa o produto (uma etapa, não quatro)

**Política** (regra de ouro 12): fluxo que toca `apps/web` não está pronto sem ser percorrido com `agent-browser`, e isso acontece **uma vez**, no `/test`, pelo `analista-qa`.

| etapa | executa | evidência que persiste |
|-------|---------|------------------------|
| `/develop` | smoke local, só para se desbloquear | nenhuma |
| `/review` | `pnpm check` (lint · typecheck · Jest · build) | nenhuma |
| `/test` | Jest unit + e2e da API (com Postgres) **e** passada de browser com `agent-browser` | o **texto** do `test/report.md` |
| CI | lint · typecheck · unit · build · e2e da API; lint · typecheck · build da Web | log do job |

A Web não tem teste automatizado. Na entrega de front-end, quem prova o comportamento são os critérios de aceite medidos no browser.

No projeto de origem deste fluxo, a validação visual chegou a ser feita pelas quatro etapas. A medição derrubou a prática: o browser no `/review` rendia quase nenhum achado e custava uma terceira passada pelo mesmo fluxo, enquanto os achados graves vinham de **remedir afirmação do handoff** (com `curl`, cronômetro, consulta no banco), não de olhar imagem.

**A desconfiança entre etapas mudou de dono, não sumiu.** Lá, na maioria das features o `develop/handoff.md` afirmou algo que a etapa seguinte derrubou, e boa parte dessas afirmações era de validação visual. Então:

- o **`/develop`** declara o **instrumento** de cada afirmação (comando, consulta, contagem). Sem instrumento, escreve "a verificar no `/test`";
- o **`/review`** derruba por leitura o que conseguir e converte o resto na lista **"Verificar no `/test`"**, com repro sugerido;
- o **`/test`** começa por essa lista. Afirmação herdada é **hipótese**: ou o QA mede, ou o critério fica 🔒 não verificado. Nunca ✅.

Operacional da passada de browser, no `/test`:

1. **Cheque a porta antes de subir** (`lsof -ti tcp:3000`, `lsof -ti tcp:4000`, `lsof -ti tcp:5438`). Ocupada significa ambiente seu: o agent reutiliza e **não derruba**. Livre, ele sobe guardando o PID: `pnpm db:up` (Postgres), `pnpm --filter @qinstante/api dev` (4000) e `pnpm --filter @qinstante/web dev` (3000).
2. Carregue o workflow da skill: `agent-browser skills get core`.
3. **Uma passada, bem feita**: os fluxos do diff em **mobile primeiro** (375px), depois desktop, em **light e dark** (alternando pelo `themeToggleButton` e conferindo que persiste no reload), e os cenários dos critérios de aceite. Fluxo do convidado: entre pelo link com `?t=` de um acesso real do banco local. Diff sem superfície de runtime (só API, só config, só teste) **não sobe a Web**.
4. ⚠️ **Rode os comandos do `agent-browser` estritamente em sequência.** Chamadas concorrentes travam o daemon e os screenshots passam a sair da aba errada, sem aviso.
5. **Devolva as portas**: mate só os PIDs que o agent abriu, inclusive quando a validação falha ou é abortada. ⛔ Nada de `pkill -f node` ou `killall node`, que derrubariam seu editor e os outros workspaces.
6. **Screenshot é instrumento, não entregável.** Fica em `docs/features/**/screenshots/` ou `docs/features/**/test/e2e/`, que não entram no git (garanta as duas linhas no `.gitignore`). O que prova comportamento é o **texto** do `report.md`: o valor medido, o rótulo exato, o status HTTP, o contraste.

## Skills globais úteis

- **`/code-review`** — revisão de diff de propósito geral (bugs + simplificação). Usada dentro do `/review`.
- **`/security-review`** — revisão de segurança das mudanças pendentes. Obrigatória em auth, pagamento, upload e rota sem guard.
- **`/verify`** — sobe a app e confirma que uma mudança funciona de verdade (fora do pipeline formal).

## Harness (`.claude/settings.json`)

- **Permissões**: allowlist dos comandos rotineiros (`pnpm lint/typecheck/test/check/build/dev`, `pnpm --filter @qinstante/... `, `turbo`, `git` read-only, `agent-browser`) para reduzir prompts.
- **Hook de formatação** (`PostToolUse`, `.claude/hooks/format-edited-file.sh`): a cada `Edit`/`Write`, descobre a app do arquivo e roda **ESLint `--fix` + Prettier só naquele arquivo**, com a config da app (API: ESLint 8, 2 espaços; Web: ESLint 9, 4 espaços). Não bloqueia (sempre sai 0). ⚠️ O ESLint da API reordena imports (`import/order`); escreva o import e o uso na mesma edição.
- **Hook de proteção de branch** (`PreToolUse`, `.claude/hooks/block-protected-branch-write.sh`): nega `git commit` em `main`/`master`/`production`, `git push` para uma delas e qualquer `git push --force`. Rede de segurança para [`git-commits.md`](../.claude/rules/git-commits.md), não substituto da verificação.
- **Typecheck não roda por hook** (custo alto por edição). Rode `pnpm check` antes de concluir: é o que o CI cobra.
- **Rede fora da máquina**: o hook e a disciplina existem só no clone com o ferramental. Quem garante lint, tipos, testes e build em toda PR é o [`ci.yml`](../.github/workflows/ci.yml), com o check `CI ok`.
- `.claude/settings.local.json` é pessoal e não vai para o git.

> ⚠️ Os hooks e os comandos `pnpm` dependem de `node_modules` no workspace atual. Em workspace novo do Conductor, rode `pnpm install` (e `pnpm db:up` se for testar) antes de pedir validação a um agent.

## Regras sempre em contexto (`.claude/rules/`)

Carregadas em toda sessão, por isso curtas:

- [`git-commits.md`](../.claude/rules/git-commits.md) — branch protegida, padrão `<project>/<type>/<title>`, Conventional Commits em inglês, um commit por app (`apps/api` → `apps/web` → `docs/features`), push só com aprovação.
- [`code-comments.md`](../.claude/rules/code-comments.md) — o padrão é não comentar; e **nunca** referenciar o fluxo de agents no código, mesmo `docs/features/` estando versionado.
- [`writing-skills.md`](../.claude/rules/writing-skills.md) — `humanizer` no que vira arquivo, `caveman` no que fica na conversa; prosa comprimida nunca entra em arquivo, código ou commit.

## Fluxo recomendado para uma feature

Formal, com rastreio em disco → o [pipeline](TASK-PIPELINE.md): `/write` (ideia sua) ou `/spec` (descoberta) → `/analyze → /develop → /review → /test` (+ `/observe`), fechando com `/spec --sync`.

Autônomo, quando você não vai acompanhar → **`/cycle`** (abaixo).

Informal, para mudança pequena:

1. Descreva a mudança. Recurso novo: `/prisma-migration` → `/new-use-case` → `/new-crud`.
2. As regras de cada app carregam sozinhas; aponte o recurso de referência (`event`, `plan`).
3. Ao concluir: `pnpm check`. É o mesmo que o CI cobra.
4. **Se tocou a Web**: percorra o fluxo com `agent-browser` (mobile, light, dark). No pipeline formal isso é do `/test`; numa mudança informal, quem fez a mudança faz a passada.
5. Passe o `code-reviewer` (ou `/code-review`) no diff. Em auth, pagamento, upload ou dado de convidado, rode `/security-review`.

## `/cycle` — o ciclo inteiro numa tacada

[`/cycle`](../.claude/commands/cycle.md) roda `/spec --sync`, escolhe a próxima spec do [`BACKLOG.md`](../specs/BACKLOG.md) e a leva por `/analyze → /develop → /review → /test` **sem parar para perguntar**. Existe para uma situação: **você não vai estar na frente da tela**.

```bash
/cycle                               # audita o backlog e ataca a spec recomendada
/cycle magic-link-rate-limit         # força uma spec (vence a recomendação, mas registra a divergência)
/cycle --audit-only                  # só o /spec --sync
/cycle --max-rounds 3                # teto do vai-e-volta /test ↔ /review (padrão 2)
/cycle memory-download-zip-progress --no-audit   # em workspace paralelo, sem auditar
```

**O que ele faz com as perguntas.** Onde o `/analyze` ou o `/develop` parariam, ele decide nesta ordem: a recomendação da **spec** → o **padrão vigente no repo** → a opção de **menor raio de impacto**. Cada decisão vai para o relatório final **com a alternativa descartada**, para você desfazer o que não gostar. Só chegam até você as perguntas de **julgamento humano** (aprovar spec, adotar serviço pago, mudar preço ou prioridade), agrupadas e com resposta recomendada.

**O que ele não faz.** ⛔ **Não commita, não pusha, não abre PR, não cria branch.** Deixa o working tree pronto e apresenta o plano de commits. Rodar o `/cycle` **não é** aprovação de commit.

**Onde as pendências ficam.** Tudo que exige ação externa (painel da Stripe, DNS, Hostinger, Vercel, variável em produção) vai para [`PRE-PRODUCTION.md`](PRE-PRODUCTION.md), com passo a passo, o que acontece sem e como verificar.

### Por que ele é desconfiado de propósito

Três comportamentos parecem paranoia e vêm de rodada real no projeto de origem deste fluxo:

- **Cada etapa reverifica a afirmação de maior risco da anterior.** Um handoff já deu como validado um fallback de imagem que na verdade derrubava a página inteira; apareceu porque o revisor não aceitou o screenshot de terceiro. O `/review` derruba o que conseguir **lendo código** e passa o resto para "Verificar no `/test`"; o `/test` mede.
- **Defeito de produção achado no `/test` volta ao `/review`**, não vira nota de rodapé. A correção que o QA sugere é **hipótese**: o revisor implementa, mede e reverte se não funcionar. Numa rodada, a correção óbvia era uma regressão de segurança disfarçada.
- **Critério que ninguém verifica sem infra externa fica 🔒 "não verificado"** (webhook live da Stripe, entrega de e-mail real, deploy na Hostinger): nem aprovado (seria mentira), nem reprovado (seria alarme falso).

### Limites honestos

- Uma rodada completa é **cara e longa** e pode esbarrar em limite de sessão. O estado vive no `STATE.md` e nos artefatos; ao retomar, retome o **subagent pelo `agentId`** em vez de abrir outro.
- Ele **não** substitui os comandos individuais. Quem acompanha de perto roda um a um: o feedback chega mais cedo e sai mais barato.
- O nome é `/cycle` e não `/loop` porque **`/loop` é comando embutido** do Claude Code (agenda um prompt em intervalo). Os dois se combinam, e o nome igual seria ambíguo.

## Rodar várias features em paralelo

O gargalo não é agendamento, é escolher specs que não brigam. Dois campos da spec governam isso:

| campo | pergunta | exemplo |
|-------|----------|---------|
| `depends_on` | "pode ser feito **antes**?" | `magic-link-rate-limit` precisa do magic link entregue |
| `contends_on` | "pode ser feito **ao mesmo tempo**?" | duas specs que mexem em `prisma/schema/event.prisma` e no `EventMapper` |

`depends_on` vazio **não** significa paralelizável. O `/spec --sync` calcula os **lotes paralelos** a partir do `contends_on` e escreve a tabela no `BACKLOG.md`.

**A regra que evita estrago:** só **um** workspace roda a auditoria (`/cycle` normal ou `/cycle --audit-only`); os outros rodam `/cycle <id> --no-audit`. Senão vários agents reescrevem o `BACKLOG.md` ao mesmo tempo.

```bash
# workspace A (o que audita)
/cycle
# workspaces B e C
/cycle memory-download-zip-progress --no-audit
/cycle event-cover-crop --no-audit
```

Cuidado extra com **migration**: duas features paralelas que criam migration geram pastas com timestamps independentes e podem conflitar no schema. Ponha `prisma/schema/*.prisma` no `contends_on` das duas. Lote disjunto reduz conflito, não elimina. O teto prático é **3 specs** por noite: acima disso, o custo e a revisão humana do dia seguinte deixam de compensar.

## Agendar o ciclo (trabalho noturno)

Configuração declarativa em [`.claude/cycle-schedule.jsonc`](../.claude/cycle-schedule.jsonc): horário, workspace, comando, modelo e esforço por job. Quem lê é [`scripts/cycle-runner.sh`](../scripts/cycle-runner.sh), que invoca o Claude Code em modo headless (`claude -p`) dentro do workspace certo do Conductor (`/Users/guilhermebittelbrunn/conductor/workspaces/qinstante/<cidade>`).

**Configure nesta ordem**, cada passo só depois do anterior passar:

```bash
scripts/cycle-runner.sh --selftest               # 1. ambiente + headless (~10 s, modelo barato)
scripts/cycle-runner.sh --list                   # 2. o que está configurado
scripts/cycle-runner.sh --dry-run nightly-audit  # 3. workspace, branch e comando, sem executar
scripts/cycle-runner.sh nightly-audit            # 4. uma execução real, você acompanhando
scripts/cycle-runner.sh --install                # 5. só depois que o passo 4 deu certo
scripts/cycle-runner.sh --uninstall              #    desfaz o passo 5
```

O `--selftest` confere dependências (`claude`, `jq`, `perl`, `caffeinate`, `git`), valida o JSONC, checa que cada job aponta para um workspace existente fora de branch protegida e **prova que `claude -p` resolve um slash command do projeto**. Job desabilitado com problema avisa, não reprova.

**O que funciona e o que não funciona**:

- O `/loop` embutido e o `CronCreate` vivem **na sessão**: morrem quando você fecha o Claude Code. Servem para "daqui a 2h faça X", não para trabalho noturno.
- O que sobrevive ao terminal fechado é o **launchd** (macOS) chamando o runner. O Mac precisa estar **ligado e acordado**: o runner segura o sono com `caffeinate` enquanto roda, mas não acorda máquina suspensa.
- O runner escreve **dentro do workspace do Conductor**, na branch dele. De manhã você abre o Conductor, vê o diff e revisa como sempre.
- ⛔ O runner roda o `/cycle`, que **não commita**. Você acorda com working tree sujo e um plano de commits. O log confere: `commits criados` diferente de zero vira aviso.
- ⚠️ **`--install` e dias úteis**: o launchd não aceita intervalo no dia da semana; um cron com `1-5` é instalado rodando todo dia. Para dias úteis de verdade, crie um job por `dow`. O `--install` avisa.
- O runner **recusa rodar em branch protegida**, antes de gastar um token.
- Job que precisa de banco: o workspace precisa do Postgres de pé (`pnpm db:up`) antes do horário, ou o `/test` marca o e2e como 🔒.

Cada execução deixa log em `.claude/cycle-logs/<job>-<data>.log` (fora do git).

## CI/CD e deploy: o que dispara o quê

Três gatilhos independentes:

- o **CI** (`.github/workflows/ci.yml`), que decide por arquivo alterado quais jobs rodar;
- o **deploy da API** (`deploy-api.yml`), chamado pelo CI em push na `main` só quando muda algo que entra
  na imagem de produção (saída `api_deploy` do job `changes`);
- a **Vercel**, pela integração Git, com o `apps/web/vercel-ignore.sh` decidindo se builda (compara com o
  último commit publicado).

| Mudou só em… | CI | Deploy da API (Hostinger) | Vercel (Web) |
|--------------|----|---------------------------|--------------|
| `.claude/`, `docs/`, `specs/`, `scripts/`, qualquer `*.md` (inclusive `apps/*/CLAUDE.md` e READMEs) | só `changes` + `CI ok` | não | não |
| código de `apps/api` (`src/`, `prisma/`, `Dockerfile`, `package.json`, compose) | API + API e2e | **sim**, no push na `main` | não |
| só testes ou config de lint/teste da API (`*.spec.ts`, `*.e2e-spec.ts`, `jest*`, `.eslintrc.js`, `.prettierrc`) | API + API e2e | não | não |
| `apps/web/**` (fora `*.md`) | Web | não | **sim** (preview na branch/PR, produção na `main`) |
| `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `package.json` raiz, `packages/**` | API + Web | **sim** na `main` | **sim** |
| `turbo.json`, `.nvmrc` | API + Web | não | não |
| `.github/workflows/ci.yml`, `deploy-api.yml`, `.github/actions/**` | API + Web (valida o workflow) | não | não |
| outros arquivos de `.github/` (dependabot, template de PR) | só `changes` + `CI ok` | não | não |

Consequências práticas:

- Mudança de ferramental de IA ou de documentação é barata em qualquer pasta: entra por PR e o `CI ok` passa
  sem rodar job de app nem publicar nada.
- Mudar o workflow de deploy não publica a API. Para testar o deploy depois de mexer nele, use o disparo
  manual.
- **Deploy manual da API**: Actions → Deploy API (Hostinger) → Run workflow. Serve para aplicar variável
  nova do `API_ENV_FILE`, testar mudança no workflow ou fazer rollback (`API_IMAGE_TAG=sha-xxxxxxx`).
- Rodar o CI manualmente (`workflow_dispatch`) roda os jobs das duas apps, mas não faz deploy (o deploy só
  sai de `push` na `main`).
- Quem mexer nos filtros do `ci.yml` ou no `vercel-ignore.sh` atualiza esta tabela no mesmo PR.

## Mantendo a base de IA saudável

- **Rode `/spec --sync` ao fim de cada entrega.** Ele confere no código o que foi entregue, em vez de acreditar no `status` gravado. Backlog que ninguém audita parece confiável e não é.
- Nota de pesquisa vencida (`revalidate_after`): revalide só o que mudou (preço, prevalência, regra do provedor).
- Convenção mudou: atualize o `CLAUDE.md` raiz (regras de ouro, mapa), mantendo-o curto; o detalhe vai para `AGENTS.md` e para o `CLAUDE.md` da app.
- Invariante nova que a revisão deve cobrar: entra em [`review-checklist.md`](review-checklist.md), um lugar só.
- Padrão novo reutilizável: considere uma skill em `.claude/skills/<nome>/SKILL.md`.
- Termo novo de produto: entra no [`GLOSSARY.md`](GLOSSARY.md).
