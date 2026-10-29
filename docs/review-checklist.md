# Checklist de revisão

**Fonte única** das invariantes que uma revisão de código verifica neste repositório. Lida pelo agent
`code-reviewer` (read-only) e pelo `revisor-codigo` (pipeline `/review`). Não duplique este conteúdo em
outro lugar; corrija aqui.

A fonte de verdade das convenções é o [`CLAUDE.md`](../CLAUDE.md) raiz + os `CLAUDE.md` aninhados
([`apps/api`](../apps/api/CLAUDE.md), [`apps/web`](../apps/web/CLAUDE.md)) + [`AGENTS.md`](../AGENTS.md).
Este arquivo é o destilado **acionável sobre um diff**.

Verifique **apenas o que o diff toca**. Cite sempre `arquivo:linha` e a regra violada.

## O que a máquina já cobre

Toda PR roda o [`ci.yml`](../.github/workflows/ci.yml), que detecta o que mudou (`dorny/paths-filter`) e
roda só os jobs necessários. O check agregador **`CI ok`** é o que a PR precisa ter verde. Localmente, o
equivalente é `pnpm check` (`turbo run lint typecheck test && turbo run build`). Estes itens **não precisam
ser reexecutados à mão numa revisão**, e um "está verde" só vale como resposta a eles:

| Coberto pelo CI | O que isso garante |
|---|---|
| `lint` (ESLint 8 + Prettier na API, ESLint 9 + Prettier na Web) | formatação, `import/order` da API, `no-console`, regras de lint |
| `typecheck` nas duas apps | erro de tipo — mas a API roda com `strict: false`, então `null`/`undefined` **não** é pego |
| `test` (Jest unit da API) | as suítes `*.spec.ts` com fakes |
| `test:e2e` da API (job com Postgres) | `*.e2e-spec.ts` contra o app montado e as migrations aplicando do zero (`migration:deploy`) |
| `build` das duas apps | `nest build` e `next build` |

A Web **não tem testes automatizados**. Tudo que é comportamento de tela só é provado pela passada do
`/test` (§7) e pelos critérios de aceite.

A revisão humana se concentra no resto deste arquivo: camada certa, guard certo para o público certo,
dono do recurso, contrato API ↔ Web sincronizado, migration segura, dark mode, mobile e afirmação de
comportamento que ninguém mediu. Nada disso um linter enxerga.

⚠️ **Deploy da API é automático.** Push na `main` com mudança de runtime em `apps/api` dispara o
`deploy-api.yml`, e o container roda `prisma migrate deploy` no start. Migration ruim que passar na
revisão vai para produção (banco Supabase) no merge, sem etapa manual no meio.

---

## 0. Transversal

- [ ] **Mudança mínima**: nada refatorado fora do escopo da tarefa.
- [ ] Identificadores em inglês; mensagens ao usuário em **pt-BR**. Componente React em PascalCase,
      hook em camelCase com prefixo `use`.
- [ ] `console.log` não entra (`no-console` é erro nas duas apps; `warn`/`error`/`info` são permitidos).
- [ ] Indentação de cada app respeitada: **2 espaços na API, 4 na Web**. Não copie convenção de uma app
      para a outra (class-validator ≠ Yup, ESLint 8 ≠ 9).
