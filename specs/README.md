# `specs/` — backlog de funcionalidades do Qinstante

Esta pasta é a **entrada do ciclo de desenvolvimento** deste repositório. Enquanto `docs/features/<slug>/`
guarda o histórico de *como* uma tarefa foi construída, `specs/` guarda o catálogo do que **ainda vale a
pena construir**, e o porquê.

> **Regra que define a pasta:** `specs/` contém **apenas o que não foi entregue**. Quando uma spec é
> concluída, ela **sai daqui** e passa a viver em `docs/features/<slug>/spec.md`, junto do plano, do
> handoff, da revisão e dos testes daquela feature. Olhar para `specs/` é ver o que falta.

> **O Qinstante é um produto.** Uma spec entra aqui se resolve um problema real do **organizador**, do
> **convidado**, do **admin** ou de quem desenvolve e opera o sistema, e se o valor compensa o esforço e o
> custo de infra. A pergunta é "isso ajuda a vender, usar ou manter o Qinstante?", não "isso é genérico?".

## O ciclo (loop engineering)

```
        ┌─────────────────────────── ciclo fechado ───────────────────────────┐
        │                                                                     │
   /spec ──→ /analyze ──→ /develop ──→ /review ──→ /test ──→ /observe ────────┘
  descobrir    planejar    implementar   revisar     QA      comunicar
  /write
  (specs/)   (docs/features/<slug>/ ......................................)
```

1. **`/spec`** varre o repositório, confronta com o mercado e escreve/atualiza specs aqui. **`/write
   <ideia>`** transforma uma ideia sua numa spec, entrevistando você até fechar problema, público, corte e
   critérios.
2. Você escolhe uma spec e roda **`/analyze <id>`** (o nome da spec é o argumento padrão do `/analyze`). O
   plano técnico nasce da spec, e o `STATE.md` da feature aponta de volta para ela.
3. O pipeline segue normalmente (`/develop → /review → /test`). **A spec fica aqui o tempo todo**, com
   status `in-progress`: enquanto não estiver entregue, ela é backlog.
4. **`/spec --sync`** reconcilia o backlog com o código. O que foi entregue vira `done` **e é movido** para
   `docs/features/<slug>/spec.md`; o que perdeu sentido vira `rejected`/`superseded`. O ciclo recomeça com o
   backlog já limpo.

O que faz disso um *loop* e não uma lista de desejos é o passo 4: **o backlog é auditado contra a
realidade do código**, não mantido à mão. E como a spec entregue **sai da pasta**, `specs/` não acumula: o
tamanho dela é a medida do que falta.

## Ciclo de vida de uma spec

```
specs/<id>.md                          docs/features/<slug>/
├── proposed    (/spec ou /write)            │
├── approved    (você triou)                 │
├── in-progress (/analyze <id> …             │
│               … /develop /review /test)    │
└── done ──────── /spec --sync move ────────→ spec.md   ← junto do plano, handoff, review e testes
```

**Quem move:** o `/spec --sync`, e **só depois de confirmar no código** que o corte de MVP foi entregue
**e está na `main`**. Nunca mova à mão e nunca mova por acreditar no `status` gravado: é essa verificação
que sustenta o loop.

**Como move:** `git mv specs/<id>.md docs/features/<slug>/spec.md`, para preservar o histórico do arquivo.
No destino, o frontmatter fica com `status: done`, `feature: <slug>` e a data de entrega.

**O que NÃO sai daqui:** `rejected`, `superseded` e `deferred` permanecem em `specs/`. Eles não têm feature
para onde ir, e são a memória que impede o `/spec` de repropor a mesma coisa na próxima rodada. O
`BACKLOG.md` os separa da fila ativa.

## Spec × plano — a fronteira

| | `specs/<id>.md` | `docs/features/<slug>/analyze/plan.md` |
|---|---|---|
| Responde | **o quê** e **por quê** | **como** |
| Dono | `estrategista-produto` (`/spec`, `/write`) | `planejador-tarefa` (`/analyze`) |
| Contém | problema, público, evidência, corte de MVP, regras de negócio, impacto por app em alto nível, riscos | schema Prisma, use case, DTO, guard, service/hook da Web, árvore de arquivos, pseudo-diffs, ordem de commit |
| Vive | até ser entregue ou rejeitada | por tarefa, junto do histórico |

Uma spec **não** contém pseudo-diff, nome de arquivo a criar nem assinatura de função. Se você está
escrevendo isso, já é `/analyze`.

## Estrutura

```
specs/
  README.md          ← este arquivo
  BACKLOG.md         ← índice priorizado (fonte da ordem)
  TEMPLATE.md        ← esqueleto de uma spec nova
  <id>.md            ← uma spec por arquivo
  research/          ← notas de pesquisa de mercado, com fontes e data
    <topico>.md
```

