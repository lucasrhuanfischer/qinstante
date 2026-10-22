---
name: spec-audit
description: Reconcilia o backlog de specs (specs/) com a realidade do código do Qinstante (apps/api e apps/web) e do pipeline — confere no código se o corte de MVP de cada spec foi entregue e está na main, cruza com docs/features/*/STATE.md, corrige os status, detecta deriva, move as specs entregues para docs/features/<slug>/spec.md e regrava o BACKLOG.md. Use no /spec --sync, ao fechar um ciclo de entrega, ou quando desconfiar que o backlog está mentindo.
---

# Auditoria do backlog de specs

O `status` gravado numa spec é **uma afirmação, não um fato**. Esta skill verifica cada afirmação contra o
código e fecha o loop `/spec → /analyze → /develop → /review → /test → /spec`.

Regra que governa tudo: **o código na `main` é a verdade.** Se o frontmatter diz `proposed` e a capacidade
está implementada na `main`, o frontmatter está errado. Se a capacidade só existe numa branch, ela ainda
não foi entregue.

## 1. Levante o material

**Antes de tudo, meça o quanto o backlog está defasado.** O `BACKLOG.md` registra a data da última rodada;
compare com o que já entrou em `main`:

```bash
git fetch origin --quiet
git log origin/main --oneline -10         # o que mergeou desde a última rodada
grep -n "Última rodada" specs/BACKLOG.md
git branch -r --no-merged origin/main     # features em branch, ainda fora da main
```

Se mergeou PR depois da rodada registrada, **essas entregas ainda não foram reconciliadas**: é o trabalho
óbvio desta rodada, e começar por ele evita auditar uma fila que já mudou.

```bash
ls specs/*.md
ls docs/features/*/spec.md 2>/dev/null    # specs já entregues e arquivadas
ls docs/features/*/STATE.md 2>/dev/null
```

Para cada spec, leia o frontmatter (`id`, `status`, `feature`, `depends_on`, `contends_on`, `source`) e a
seção **"Proposta — corte de MVP"** (a lista de capacidades é o que você vai verificar).

Leia também a seção **"Em andamento fora do backlog"** do `BACKLOG.md`: features em branch que specs citam
em `depends_on`. Para cada uma, confira se a branch já entrou na `main`
(`git branch -r --merged origin/main | grep <branch>` ou `git log origin/main --oneline --grep <slug>`).

Contrato do backlog e valores válidos de `status`: [`specs/README.md`](../../../specs/README.md).

## 2. Verifique cada spec no código

Audite **tudo que ainda está em `specs/`**, exceto `rejected` (esse, só sob suspeita de regressão, §5).
Isso inclui três casos que é fácil deixar de fora:

- **`done` ainda em `specs/`**: estado inconsistente por definição, porque entregue deveria ter sido
  arquivado. Confirme no código; se bater, **arquive agora** (§4.1); se não bater, é **regressão** (§5).
  Sem esta linha o loop teria um estado absorvente.
- **`deferred`**: adiar não impede que outra tarefa entregue o escopo por tabela. Verifique.
- **`superseded`**: confirme que a spec que a absorveu existe e ainda está viva.

Para **cada item do corte de MVP**, procure a evidência de implementação **na `main`** (`git grep <termo>
origin/main -- <caminho>` ou checkout limpo) nas camadas que a spec declarou em "Impacto por camada":

| Camada | Onde procurar a evidência |
|--------|---------------------------|
| Schema/migration | `apps/api/prisma/schema/*.prisma`, `apps/api/prisma/migrations/**` |
| Domínio | `apps/api/src/module/<dominio>/domain/**` |
| Repositório e mapper | `apps/api/src/module/<dominio>/repositories/**`, `.../mappers/**` |
| Use case e rota | `apps/api/src/module/<dominio>/useCases/**` (controller com `@Controller`/`@Post`…, guard aplicado) |
| Infra da API | `apps/api/src/shared/{guards,services,infra,config,exceptions,interceptors}/**`, `apps/api/src/main.ts`, `apps/api/src/app.module.ts` |
| Contrato na Web | `apps/web/src/lib/services/**` (`service.ts`, `types.ts`, `schema.ts`), `apps/web/src/shared/types/dtos/**` |
| Hooks e clientes | `apps/web/src/shared/hooks/**`, `apps/web/src/lib/clients/**` |
| Telas | `apps/web/src/app/(home)/**`, `(painel)/**`, `(event)/**`, `apps/web/src/shared/components/**`, `apps/web/src/proxy.ts` |
| Pacotes | `packages/<nome>/**` (arquivo no disco **e** dependência declarada no `package.json` de quem consome) |
| Infra do repo | `.github/workflows/**`, `turbo.json`, `pnpm-workspace.yaml`, `apps/api/Dockerfile`, `apps/api/docker-compose*.yml`, `apps/web/vercel-ignore.sh` |

Classifique cada item em: **implementado** · **parcial** · **ausente**.

### Cuidados que evitam falso positivo

- **Branch não é entrega.** Código que só existe numa branch, mesmo com PR aberta, conta como ausente na
  `main`. A spec fica `in-progress` se houver feature ativa.
- **Arquivo existente ≠ capacidade ligada.** Use case sem módulo registrado no `*Application.module.ts`,
  service da Web sem registro no construtor do client, rota sem guard, env lida mas nunca configurada:
  não é entrega.
- **Código morto conta como ausente.** Função que ninguém chama, handler com corpo vazio ou `// TODO`.
- **Documentação não é evidência.** Um `docs/*.md` ou `README.md` descrevendo o recurso como pronto vale
  zero. Se houver divergência entre doc e código, **registre-a**: é achado de auditoria. Neste repo isso já
  aconteceu: o `README.md` da raiz e o `apps/api/README.md` afirmavam Mailpit no `db:up`, e o
  `docker-compose.db.yml` da `main` só subia o Postgres.
- **API sem Web não fecha item de tela.** Se o corte promete algo observável pelo organizador ou pelo
  convidado, a evidência tem de estar nas duas apps.
- **Teste não é entrega**, mas entrega sem `*.service.spec.ts` na API vira nota no relatório. Na Web não há
  testes; isso não é achado.

## 3. Cruze com o pipeline

Para cada `docs/features/*/STATE.md`:

- Leia o frontmatter (`slug`, `spec`, `branch`) e a tabela de etapas.
- Feature com `spec: <id>` e todas as etapas até `test` em `done` → forte indício de spec entregue. Ainda
  assim, **confirme no código da `main`** (§2) e confirme que a `branch` do `STATE.md` foi mergeada.
- Feature em andamento, ou concluída com a branch fora da `main` → a spec correspondente deve estar
  `in-progress`.
- Feature sem `spec:` cujo escopo casa com uma spec → o vínculo faltou; proponha preenchê-lo nos dois
  lados.
- Feature sem spec e concluída → registre em **Tarefas diretas entregues** do `BACKLOG.md` quando estiver
  na `main`.

## 4. Aplique as transições

| Achado | Transição | Observação |
|--------|-----------|------------|
| Todos os itens do MVP implementados **na `main`** | → `done` + **arquive** (§4.1) | preencha `feature: <slug>` e a data |
| Implementado só em branch, ou parte implementada com feature em andamento | → `in-progress` | liste os itens que faltam; **não** arquive |
| Parte implementada, **nenhuma** feature ativa | mantenha o status | **entrega parcial órfã**: sinalize alto |
| Nada implementado | mantenha | - |
| Escopo absorvido por outra spec | → `superseded` | aponte o `id` que a absorveu; **fica em `specs/`** |
| Tornou-se irrelevante | **proponha** `rejected` | ⚠️ **não aplique**: decisão do usuário |

Atualize também a seção **"Em andamento fora do backlog"**: feature que entrou na `main` sai dela (e vai
para "Tarefas diretas entregues"), e as specs que dependiam dela passam a ter a dependência satisfeita.

### 4.1 Arquivar a spec entregue (o movimento)

Uma spec `done` **sai de `specs/`** e passa a viver junto da feature que a implementou.

1. Descubra o `<slug>` da feature: pelo `feature:` do frontmatter, ou pelo `docs/features/*/STATE.md` que
   traz `spec: <id>`. **Sem slug identificado, não mova**: reporte e peça a decisão.
2. Confirme que `docs/features/<slug>/` existe. Se não existir, algo está errado (spec entregue sem
   feature registrada): reporte em vez de criar a pasta.
3. **Se `docs/features/<slug>/spec.md` já existir, PARE.** Não sobrescreva e **nunca** use `git mv -f`:
   ou a spec já foi arquivada (e a que está em `specs/` é duplicata a investigar), ou duas specs diferentes
   apontam para a mesma feature. Reporte a colisão com os dois caminhos e peça decisão.
4. Atualize o frontmatter **antes** de mover: `status: done`, `feature: <slug>`, `updated` de hoje.
5. Mova preservando o histórico do arquivo:

   ```bash
   git mv specs/<id>.md docs/features/<slug>/spec.md
   ```

   Se o arquivo ainda não estiver rastreado pelo git, use `mv` simples, mas prefira `git mv` sempre que
   possível: a rastreabilidade do arquivo é metade do valor de guardar a spec.
6. No `BACKLOG.md`, tire a spec da fila ativa e registre-a na seção **Entregues**, com link para o novo
   caminho. **O id nunca some do índice**; some da fila.
7. Se o `docs/features/<slug>/STATE.md` ainda não citar a spec, acrescente `spec: <id>` ao frontmatter.
8. **Conserte os links que o movimento quebrou.** Toda spec que citava `](<id>.md)` agora aponta para
   nada, e as specs se referenciam entre si o tempo todo (`depends_on`, riscos, comparações). Varra e
   corrija:

   ```bash
   grep -rn "](<id>.md)" specs/ docs/
   ```

   O alvo novo é `](../docs/features/<slug>/spec.md)` a partir de `specs/`.

**Nunca apague uma spec.** `done` é movida; `rejected` e `superseded` ficam em `specs/` como memória do
backlog: é o que impede o `/spec` de repropor a mesma coisa na rodada seguinte.

> **Commit:** o arquivo movido pertence ao commit `docs(features): <slug>` daquela feature, ou a um commit
> de fechamento `docs(specs): ...` quando o `--sync` roda depois do merge. Não commite por conta própria:
> [`git-commits.md`](../../rules/git-commits.md) exige aprovação explícita.

## 5. Detecte deriva

**Deriva** = o corte de MVP foi implementado, mas **diferente** do especificado (outro modelo de dados,
outra frente da Web, outro público, guard diferente, capacidade extra, capacidade cortada em silêncio).

Deriva não é erro, é informação. Para cada caso, diga qual das duas ocorreu:

- **a spec estava errada** → atualize a spec para refletir a realidade, com uma linha de nota;
- **a implementação desviou** → registre como achado para o usuário decidir.

Verifique também **regressão**: spec `done` cuja capacidade não está mais no código (removida num refactor).
Isso é achado bloqueante: reporte, não rebaixe o status em silêncio.

## 6. Compute os lotes paralelos

Depois que os status estão reconciliados, e **só depois** (o cálculo lê o `status` corrigido, não o
gravado), monte os **lotes paralelizáveis**: conjuntos de specs que podem ser executadas ao mesmo tempo, em
workspaces diferentes do Conductor, sem brigar pelo mesmo arquivo.

Isto é o que o `depends_on` **não** resolve. Ele modela ordem lógica ("A precisa de B"), não contenção de
arquivo: duas specs com `depends_on: []` podem alterar as duas o mesmo
`apps/api/src/shared/config/configuration.ts`. Quem modela isso é o `contends_on`
([contrato](../../../specs/README.md#depends_on--contends_on)).

### O algoritmo

1. **Filtre as elegíveis.** `status` em `proposed`/`approved`, **e** `depends_on` **satisfeito** (toda
   dependência entregue **na `main`**: spec arquivada ou feature fora do backlog já mergeada). Exclua
   `deferred`, `rejected`, `superseded` e `in-progress`.
   > Spec entregue mas **ainda não mergeada** conta como `in-progress`: o código dela não está em `main`, e
   > quem depender dela vai ramificar de uma base que não a contém.
2. **Ordene pela prioridade do backlog**: a ordem da seção "Ordem recomendada", não a alfabética.
3. **Monte gulosamente.** Percorra a lista em ordem; a spec entra no lote atual se seu `contends_on` for
   **disjunto** do de **todas** as specs já no lote. Senão, tenta a próxima; o que sobrar abre lote novo.
4. **Teto de 3 specs por lote.** Acima disso, o custo de token e a revisão humana no dia seguinte deixam de
   compensar. Registre isso como **decisão**, não como limite técnico.

Leia o `contends_on` do frontmatter **do disco**; não o reconstrua de memória nem o deduza do `area:`.
Confira que cada caminho declarado existe (`ls`); caminho inexistente é achado (a spec envelheceu ou errou).

### O que escrever no `BACKLOG.md`

Seção **"Lotes paralelos"**, logo depois de "Ordem recomendada", contendo:

- a **tabela dos lotes**: lote · specs · o que cada uma toca · por que não colidem;
- **por que uma spec ficou de fora do lote 1, nominalmente**: é a parte que se consulta de verdade (ex.:
  "`magic-link-rate-limit` não entra com `transactional-email-resend`: as duas alteram
  `configuration.ts`"). Diga também quando a spec ficou de fora **sem colisão**, barrada só pelo teto de 3
  ou por dependência;
- a **nota de processo**: só **um** workspace roda a auditoria (`--audit-only`); os demais usam
  `--no-audit`. Sem isso, o `BACKLOG.md` é reescrito por 3 agents ao mesmo tempo;
- a **ressalva honesta**: lote disjunto em `contends_on` **reduz** conflito, não elimina.

## 7. Regrave o `BACKLOG.md`

- Regrave **o arquivo inteiro**, preservando as specs que você não tocou.
- Mantenha a seção **Entregues** com uma linha por spec arquivada, apontando para
  `docs/features/<slug>/spec.md`. O índice é a única visão que mostra entregue e pendente lado a lado.
- Mantenha **Em andamento fora do backlog** atualizada (§4).
- Ordene por prioridade (`value` alto e `effort` baixo primeiro), respeitando `depends_on`.
- Atualize os contadores por `status`, `audience`, `effort`, `value` e `source`, e a data da rodada.
- Confira as dependências: spec `approved` cujo `depends_on` aponta para algo fora da `main` **não** pode
  ser recomendada como próxima; sinalize o bloqueio.
- Regrave a seção **Lotes paralelos** com o resultado do §6.

## 8. Relatório

```markdown
## Auditoria do backlog — <YYYY-MM-DD>

**Verificadas:** N specs · **transições aplicadas:** N · **precisam de decisão:** N
**main em:** <sha curto> · **features fora do backlog mergeadas nesta rodada:** <slugs ou nenhuma>

### Transições aplicadas
| id | de → para | evidência (arquivo:linha na main) | arquivada em |

### Precisam de decisão
| id | recomendação | por quê |

### Deriva
| id | especificado | implementado | leitura |

### Lotes paralelos
| lote | specs | fora do lote 1 e por quê |

### Achados
- Entrega parcial órfã: <id> — <itens implementados sem feature ativa>
- Divergência doc × código: <arquivo> afirma X, código mostra Y
- Regressão: <id> — capacidade ausente no código
- Contrato API ↔ Web divergente: <DTO da API> × <tipo da Web>
```

## Limites

- **Escreve em `specs/`** e, **só para arquivar a spec entregue**, cria `docs/features/<slug>/spec.md` e
  acrescenta o campo `spec:` ao `STATE.md` daquela feature. Nada além disso em `docs/features/**`.
- **Nunca toque em `apps/**` ou `packages/**`.**
- **Nunca aplique `rejected`** por conta própria: proponha.
- **Nunca apague uma spec.** Entregue é **movida**; `superseded` e `rejected` ficam em `specs/`.
- **Nunca arquive sem verificar o código na `main`.** Mover uma spec por acreditar no `status` gravado
  destrói exatamente a garantia que esta skill existe para dar.
- **Não commite, não faça checkout de outra branch no workspace.** Para ler a `main`, use
  `git show origin/main:<caminho>` ou `git grep <termo> origin/main`. Ver
  [`git-commits.md`](../../rules/git-commits.md).
- Datas absolutas via `date '+%Y-%m-%d'`.
