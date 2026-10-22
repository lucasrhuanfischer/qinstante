# Política do `/cycle` — decisões permanentes

Lido pelo [`/cycle`](commands/cycle.md) **antes** de decidir qualquer ambiguidade. Serve para uma coisa:
**transformar pergunta em decisão automática**.

Quando o ciclo roda sozinho, ele decide pela escada `spec → padrão do repo → menor raio de impacto`. Essa
escada funciona no caso geral, mas **adivinha** onde você já tem posição formada. Cada linha escrita aqui é
uma pergunta que deixa de aparecer no relatório final.

> **Como usar.** Decisão que você já tomou duas vezes na mesma direção vira uma linha aqui. Decisão que
> muda por contexto **não** entra: vira pergunta, e é assim que deve ser.
>
> **Precedência**: esta política vence a escada de decisão do `/cycle`, mas **perde** para uma instrução
> direta sua na conversa e para as regras de `.claude/rules/`. Ela não pode autorizar o que aquelas
> regras proíbem.

## 1. Inegociáveis

Nenhuma destas cede, nem com esta política, nem com instrução em prompt de subagent.

- **Não commitar, não pushar, não abrir PR, não criar nem renomear branch** no `/cycle`. Branch é do
  `revisor-codigo` dentro do `/review` interativo; commit é seu. Rodar o ciclo **não é** aprovação de
  commit.
- **Não provisionar infra**: criar bucket no S3, mexer em IAM, criar conta ou domínio na Resend, alterar
  DNS, mexer no projeto da Vercel, no VPS da Hostinger, no banco do Supabase, no painel da Stripe, nos
  secrets do GitHub (`API_ENV_FILE`) ou cadastrar cartão. O ciclo **escreve a pendência** em
  [`docs/PRE-PRODUCTION.md`](../docs/PRE-PRODUCTION.md) e para.
- **Não tocar em banco que não é de dev.** `migration:run`, `migrate deploy`, `db push` e seed só contra o
  Postgres local (`pnpm db:up`, porta 5438). Nunca use uma `POSTGRES_URL` de produção.
- **Não editar migration já aplicada.** Correção é migration nova.
- **Não inventar credencial** e **nunca persistir credencial** em arquivo versionado. Credencial de dev
  reutilizável vai em `.claude/dev-credentials.local.md` (fora do git).
- **Não desativar nem afrouxar teste** para a suíte passar. Teste que falha é defeito até prova em
  contrário.
- **Não aprovar nem rejeitar spec.** Mover para `approved`/`rejected` é decisão de produto, sempre sua.
- **Não tocar no checkout raiz** (`/Users/guilhermebittelbrunn/qinstante`) nem em outro workspace do
  Conductor. Trabalhe só no workspace atual; confirme com `pwd`.
- **Não escrever no ClickUp, no Notion nem no Figma.** São fontes de leitura neste fluxo.

## 2. Produto e escopo

- **Respeitar o corte de MVP da spec.** O que está em "Fora do corte" fica fora. Discordância vira
  "Perguntas em aberto", não implementação.
- **O convidado não ganha atrito.** Qualquer passo a mais na frente `(event)` (cadastro, permissão extra,
  tela intermediária, JS pesado) só entra se a spec pedir explicitamente.
- **Não adotar serviço pago nem dependência nova** sem passar pelo relatório. Se a spec exige, implemente
  com o que já existe no repo e registre a alternativa paga como pergunta. Dependência nova com
  `postinstall` precisa ser liberada em `onlyBuiltDependencies`, e isso também vai ao relatório.
- **Consistência de stack vence economia marginal.** Trocar de provedor (S3, Hostinger, Supabase, Vercel)
  para economizar valor irrelevante na escala atual é otimização prematura. Reavaliar quando houver
  **número medido** cruzando um gatilho declarado (ex.: custo mensal do S3 acima de um valor que você
  definir).
- **Contrato API ↔ Web no mesmo diff.** Mudou a API, a Web acompanha na mesma rodada. Entrega só de um lado
  quando a spec toca os dois é entrega incompleta.

## 3. Implementação

- **Mudanças mínimas.** Não refatorar fora da tarefa. Achou dívida adjacente? Vira achado no backlog, não
  diff.
- **Corrigir na raiz, não replicar workaround.** Se a mesma gambiarra aparece em 3+ lugares, o defeito
  é do componente compartilhado (`src/shared/components/ui`, `BaseRepository`, `BaseService`).
- **Defeito encontrado no caminho, corrija** (com o desvio registrado) em vez de implementar por cima. Vale
  inclusive contra o plano: plano **errado** não se segue, se corrige.