- [ ] Comentários conforme [`.claude/rules/code-comments.md`](../.claude/rules/code-comments.md): sem
      comentário óbvio/decorativo, sem código morto comentado, e **nenhuma referência ao fluxo de agents**
      (`docs/features/**`, `plan.md`, `handoff.md`, `review.md`, ID de card do ClickUp, "pedido no
      review"). Achou? Remova ou reescreva com a regra autocontida.
- [ ] Dependência nova com `postinstall` foi liberada em `onlyBuiltDependencies` do
      [`pnpm-workspace.yaml`](../pnpm-workspace.yaml). Só o `pnpm-lock.yaml` da raiz mudou (nenhum lockfile
      por app).
- [ ] Se a tarefa nasceu de uma spec (`spec: <id>` no `STATE.md`): o que foi implementado **corresponde ao
      corte de MVP** de `specs/<id>.md`. Divergência não é erro, mas tem de ser **registrada** no
      `review.md`: ou a spec estava errada, ou a implementação desviou. Fechar a spec é do `/spec --sync`.

## 1. `apps/api`

Referência: o recurso **`event`**, em `apps/api/src/module/event/useCases/event/createEvent/`.

- [ ] **Camadas DDD respeitadas**: controller → service (`execute`) → domínio + repositório → Prisma. Regra
      de negócio fica no **service**; o controller só extrai, valida e delega.
- [ ] **Serviço de domínio não acessa infra.** Código em `domain/**/services/**` não injeta repositório,
      `IFileStoreService`, `IMailService`, `ConfigService` nem SDK externo. Orquestração de infra é use
      case. Os serviços legados que violam isso (`validateEventAccess`, `addFile`, `replaceFile`,
      `validateUserAccess`) não servem de modelo.
- [ ] Entidade/VO nova com construtor privado + `static create()` validando com `Guard` e lançando
      `GenericErrors.InvalidParam`.
- [ ] **Erro por `throw`**, nunca `Either`/`Result`. Erro específico da ação vive em `<ação>.error.ts`, num
      `namespace XErrors` com classes que estendem `GenericErrors.*`, mensagem em pt-BR. O controller
      **não** monta resposta de erro à mão: o `HttpExceptionFilter` traduz.
- [ ] Status certo pela classe lançada: `NotFound` 404 · `InvalidParam` 400 · `NotAuthorized` 401 ·
      `Conflict` 409 · `NotCreated` 403 · `BadGateway` 502.
- [ ] Erro sai do filtro como `{ message, statusCode, code? }`. Quando a Web precisa **reagir** a um erro
      específico (redirecionar, trocar de tela, mostrar CTA), ela não pode depender do texto da
      `message`: o erro leva um `code` estável (segundo argumento da classe de `GenericErrors`) e a Web
      compara `FormattedError.code` com `API_ERROR_CODES`, ou o diff registra por que o status basta.
      Mudança de status ou de `code` tem o consumidor na Web atualizado no mesmo PR (§3).
- [ ] **Injeção por interface + `Symbol`**: `@Inject(IXRepositorySymbol) private readonly xRepo:
      IXRepository`; módulo provê `{ provide: IXRepositorySymbol, useClass: XRepository }`. Nada de
      injetar a classe concreta.
- [ ] Repositório novo: interface `extends IBaseRepository<Domain>` + `Symbol` exportado + implementação
      `extends BaseRepository` com `mapper` e `usesSoftDelete` + **fake** em `repositories/tests/`.
- [ ] Prisma acessado **sempre via `this.manager()`** (transação ativa pelo ALS e filtro de soft delete).
      Ninguém filtra `deletedAt` à mão.
- [ ] **Soft delete** é o padrão para entidade de domínio; `delete()` físico precisa de justificativa.
- [ ] Mapper cobre os campos novos em `toDomain`, `toPersistence` **e** `toDTO`; exportado como instância
      singleton. `toDTO` não vaza campo sensível (hash de senha, token, segredo).
- [ ] **Escrita em mais de um repositório** está dentro de `transactionManager.run(...)` (normalmente no
      controller).
- [ ] DTO de entrada com os wrappers `@Validated*` de `src/shared/decorators` (mensagem pt-BR + trim);
      controller usa `@ValidatedBody()` / `@ValidatedQuery()` / `@ValidatedParams()`. Campo preenchido pelo
      servidor leva `@ApiHideProperty()`.
- [ ] Resposta: o controller devolve o **DTO cru** (`Mapper.toDTO`). Ninguém monta `{ data }` à mão; o
      `TransformResponseInterceptor` embrulha em `{ data, meta }`. Listagem devolve `PaginatedResult<T>`
      com `buildPaginationMeta()`.
- [ ] `strict: false`: ausência tratada explicitamente (`isEmpty`, `filledArray`), sem assumir que o valor
      existe porque o tipo não diz `| undefined`.
- [ ] Use case novo tem `<ação>.service.spec.ts` (§6) e foi registrado no `<recurso>.module.ts`.

### 1.1 Prisma e migrations

- [ ] Model novo em `prisma/schema/*.prisma`, **nunca** em `prisma/schema.prisma`. Nome termina em `Model`,
      id UUID.
- [ ] Migration gerada com `migration:create` e **revisada**: o SQL faz o que o diff do schema diz, e nada
      além disso.
- [ ] ⛔ **Nenhuma migration já aplicada foi editada.** Diff que altera arquivo existente em
      `prisma/migrations/` é bloqueante. Corrige-se com migration nova.
- [ ] **Migration segura para o deploy automático**: coluna `NOT NULL` nova em tabela com dados tem
      `DEFAULT` ou backfill na própria migration; rename e drop de coluna ainda lida pelo código em
      produção não acontecem no mesmo deploy (expanda primeiro, contraia depois); índice em tabela grande
      foi considerado. Lembre que a API nova sobe com a migration já aplicada e a Web (Vercel) pode publicar
      em outro momento.
- [ ] Mapper e DTO atualizados junto com o schema.

## 2. `apps/web`

Referência: `event` e `plan` (`src/lib/services/event/`, `src/shared/hooks/useEventCrud.ts`,
`src/app/(painel)/(private)/painel/(pages)/eventos/`).

- [ ] **Chamada à API só via service + `useApi()`.** Componente não importa `client`/`eventClient` direto,
      não usa `fetch`/axios cru e não tem URL de API hardcoded. No browser as chamadas passam pelo proxy
      `src/app/api/v1/[...path]/route.ts`.
- [ ] Service é classe em `src/lib/services/<dominio>/` estendendo `BaseService`, tipada com os tipos de
      `types.ts`, registrada no construtor do client certo (`client.ts` para organizador, `event.ts` para
      convidado).
- [ ] Hook de dados em `src/shared/hooks/` (ou `(hooks)` local) com `useQuery`/`useMutation`, query key
      constante (`[FIND_EVENT_BY_ID, id]`), `enabled` coerente quando depende de parâmetro. Mutation
      invalida as queries afetadas no `onSuccess` e trata erro com `useAlert()` + `handleClientError`.
- [ ] **Formulário**: React Hook Form + **Yup** (`yupResolver`), nunca Zod. Campos via `HookForm*` de
      `src/shared/components/hookForm/`, dentro de `FormContainer` (`src/shared/components/form/container`).
      Mensagens de validação em pt-BR.
- [ ] Primitivos de `src/shared/components/ui/` preferidos a antd cru; classes compostas com `cn()`.
- [ ] **Dark mode obrigatório**: todo componente novo ou alterado declara as variantes `dark:` com os
      tokens do tema (`soft-gold`, `matte-black`, `snow-white`, escalas `gray`/`brand`), sem cor crua.
      Componente antd novo respeita o `ConfigProvider` de `clientLayout.tsx`.
- [ ] **Mobile-first**: layout pensado para 375 px primeiro (breakpoints `2xsm`/`xsm`); nada de largura fixa
      que estoura em celular.
- [ ] Texto de UI em **pt-BR direto no JSX**. Não há i18n; não crie arquivo de tradução.
- [ ] **Server Component quando couber**: `"use client"` só com estado, evento ou API do browser. Página
      pública (`(home)`, metadata de `/evento/[slug]`) não vira client sem motivo.
- [ ] Proteção de rota: rota privada nova está coberta pelo `config.matcher` de `src/proxy.ts` (o
      middleware do Next 16). `src/middleware.ts` não existe e `src/app/(event)/middleware.ts` não roda.
- [ ] **Frente do convidado (`(event)`)**: nenhum JS pesado novo no bundle de `/evento/[slug]` (lib grande
      importada estaticamente, re-render em lista de memórias, imagem sem `next/image` ou sem tamanho).
      É a frente usada no celular, em rede ruim, durante a festa.
- [ ] SEO: página pública nova usa `createMetadata()` com `path` (vira `og:url` e canonical); página
      privada ou com token sai com `noindex`; `sitemap.ts` e `robots.ts` coerentes; JSON-LD só com o que está
      no HTML (o FAQ da home tem fonte única).
- [ ] Estados cobertos: loading, submit com `isPending` (bloqueia duplo clique), vazio, erro.
- [ ] Organização por pastas entre parênteses (`(pages)`, `(components)`, `(hooks)`, `(store)`); o que é
      usado em mais de uma frente vai para `src/shared/`.

## 3. Contrato API ↔ Web

O monorepo existe por causa disto. Não há pacote de contrato compartilhado: os tipos da Web são cópia
manual dos DTOs da API.

- [ ] Mudou rota, método, payload, resposta, status de erro ou mensagem de que a Web depende na API → `apps/web/src/lib/services/<dominio>/`
      (`service.ts`, `types.ts`) e `apps/web/src/shared/types/dtos/<dominio>/` **atualizados no mesmo
      PR**. Liste os consumidores (`rg` pelo path da rota e pelo nome do DTO) e confira cada um.
- [ ] Os tipos da Web batem campo a campo com o `toDTO` do mapper (nome, opcionalidade, tipo de data como
      string ISO) e com o envelope `{ data, meta }`.
- [ ] Mudança de contrato que quebra a Web publicada: a API sobe primeiro (deploy automático) e a Vercel
      publica depois. Campo removido ou renomeado precisa de período de convivência, ou o diff explica por
      que não precisa.
- [ ] Ordem dos commits segue o slice: `apps/api` → `apps/web` (ver
      [`git-commits.md`](../.claude/rules/git-commits.md)).

## 4. Segurança e autorização

- [ ] **Guard certo para o público**: organizador → `JwtAuthGuard` (renovação: `JwtRefreshGuard`); admin →
      `JwtAuthGuard` + `UserRoleGuard`, nessa ordem; convidado → `JwtEventAuthGuard` (+ `EventEndAtGuard`
      quando a ação não pode acontecer depois do fim do evento); webhook da Stripe → `StripeWebhookGuard`.
      Endpoint sem guard precisa de justificativa explícita (ex.: login).
- [ ] **Dono do recurso**: o service confere que o recurso pertence ao usuário de `@GetUser()` (ou ao
      evento de `@GetEvent()`) em **todo** handler que recebe id. Recurso alheio responde 404, não 403,
      para não vazar existência. Nenhum id do body é confiado sem checar o vínculo.
- [ ] Convidado só alcança o evento do próprio `event-token`: id de evento vindo de URL ou body não
      substitui o do token.
- [ ] Autorização espelhada no servidor. Botão escondido na Web nunca é a única proteção.
- [ ] Nada de segredo, token, hash ou PII em log (`Pino`, `RegisterLogService`, alerta do Discord), em
      mensagem de erro, em DTO de saída ou em artefato de `docs/features/`.
- [ ] Endpoint público que dispara custo (e-mail, upload, chamada à Stripe) tem limite ou o risco está
      registrado.
- [ ] Header customizado novo é repassado pelo proxy da Web (`[...path]/route.ts`).

## 5. Pagamentos (Stripe)

- [ ] Lógica de cobrança vive na API (`shared/infra/paymentGateway` + `module/webhook/.../processPayment`).
      A Web só redireciona para o checkout e repassa o webhook com `x-api-secret`.
- [ ] Handler de webhook idempotente: o mesmo evento entregue duas vezes não cria dois pagamentos nem
      libera duas vezes.
- [ ] Valor e plano vêm do servidor, nunca do body enviado pelo cliente.

## 6. Testes

- [ ] Use case novo ou com regra alterada tem `<ação>.service.spec.ts`: `Test.createTestingModule` com
      **fakes** dos repositórios (`FakeXRepository`) e entidades fake, caminho feliz **e** um cenário por
      `throw` (`rejects.toThrow(XErrors.Foo)`). Modelo: `createEvent.service.spec.ts`.
- [ ] Fake atualizado quando a interface do repositório ganhou método.
- [ ] **Nível certo, custo mínimo**: o unitário com fakes prova quase tudo (regra, erro, dono do recurso).
      `*.e2e-spec.ts` (Postgres de pé) só quando o objeto do teste é HTTP ou banco: guard, validação do
      DTO pelo pipe, envelope de resposta, constraint ou consulta Prisma real, transação. Se existe um, o
      motivo está escrito.
- [ ] Sem teste redundante: módulo cujo contrato de infra não mudou não ganha e2e só por precaução.
- [ ] Teste não foi desativado nem afrouxado para a suíte passar.
- [ ] Web: sem teste automatizado. O comportamento entra nos critérios de aceite e na passada do `/test`.

## 7. Execução — quem roda o quê

**A revisão não executa o produto.** Ela lê código, confere invariantes e roda os gates estáticos. Subir
app, dirigir browser, tirar screenshot e rodar `test:e2e` é do `analista-qa` (`/test`), único dono do
`agent-browser`.

| etapa | executa | evidência que persiste |
|-------|---------|------------------------|
| `/develop` | smoke local, só para se desbloquear | nenhuma |
| `/review` | `pnpm lint` · `pnpm typecheck` · `pnpm test` (unit da API) | nenhuma |
| `/test` | `pnpm test` e `pnpm test:e2e` da API **e** fluxo ponta a ponta com `agent-browser` | o **texto** do `test/report.md` |
| CI | lint · typecheck · unit · e2e da API · build | log do job |

Diff que toca `apps/web` exige a passada com `agent-browser` em **light, dark e mobile**, com prioridade
para mobile: a frente `(event)` é usada no celular durante a festa. Diff só de API, config ou teste não
sobe browser; o `/test` cobre com a suíte e, quando faz sentido, com requisição contra a API local.

O screenshot não é evidência que sobrevive: o `.gitignore` deve descartar `docs/features/**/screenshots/` e
`docs/features/**/test/e2e/`. Ele serve para o agent olhar durante a execução. O que prova comportamento
depois é a descrição escrita: o valor medido, o rótulo exato, o status HTTP, o contraste.

Na experiência do projeto de origem deste fluxo, a validação visual feita no `/review` quase nunca achou
nada que o `/test` não achasse, e custava uma passada a mais pelo mesmo fluxo. Os achados graves da revisão
vieram de **remedir afirmação do handoff** com `curl`, cronômetro ou leitura do código. Essa desconfiança
continua obrigatória; só mudou de dono. Ver §7.1.

### 7.1 Afirmação da etapa anterior não se verifica sozinha

No projeto de origem, a maioria dos `develop/handoff.md` afirmou algo que a etapa seguinte derrubou, e
boa parte eram afirmações de validação visual: o `/develop` tirou print, olhou e concluiu errado.

- [ ] **`/develop`**: não declare "validado" o que você não mediu. Afirmação de comportamento vai ao
      handoff com **o instrumento que a produziu** (comando, consulta, contagem). Sem instrumento, escreva
      "a verificar no `/test`".
- [ ] **`/review`**: toda afirmação de comportamento do handoff que você **não consegue confirmar lendo o
      código** vira item da lista **"Verificar no `/test`"**, com o repro sugerido. Você não executa:
      nomeia o que precisa ser executado.
- [ ] **`/test`**: começa por essa lista. Afirmação herdada é **hipótese**, não critério aprovado: ou o QA
      mede, ou o critério fica 🔒 não verificado.

### Portas: derrube só o que você subiu

Vale para quem sobe processo, na prática o `analista-qa`. Agents e usuário disputam as mesmas portas:
**3000** `web` · **4000** `api` · **5438** Postgres · **5555** Prisma Studio (`pnpm db:studio`) · **8025**
UI do Mailpit (SMTP em 1025, sobe com `pnpm db:up`). Processo pendurado no fim da validação quebra o próximo
`pnpm dev` do usuário, e o processo é do agent.

- [ ] **Checou a porta antes de subir**: `lsof -ti tcp:3000` e `lsof -ti tcp:4000` (vazio = livre).
- [ ] **Porta ocupada → reutilizou e não derrubou.** O ambiente é do usuário; derrubá-lo no meio do
      trabalho dele é pior do que não rodar a validação. Registre o que foi reutilizado.
- [ ] **Porta livre → subiu em background guardando o PID** (`pnpm dev:api &` → `$!`) e **matou esses
      PIDs no final** (`kill <pid>`), confirmando com `lsof -ti tcp:<porta>` que voltou a sair vazio.
- [ ] **Banco**: se o Postgres já estava de pé, não rode `pnpm db:down`. Se foi você quem subiu com
      `pnpm db:up`, registre e derrube no fim. Nunca rode `migration:run` contra banco que não é de dev.
- [ ] **Teardown também quando dá errado**: validação que falhou ou foi abortada no meio derruba o que
      subiu do mesmo jeito, antes de escrever o relatório.
- [ ] ⛔ **Nunca `pkill -f node`, `pkill -f next` ou `killall node`.** Isso mata o editor, o dev server do
      usuário e os outros workspaces do Conductor abertos na máquina. Mate por PID;
      `lsof -ti tcp:<porta> | xargs kill` só na porta que **você** abriu.

## 8. Formato do relatório

```
## Revisão — <escopo>

### 🔴 Bloqueante
- arquivo:linha — <problema> (regra: <qual>). Sugestão: <correção>

### 🟡 Atenção
- ...

### 🟢 Sugestão / nit
- ...

### ✅ OK
- <o que está conforme as convenções>

### 👁 Verificar no `/test`
- <afirmação do handoff que não dá para confirmar lendo o código> — repro sugerido: <como medir>
```

Se nada for bloqueante, diga claramente. **Não invente problemas**: só reporte o que conseguir confirmar
lendo o código.

## 9. Quando a revisão não se aplica

- Diff só de documentação (`docs/`, `specs/`, `*.md`): §0 (comentários e segredo) e a varredura de
  segredo da [`git-commits.md`](../.claude/rules/git-commits.md). O resto é `N/A`.
- Diff só de tooling de IA (`.claude/`): confira links relativos, nomes canônicos de agents/comandos e que
  nenhuma regra de `.claude/rules/` foi afrouxada sem pedido explícito do usuário.
