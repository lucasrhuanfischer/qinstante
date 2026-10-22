# Regra global — commits e branches

Aplica-se a todo o trabalho neste repositório (loop principal e subagents).

- **⛔ REGRA CENTRAL — nenhum commit em branch protegida**: `main`, `master`, `production`. Sem exceção.
  Todo código exige **branch própria** para que o merge aconteça via **Pull Request** para a `main`, com o
  check **`CI ok`** verde. Se o usuário pedir para commitar direto numa delas, recuse e explique.
- **Sempre verifique a branch atual antes de commitar**: `git rev-parse --abbrev-ref HEAD`. Se for
  protegida, pare e crie uma branch de feature primeiro.
- **Dono da branch = `revisor-codigo`**: ele é o único agent que **define o nome** (padrão abaixo) e
  **cria ou renomeia** a branch. `planejador-tarefa`, `desenvolvedor` e `analista-qa` não nomeiam nem
  criam branch; se estiverem em branch protegida, param e sinalizam.
- **Commit só com aprovação explícita do usuário.** Nunca commite ao final de uma tarefa/plano por
  iniciativa própria: o usuário revisa o diff primeiro. O `/review` apresenta o plano de commits e
  commita bloco a bloco, cada um confirmado.

## Branch do Conductor

Todo workspace do Conductor nasce numa branch `guilhermebittelbrunn/<cidade>` (ex.:
`guilhermebittelbrunn/rio-de-janeiro`). Esse nome identifica o workspace, não o trabalho, e **não vai para
PR**. Antes do primeiro commit, o `revisor-codigo` renomeia a branch para o padrão abaixo:

```bash
git rev-parse --abbrev-ref HEAD                   # confirma que é guilhermebittelbrunn/<cidade>
git branch -m <project>/<type>/<title>            # renomeia no lugar; working tree e índice intactos
```

Renomeie só se a branch ainda não foi pushada. Se já existir no `origin`, crie a branch nova a partir dela
(`git switch -c <project>/<type>/<title>`) e deixe a antiga como está; nunca apague branch remota.

## Padrões

O formato da mensagem é **validado pelo commitlint** no hook `commit-msg` (husky,
[`commitlint.config.js`](../../commitlint.config.js), base `@commitlint/config-conventional`). O
`pre-commit` roda o `lint-staged` de cada app (ESLint + Prettier nos arquivos preparados). Mensagem fora do
padrão é **recusada** pelo hook; não contorne com `--no-verify`.

- Branch: `<project>/<type>/<title>`, com `title` em kebab-case (ex.: `api/feat/magic-link-rate-limit`).
- Commit: `type(scope): descrição curta`, no imperativo, minúscula, sem ponto final.
- PR: `type(scope): title`, para a `main`.
- `type` ∈ `feat` / `fix` / `style` / `chore` / `ci` / `refactor` / `perf` / `test` / `docs` / `build` /
  `revert` (os da `config-conventional`).
- `project` (branch) ∈ `api`, `web`, `repo`, `ci`, `claude`, `specs`, `features`:
  - `api` → `apps/api`; `web` → `apps/web`; mudança que atravessa as duas apps no mesmo slice → o
    `project` da app onde a mudança começa (normalmente `api`);
  - `repo` → raiz do monorepo (`package.json`, `turbo.json`, `pnpm-workspace.yaml`, husky);
  - `ci` → `.github/workflows/`; `claude` → `.claude/` e docs do fluxo de IA; `specs` → `specs/`;
    `features` → só artefatos em `docs/features/`.
- `scope` (commit) usa os escopos do `scope-enum` do commitlint: `api`, `web`, `ci`, `deps`, `repo`,
  `contracts`, `claude`, mais `specs` e `features` para documentação do fluxo. A regra é de **aviso**
  (nível 1): escopo fora da lista passa, mas não use um fora dela sem motivo.
- **Idioma — sempre em inglês:** nomes de branch e mensagens de commit/PR são escritos **em inglês**.
  Use o português **apenas** para nome próprio ou termo sem equivalente direto (ex.: `Pix`, `CNPJ`).

## Granularidade

- **Um commit por app:** não misture `apps/api` com `apps/web` no mesmo commit. Ordem do slice vertical:
  **`apps/api` (schema/migration → domínio → repositório + mapper → use case → controller) → `apps/web`
  (tipos/DTO → service → hook → UI) → `docs/features`**. A regra de contrato no mesmo PR se cumpre com
  commits separados na mesma branch.