- **Serviço de domínio legado não é modelo.** `validateEventAccess`, `addFile`, `replaceFile` e
  `validateUserAccess` injetam infra; código novo orquestra infra em use case.
- **String vazia é ausência** em variável de ambiente. `.env.example` com `VAR=""` é a forma de desligar
  uma integração, então trate `''` como não configurado (`||`, não `??`).
- **Toda integração opcional precisa de modo degradado**: sem a env, a API sobe, o build passa, a Web
  degrada para o que existia antes, e a API responde com erro tratado (status e mensagem pt-BR), nunca 500
  sem log.
- **Migration segura para deploy automático**: coluna `NOT NULL` com default ou backfill; rename/drop em
  duas etapas quando o código em produção ainda lê a coluna.
- **Validação de borda no servidor**, sempre (class-validator no DTO). Validação só no Yup da Web é o mesmo
  erro de autorização só no front que o [`CLAUDE.md`](../CLAUDE.md) proíbe.
- **Comentário é exceção.** O padrão é não comentar, e nunca citar `plan.md`, `docs/features/`, etapa do
  fluxo ou ID de card ([`rules/code-comments.md`](rules/code-comments.md)).

## 3.1 Quem executa o produto

- **Só o `analista-qa` (`/test`) sobe app, dirige `agent-browser`, tira screenshot e roda `test:e2e`.** O
  `/develop` faz smoke para se desbloquear e não persiste nada; o `/review` lê código e roda os gates
  estáticos (`pnpm lint`, `pnpm typecheck`, `pnpm test`). Divisão e evidência na §7 de
  [`docs/review-checklist.md`](../docs/review-checklist.md).
- **Uma passada de browser por rodada, bem feita.** Fluxos do diff em light, dark e mobile (375 px
  primeiro) numa execução só. Diff sem superfície na Web (só API, só config, só teste) **não sobe
  browser**: cobre com a suíte Jest e, se preciso, requisição direta à API local.
- **Portas**: Web 3000, API 4000, Postgres 5438. Quem sobe derruba, por PID; porta ocupada é do usuário e
  é reutilizada, não derrubada.
- **Screenshot é instrumento, não entregável.** O que prova comportamento é o **texto** do artefato: valor
  medido, rótulo exato, status, contraste. Print com e-mail, nome ou foto de pessoa real não se justifica;
  use imagens de teste próprias para upload de memória.

## 4. Medir antes de afirmar

- **Correção sugerida por outro agent é hipótese, não instrução.** Implemente, **meça**, reverta se não
  funcionar. Código morto que finge resolver é pior que o defeito.
- **Não confiar no "validado" da etapa anterior**, mas a desconfiança tem dono e instrumento definidos.
  O `/review` derruba por **leitura** o que der, e o que não der vira a lista **"Verificar no `/test`"**,
  com repro sugerido; o `/test` começa por ela e **mede**. Afirmação herdada sem medição própria não vira
  ✅: vira 🔒. No projeto de origem deste fluxo, a maioria dos handoffs afirmou algo que a etapa seguinte
  derrubou, e boa parte era "validação visual" auto-reportada.
- **Gate roda com cache.** `--force` no turbo é da auditoria do `/spec --sync`, que existe para desconfiar
  do registrado. Nas demais etapas o cache vale. E **não remeça gate que você não mexeu**: cite o número
  da etapa anterior.
- **Comportamento de `next dev` não é comportamento de produção.** Antes de tratar como defeito de entrega,
  confirme com `pnpm --filter @qinstante/web build && pnpm --filter @qinstante/web start`. Não rode o
  `typecheck` da Web em paralelo com esse build.
- **Nenhum gate lê prosa.** Afirmação barata de medir num doc (`README.md`, `CLAUDE.md`, `ARCHITECTURE.md`,
  `PRE-PRODUCTION.md`) deve ser **medida e corrigida** ao passar por ela. Este repo já teve README
  afirmando Mailpit no `db:up` enquanto o compose da `main` só subia o Postgres.
- **Custo, preço e prevalência exigem fonte com data.** Use `/market-research` e grave em
  `specs/research/` com `collected`/`revalidate_after`. Número sem data é boato.

## 5. Classificar honestamente

- Critério verificado e correto → **aprovado**.
- Critério que falha → **reprovado**.
- Critério que **ninguém consegue verificar** sem infra externa (checkout real da Stripe, entrega real de
  e-mail, bucket de produção) → **não verificado**. Nem aprovado (seria mentira), nem reprovado (seria
  alarme falso que some no ruído).