- **`id` = nome do arquivo = slug em inglês** (`magic-link-rate-limit`, `shared-contracts-package`), igual
  à convenção de `docs/features/`. O **conteúdo é em português**.
- O `BACKLOG.md` é a **fonte da ordem**; o arquivo da spec é a fonte do conteúdo. Os dois são atualizados
  juntos pelo `/spec` e pelo `/write`.

## Frontmatter (obrigatório)

```yaml
---
id: magic-link-rate-limit
title: Limite de envio nos endpoints de magic link
status: proposed
value: alto            # alto | médio | baixo — valor para quem usa ou opera o Qinstante
effort: P              # P (≤1 dia) | M (2–4 dias) | G (>1 semana)
audience: interno      # organizador | convidado | admin | interno — quem colhe o benefício
area: [apps/api]       # apps tocadas: apps/api, apps/web, packages/<nome>
source: discovery      # discovery (/spec) | user (/write) | finding (achado de auditoria/revisão)
depends_on: []         # ORDEM — ids de specs ou features que precisam estar na main antes
contends_on: []        # CONTENÇÃO — arquivos compartilhados existentes que esta spec altera
feature: -             # slug em docs/features/<slug> quando entra em execução
updated: 2026-10-21
---
```

### `status`

| status | significa | onde o arquivo vive | quem move |
|--------|-----------|---------------------|-----------|
| `proposed` | escrita pelo `/spec` ou pelo `/write`, ainda não triada por você | `specs/` | `/spec`, `/write` |
| `approved` | você aprovou; está na fila para virar tarefa | `specs/` | você (via `/spec` ou `/write`) |
| `in-progress` | tem uma feature em `docs/features/` em andamento, ou entregue mas ainda não na `main` | `specs/` | `/analyze <id>` |
| `done` | entregue, **na `main`** e **confirmada no código** | **`docs/features/<slug>/spec.md`** | `/spec --sync` |
| `deferred` | vale, mas não agora (motivo obrigatório) | `specs/` | você |
| `rejected` | não vai acontecer (motivo obrigatório) | `specs/` | você |
| `superseded` | absorvida por outra spec (aponte qual) | `specs/` | `/spec` |

### `audience`

- **`organizador`**: quem cria o evento e paga. Painel `(painel)`, planos, checkout, galeria, apresentação.
- **`convidado`**: quem entra pelo link/QR sem cadastro e envia fotos. Frente `(event)`, no celular, em
  rede ruim. Performance e simplicidade pesam mais que tudo.
- **`admin`**: operação interna do Qinstante pelo painel (`UserRoleGuard`): planos, usuários, suporte.
- **`interno`**: quem desenvolve e opera o sistema. CI, contratos compartilhados, observabilidade,
  segurança, custo de infra, conformidade (LGPD).

Um backlog saudável não é só `organizador`. Só funcionalidade visível produz um produto bonito que ninguém
consegue operar; só `interno` produz uma base impecável que não vende.

### `source`

- **`discovery`**: proposta pelo `/spec` numa varredura do repo e do mercado.
- **`user`**: veio de uma ideia sua, pelo `/write`. A seção "Evidência" registra o que você disse e o que
  a entrevista fechou; evidência de mercado é bem-vinda, mas não obrigatória.
- **`finding`**: nasceu de um achado da auditoria ou de uma revisão, grande demais para ser tarefa direta.

### `depends_on` × `contends_on`

São **eixos diferentes**, e confundir os dois é o erro que o segundo campo existe para impedir:

| campo | pergunta que responde | o que impede |
|-------|-----------------------|--------------|
| `depends_on` | "isto pode ser feito **antes** daquilo?" | **ordem**: A precisa do que B entrega |
| `contends_on` | "isto pode ser feito **ao mesmo tempo** que aquilo?" | **contenção**: A e B editam o mesmo arquivo |

`depends_on` aceita id de spec **ou** slug de feature em andamento fora do backlog (registrada na seção
"Em andamento fora do backlog" do [`BACKLOG.md`](BACKLOG.md)). A dependência só está satisfeita quando o
código dela está na `main`: branch aberta não conta.

Duas specs com `depends_on: []` podem colidir: duas features que não dependem uma da outra podem alterar
as duas o mesmo `apps/api/src/shared/core/infra/prisma/base.repository.ts`. `depends_on` nunca veria isso,
porque não é ordem, é disputa por arquivo.