- **Pulverize por funcionalidade:** dentro de cada app, quebre em **commits pequenos e coesos, um por
  unidade de mudança** (evite commits com +10 arquivos misturando assuntos). Ex.: na `api`, um commit para
  a migration + schema, outro para o use case (service + error + dto + spec), outro para o guard; na `web`,
  um para tipos + service + hook e outro para a tela. Testes acompanham o commit da funcionalidade que
  cobrem.
- **Migration em commit próprio**, com o `.prisma` que a gerou, para ficar fácil de revisar e reverter.
  Nunca inclua edição de migration já aplicada.
- **Artefatos do fluxo:** `docs/features/<slug>/` é versionado (histórico da feature) e entra como
  **último commit**, separado do código: `docs(features): <slug>`. Auditoria do backlog vai em
  `docs(specs): ...`.
  - ⛔ **Varra o artefato por segredo antes de incluí-lo no plano.** `docs/features/` é versionado e vai
    para o GitHub. No projeto de origem deste fluxo, relatórios de teste gravaram senha de conta de QA **no
    mesmo arquivo** em que afirmavam não ter gravado nenhuma. Senha, token (JWT, `event-token`), chave
    (Stripe, AWS, SMTP), conteúdo do `API_ENV_FILE` e e-mail real de pessoa não entram: nem em roteiro de
    teste, nem em bloco de log colado, nem em nome de arquivo. Varra antes de cada commit de artefato:

    ```bash
    git diff --cached -- docs/features | grep -nEi 'password|senha|secret|token|sk_(live|test)_|AKIA|Bearer |@[a-z0-9-]+\.(com|br)'
    ```

    Credencial de dev reutilizável vive em `.claude/dev-credentials.local.md` (fora do git).
  - Screenshot não é versionado (`docs/features/**/screenshots/` e `docs/features/**/test/e2e/` estão no
    `.gitignore`). O print **não** é evidência que sobrevive: prova em imagem tem de virar texto no
    markdown da etapa. Print com e-mail, nome ou foto de pessoa real (inclusive foto de convidado) não se
    justifica.
- **Épicos (tarefas com subtarefas):** branch do épico `<project>/feat/<epic-slug>` (a partir de `main`);
  cada subtarefa é uma sub-branch `<project>/feat/<epic-slug>-<subtask>` que faz PR **para a branch do
  épico**; ao final, um PR do épico para `main`. Dentro de cada subtarefa vale o "um commit por app".

## Executar o plano de commits — confira o índice

`git add <arquivo> && git commit` **não restringe o commit a `<arquivo>`**: commita tudo que estiver no
índice. Se algo já foi preparado antes (um `git mv` de outra etapa, um `git add` anterior), vai junto em
silêncio e o commit cruza assuntos que o plano tinha separado. No projeto de origem deste fluxo, um `git mv`
de spec arquivada deixado no índice entrou no commit do contrato.

- **Antes do primeiro commit:** `git diff --cached --stat` tem de sair **vazio**. Se não sair, descubra o
  que está preparado e decida a qual commit do plano aquilo pertence. Não siga em frente.
- **Depois de cada commit:** `git show --stat --oneline HEAD` conferido contra a lista de arquivos do
  plano. Divergiu, corrija **antes** do próximo.
- O `lint-staged` pode reformatar arquivos preparados: confira que o commit não ganhou nem perdeu arquivo.
- Ainda não pushado → `git reset <base>` (mixed, preserva o working tree) e refaça. Depois do push, não
  reescreva histórico.

## Push

**Push só com o "sim" do usuário, e no fim do `/review`:** depois de **todos** os commits aprovados, o
orquestrador do `/review` **pergunta** se deve sincronizar (`git push -u origin <branch>`). Fora disso,
nunca faça `git push`. Nunca pushe para branch protegida, nunca use `--force`, nunca abra PR por conta
própria.

Lembre o que o merge dispara: push na `main` com mudança de runtime em `apps/api` publica a API
(`deploy-api.yml`, com `prisma migrate deploy` no start do container), e a Vercel publica a Web. Merge é
deploy.

O hook `PreToolUse` `.claude/hooks/block-protected-branch-write.sh` bloqueia
commit em branch protegida, push para branch protegida e `--force` como rede de segurança. A verificação
proativa continua sendo responsabilidade de quem vai commitar.