- **Pré-requisito manual de infra não reprova entrega.** Vira pendência no `PRE-PRODUCTION.md`.
- **Erro próprio vai no relatório.** Se o ciclo introduziu regressão e outro agent pegou, isso é informação
  de primeira ordem sobre a confiabilidade da rodada, e some se for resumido como "corrigido".
- **Lacuna e pendência herdada recebem veredito, não carona.** Ao repassar uma lista da etapa anterior
  (lacuna de teste, pendência, achado), cada item vem marcado: **fechado aqui**, **continua aberto** ou
  **fora de escopo**. Lista copiada adiante sem veredito cresce de rodada em rodada sem que nada se resolva.

## 5.1 Decisão que se repete tem de sair do limbo

Uma recomendação que aparece em **duas rodadas** com a mesma resposta e não vira nada é desperdício
composto: o agent gasta contexto para redescobri-la, e o relatório gasta a sua atenção para reapresentá-la.

Na segunda aparição, o item **sai do relatório** por um destes caminhos:

- **É decisão técnica dentro do mandato do ciclo?** Vira linha desta política e passa a ser automática.
- **Exige julgamento seu (produto, custo, provedor)?** Vira entrada em [`docs/PRE-PRODUCTION.md`](../docs/PRE-PRODUCTION.md)
  ou pendência com dono no `BACKLOG.md` (seção "Decisões estacionadas"), e **para de ser reapresentada**
  até você mexer.
- **É dívida técnica pequena e concreta?** Vira achado no backlog com `arquivo:linha`.

O que não pode é seguir circulando como "recomendação": isso é a terceira categoria fingindo ser as
outras duas.

## 6. Commits (o plano, não a execução)

- Um commit por **app**, na ordem do slice: `apps/api` (schema/migration → domínio → repositório + mapper →
  use case → controller) → `apps/web` (tipos/DTO → service → hook → UI).
- Pulverizar por funcionalidade dentro de cada app. Migration em commit próprio. Testes acompanham o commit
  da funcionalidade que cobrem.
- **Assuntos separados em commits separados**: código da feature · auditoria do backlog (`docs(specs)`) ·
  correção de documentação (`docs`) · artefatos da feature (`docs(features)`, sempre o **último**).
- Mensagens **em inglês**, no padrão `type(scope): descrição curta`, que o commitlint valida.
- Branch proposta no padrão `<project>/<type>/<title>`, a partir da `guilhermebittelbrunn/<cidade>` do
  workspace; quem renomeia é o `revisor-codigo` no `/review`.
- **Aceitável**: commit misto quando isolar exigiria `git add -p`; registre o porquê na mensagem.
- **Confira o índice antes de commitar.** `git add <arquivo> && git commit` commita **tudo que estiver no
  índice**: `git diff --cached --stat` tem de sair vazio antes do primeiro commit, e `git show --stat HEAD`
  é conferido contra o plano depois de cada um. Procedimento em [`rules/git-commits.md`](rules/git-commits.md).
- **Artefato não leva segredo.** `docs/features/` é versionado. Varra antes de incluir no plano.

## 7. Paralelismo

- **Só um workspace roda a auditoria.** Os demais usam `--no-audit`, senão o `BACKLOG.md` é reescrito por
  vários agents ao mesmo tempo.
- **Lote máximo de 3 specs.** Acima disso o custo em tokens e a revisão humana no dia seguinte deixam de
  compensar.
- **Lote só com `contends_on` disjunto.** `depends_on` vazio não basta: ele modela ordem, não contenção.
- **Portas fixas**: dois workspaces não sobem `pnpm dev` ao mesmo tempo (3000/4000 colidem). O `/test` de
  um workspace espera o outro liberar, ou reutiliza o que já está de pé e registra isso.

## 8. Higiene

- **Listar no relatório** toda conta, evento, memória e plano de QA criados no banco local, para limpeza.
- **Preferir dados de teste identificáveis** (`qa-<feature>@example.com`, evento `qa-<feature>`) a
  genéricos.
- Harness temporário criado para teste (página de debug, rota de sonda, script) é **removido** antes de
  terminar.
- Imagens de teste para upload são geradas ou vêm do próprio repo; nunca foto de pessoa real.

---

**Formato:** markdown legível, não configuração executável. O `/cycle` lê este arquivo como instrução, então
uma linha ambígua produz comportamento ambíguo. Escreva a regra **e** o porquê: o porquê é o que permite
ao agente generalizar para o caso que você não previu.