**`contends_on` lista os arquivos compartilhados específicos que a spec vai *modificar*, e onde duas
features rodando em paralelo produziriam conflito de merge caro.** É uma lista **curta**, tipicamente 0 a
3 entradas. Ela alimenta o cálculo de [lotes paralelos](BACKLOG.md#lotes-paralelos), não descreve o raio
de impacto da spec (isso é o `area:`, grosso demais para esta finalidade).

**O que NÃO entra, e por quê:**

| não entra | por quê |
|-----------|---------|
| `specs/BACKLOG.md` | resolvido por **processo** (só um workspace roda a auditoria; os outros usam `--no-audit`), não por dado |
| arquivos em `docs/` | markdown não quebra build e o conflito é barato de resolver à mão |
| arquivos que a spec apenas **lê** | ler não conflita |
| arquivos **novos** que a spec cria | arquivo que não existe não tem com o que conflitar |
| migrations novas em `prisma/migrations/` | cada uma é uma pasta nova; o conflito real está no `.prisma` que elas acompanham |

**O que entra:** arquivo de código ou configuração, **existente**, **compartilhado**, que a spec
**altera**, e que é plausível que outra spec do backlog também altere. Os campeões de disputa neste repo:

- **schema e módulos agregadores da API**: `apps/api/prisma/schema/*.prisma`, `apps/api/src/app.module.ts`,
  `*Application.module.ts`, `apps/api/src/shared/config/` (leitura de env);
- **bases herdadas**: `apps/api/src/shared/core/infra/prisma/base.repository.ts`,
  `apps/api/src/shared/core/logic/genericErrors.ts`, `apps/api/src/shared/exceptions/httpException.filter.ts`;
- **clientes e roteamento da Web**: `apps/web/src/lib/clients/client.ts`, `apps/web/src/lib/clients/event.ts`,
  `apps/web/src/proxy.ts`, `apps/web/src/app/api/v1/[...path]/route.ts`;
- **pontos únicos de configuração**: `package.json` da raiz, `pnpm-workspace.yaml`, `turbo.json`,
  `.github/workflows/ci.yml`.

**Na dúvida, inclua.** Um falso positivo custa uma feature rodando em série; um falso negativo custa um
merge conflict noturno, sem ninguém acordado para resolver.

> **Detalhe de sintaxe:** caminho que contenha `[` ou `]` (rotas do Next, como
> `apps/web/src/app/(event)/(private)/evento/[slug]/...`) **precisa de aspas** dentro da lista: em YAML
> flow, colchete é indicador e quebra o parsing. Os demais caminhos, inclusive os com `(grupo)`, vão sem
> aspas.

## Regras de qualidade de uma spec

1. **Evidência dos dois lados.** Toda spec cita (a) o que **já existe no repo**, com `arquivo.ts:linha`, e
   (b) por que vale fazer: dado de uso, pedido de cliente, exigência de provedor ou de lei, ou prática de
   mercado com URL e data. Spec `source: user` pode ter como evidência o seu relato, registrado como tal.
2. **Corte de MVP explícito.** A menor fatia vertical que entrega valor observável, no padrão do slice de
   referência `event`. O resto vai para "Fora do corte".
3. **Público e custo explícitos.** Quem ganha (organizador, convidado, admin, interno) e quanto custa em
   infra (S3, e-mail, Stripe, Hostinger, Supabase, Vercel).
4. **Nada de duplicar o que existe.** Antes de propor, procure o use case, service ou componente já
   presente. Uma spec que reimplementa algo existente é um bug do processo.
5. **Ceticismo sobre hype e sobre número.** Preço, limite de plano e prevalência só com fonte e data; o
   que não foi confirmado é marcado "a pesquisar".

## Notas de pesquisa (`specs/research/`)

Pesquisa de mercado envelhece. Cada nota traz `collected:` (data) e `revalidate_after:` no frontmatter, e
lista as URLs consultadas. Uma spec referencia a nota em vez de recopiar os argumentos; quando a nota é
revalidada, todas as specs que dependem dela sabem disso. Quem escreve as notas é a skill
[`/market-research`](../.claude/skills/market-research/SKILL.md).

## Comandos

```bash
/spec                 # descoberta: varre o repo + mercado e propõe specs novas
/write <ideia>        # transforma uma ideia sua numa spec, entrevistando você
/spec --next          # recomenda a próxima spec a atacar, com justificativa
/analyze <id>         # transforma a spec em plano técnico (o nome da spec é o argumento padrão)
/develop → /review → /test
/spec --sync          # confirma a entrega no código, fecha a spec e a move para a feature
/cycle <id>           # a linha inteira, sem parar para perguntar (não commita)
```

`/spec <texto livre>` redireciona para o `/write`. Detalhes do pipeline:
[`docs/TASK-PIPELINE.md`](../docs/TASK-PIPELINE.md). Ferramental:
[`docs/AI-WORKFLOW.md`](../docs/AI-WORKFLOW.md).
