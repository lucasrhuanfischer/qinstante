# Guia de análise e entrega de tarefas

Roteiro de **tech lead** para analisar, planejar e revisar uma tarefa no Qinstante. É o checklist que o
`planejador-tarefa` (`/analyze`) preenche e que o `analista-qa` (`/test`) usa para derivar critérios de
aceite.

> **Como usar**
>
> - Marque itens não aplicáveis como `N/A`. A maioria das tarefas usa uma fração do guia.
> - **Toda afirmação precisa de evidência no código** (cite `arquivo.ts:linha`). Antes de propor
>   estrutura nova, procure o helper ou padrão que já existe.
> - O recurso **`event`** é o slice de referência de ponta a ponta. Leia-o antes de desenhar qualquer
>   coisa nova (caminhos na seção 0).
> - A saída de cada etapa é **Markdown estruturado** (tabelas, listas, títulos), salvo em
>   `docs/features/<slug>/`. Ver [`TASK-PIPELINE.md`](TASK-PIPELINE.md).

---

## 0. Onde olhar primeiro (slice de referência `event`)

| Camada | Caminho |
|--------|---------|
| Schema Prisma | `apps/api/prisma/schema/event.prisma` (models modulares; `schema.prisma` só tem generator/datasource) |
| Domínio | `apps/api/src/module/event/domain/` (`Event`, `EventSlug`, `EventStatus`) |
| Repositório | `apps/api/src/module/event/repositories/` (interface + `Symbol`, `implementations/`, `tests/` com fakes) |
| Base de repositório | `apps/api/src/shared/core/infra/prisma/base.repository.ts` |
| Mapper | `apps/api/src/module/event/mappers/` |
| Use case | `apps/api/src/module/event/useCases/event/createEvent/` (`controller`, `service`, `error`, `module`, `dto/`, `service.spec`, `controller.e2e-spec`) |
| Guards | `apps/api/src/shared/guards/` |
| Erros genéricos | `apps/api/src/shared/core/logic/genericErrors.ts` |
| Tipos da Web | `apps/web/src/lib/services/event/types.ts`, `apps/web/src/shared/types/dtos/event/` |
| Service da Web | `apps/web/src/lib/services/event/` (registrado em `apps/web/src/lib/clients/client.ts`) |
| Hooks | `apps/web/src/shared/hooks/useEventCrud.ts`, `useFindEventById.ts` |
| UI do organizador | `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/` (`(components)/EventForm`) |
| UI do convidado | `apps/web/src/app/(event)/(private)/evento/[slug]/` |
| Formulários | `apps/web/src/shared/components/hookForm/`, `apps/web/src/shared/components/form/container` |

Regras por escopo (auto-carregadas): [`apps/api/CLAUDE.md`](../apps/api/CLAUDE.md),
[`apps/web/CLAUDE.md`](../apps/web/CLAUDE.md). Convenções transversais: [`AGENTS.md`](../AGENTS.md).

---

## 1. Contexto da tarefa

- [ ] Resumo objetivo da feature/tarefa em uma frase.
- [ ] Objetivos explícitos e o que **não** está no escopo.
- [ ] **Corte de MVP**: qual é a menor fatia vertical que entrega valor observável ao organizador ou ao
      convidado? O que fica para depois?
- [ ] Apps impactados: `apps/api` · `apps/web` (e qual frente: `(home)`, `(painel)`, `(event)`).
- [ ] **Público**: organizador, convidado, admin ou webhook? Muda o guard, o client da Web e a prioridade
      (convidado = performance no celular; `(home)` = SEO e conversão).
- [ ] Impacto em receita ou conversão: a tarefa toca plano, checkout, trial ou o caminho até o primeiro
      evento pago?
- [ ] Depende de plano/pagamento? Ver o fluxo Stripe da API (`shared/infra/paymentGateway`,
      `module/webhook/`).
- [ ] Dependências externas (Stripe, AWS S3, e-mail transacional, Supabase) e variáveis de ambiente
      novas. Variável nova de produção da API entra no secret `API_ENV_FILE` do environment `production`
      do GitHub; da Web, no projeto da Vercel.
- [ ] Custo de infra: a tarefa aumenta armazenamento no S3, egress, e-mail enviado ou chamadas pagas?

### 1.1 Fontes, links e anexos

- [ ] A tarefa aponta para card do ClickUp, página do Notion, Figma, print, PR ou planilha? **Siga e leia
      todo link acessível** antes de analisar. Costuma ser a fonte real de requisitos. O ClickUp é só
      leitura neste fluxo.
- [ ] Prints/Figma definem **quais informações aparecem e onde** (layout/posições), **não** o tema visual
      (o tema vem dos tokens do Tailwind e do `ConfigProvider` do antd, com dark mode).
- [ ] Links inacessíveis (Figma sem permissão, página privada) → registre como **"referência não lida"** e
      peça export/print. Nunca infira o conteúdo.
- [ ] Em épicos, leia também o material que cobre o **épico inteiro**, não só a subtarefa.

---

## 2. Dados (Prisma + PostgreSQL)

A modelagem é o schema Prisma modular em `apps/api/prisma/schema/*.prisma`. Migrations rodam
**automaticamente no deploy** da API (`prisma migrate deploy` no start do container), contra o Postgres do
Supabase. O risco está nos dados que já existem em produção.

### 2.1 Models e campos

- [ ] Model novo ou existente? Novo vai no `.prisma` do domínio certo (`event`, `billing`, `memory`,
      `shared`, `user`), nome terminando em `Model`, id UUID.
- [ ] Para cada campo novo: nome (dê **≥2 opções** quando não for óbvio), tipo, default, `null` permitido?
      e a justificativa.
- [ ] **Dono do recurso**: o registro carrega `userId`/`eventId` para a checagem de dono?
- [ ] **Soft delete** (`deletedAt`) é o padrão para entidade de domínio; o repositório declara
      `usesSoftDelete = true`.
- [ ] Relações, `onDelete`, unicidade e índices necessários.

### 2.2 Consultas

- [ ] Que consultas a feature exige (filtro, ordenação, busca, paginação)?
- [ ] O `BaseRepository` já entrega `findById/findAll/...` e paginação (`getPaginationParams`,
      `buildPaginationMeta`). Consulta nova é método na interface **e** na implementação, via
      `this.manager()`.
- [ ] Consulta nova precisa de índice? Registre qual, e se a tabela é grande em produção (`MemoryModel`
      cresce com cada foto).

### 2.3 Dados existentes e migration

- [ ] Registros já gravados ficam válidos com o campo novo? Coluna `NOT NULL` nova em tabela com dados
      precisa de `DEFAULT` ou backfill **na mesma migration**.
- [ ] Rename ou drop de coluna que o código em produção ainda lê: planeje em duas etapas (expandir,
      depois contrair) para o deploy automático não derrubar a API nem a Web publicada.
- [ ] Precisa de backfill fora da migration? Quem roda, quando, e é idempotente?
- [ ] ⛔ Nenhuma migration já aplicada é editada. Use a skill `/prisma-migration`.
- [ ] **Tarefa de "ajustar algo que já existe"**: mapeie **cada campo/elemento exigido à sua origem de
      dado real**. Já existe no DTO? Precisa de campo novo? Precisa de tela de configuração ou upload que
      ainda não existe? Nunca conclua "é só refatorar" sem checar a infraestrutura de suporte.

---

## 3. Contrato API ↔ Web

Não há pacote de contrato compartilhado: os tipos da Web (`src/lib/services/<dominio>/types.ts` e
`src/shared/types/dtos/<dominio>/`) espelham à mão o `toDTO` dos mappers da API. É aqui que mais se erra.

- [ ] Rota (método + path sob `/v1`), payload de entrada (DTO class-validator) e resposta (`toDTO`,
      embrulhada em `{ data, meta }`).
- [ ] Tipos da Web correspondentes: `Create…Request`, `…Response`, `XxxDTO` estendendo `BaseDTO`, datas
      como string ISO.
- [ ] Erros novos (status + `message` em pt-BR, no formato `{ message, statusCode, code? }` do
      `HttpExceptionFilter`) e quais a Web precisa tratar de forma específica. Se a Web vai reagir a um erro
      em particular, defina aqui o `code` estável (segundo argumento da classe de `GenericErrors`) em vez de
      comparar texto de mensagem.
- [ ] Mudança **quebra** consumidor existente na Web? Liste os usos (`rg` pelo path e pelo nome do tipo) e
      o plano de atualização no mesmo PR.
- [ ] Ordem de deploy: a API publica no merge (Docker + Hostinger) e a Web pela Vercel. Mudança
      incompatível precisa de período de convivência.

---

## 4. API (`apps/api`)

Uma ação = uma pasta `src/module/<dominio>/useCases/<recurso>/<ação>/`. Use a skill `/new-use-case`.

### 4.1 Rota e guard

- [ ] Método e path; `@ApiTags` e documentação no Swagger (`/docs`).
- [ ] **Guard por público**: organizador `JwtAuthGuard`; admin `JwtAuthGuard` + `UserRoleGuard`; convidado
      `JwtEventAuthGuard` (+ `EventEndAtGuard` se a ação não pode ocorrer após o fim do evento); webhook
      `StripeWebhookGuard`. Endpoint público precisa de justificativa e, se dispara custo, de limite.
- [ ] Usuário via `@GetUser()`, evento do convidado via `@GetEvent()`.
- [ ] **Dono do recurso**: o service confere o vínculo em todo handler que recebe id. Recurso alheio → 404.

### 4.2 Validação na borda (class-validator)

- [ ] DTO em `dto/<ação>.dto.ts` com os wrappers `@Validated*` (mensagem pt-BR, trim, coerção).
- [ ] Controller com `@ValidatedBody()` / `@ValidatedQuery()` / `@ValidatedParams()`.
- [ ] Campo preenchido pelo servidor com `@ApiHideProperty()`.
- [ ] Upload: `FileFieldsInterceptor` + `FileValidatorInterceptor`, `@ApiConsumes('multipart/form-data')`.

### 4.3 Domínio e persistência

- [ ] Entity/VO nova com `static create()` validando com `Guard`; regra pura em serviço de domínio, que
      **não** injeta infra.
- [ ] Repositório: interface + `Symbol` + implementação (`BaseRepository`, `mapper`, `usesSoftDelete`) +
      fake de teste. Injeção por `@Inject(IXRepositorySymbol)`.
- [ ] Mapper `toDomain`/`toPersistence`/`toDTO` cobrindo os campos novos, sem vazar dado sensível no
      `toDTO`.
- [ ] Escrita em mais de um repositório dentro de `transactionManager.run(...)`.
- [ ] Integração externa atrás de interface (`IFileStoreService`, gateway de pagamento, serviço de e-mail),
      nunca o SDK direto no use case.

### 4.4 Erros

- [ ] Falha por `throw` de subclasse de `GenericErrors.*` em `<ação>.error.ts`, mensagem pt-BR.
- [ ] Liste os **erros novos**, a classe base e o status de cada um (`NotFound` 404, `InvalidParam` 400,
      `NotAuthorized` 401, `Conflict` 409, `NotCreated` 403, `BadGateway` 502).
- [ ] `code` estável para os erros a que a Web reage (o filtro devolve `{ message, statusCode, code? }`;
      a Web lê `FormattedError.code` e as constantes de `apps/web/src/shared/consts/apiErrorCodes.ts`).
- [ ] Resposta: DTO cru no controller; o interceptor embrulha. Listagem com `PaginatedResult<T>`.

---

## 5. Front-end (`apps/web`)

### 5.1 Rotas e renderização

- [ ] Em qual frente e grupo a rota entra: `(home)`, `(painel)/(private)/painel/(pages)/…`,
      `(painel)/(public)/…` ou `(event)/(private)/evento/[slug]/…`.
- [ ] **Server Component quando couber**; `"use client"` só com estado, evento ou API do browser.
- [ ] Rota privada nova coberta pelo `config.matcher` de `src/proxy.ts`.
- [ ] SEO: `createMetadata()` com `path` em toda página pública e `generateMetadata` em `/evento/[slug]`
      (`noindex`). `/painel` fica fora do rastreamento; `/entrar` e `/cadastro` são indexáveis, com
      canonical; `/entrar/magic` tem `noindex`. Dado estruturado só descreve o que está no HTML.
- [ ] **Frente do convidado**: orçamento de JS e imagem. Nada de lib pesada importada estaticamente,
      imagens via `next/image` com tamanho, compressão antes do upload (`useMemory.compressImage`).

### 5.2 Dados

- [ ] Service em `src/lib/services/<dominio>/` (`extends BaseService`), registrado no client certo
      (`client.ts` organizador, `event.ts` convidado).
- [ ] Hook em `src/shared/hooks/` via `useApi()`; query key constante + args; `enabled` coerente.
- [ ] Mutations com `invalidateQueries` no `onSuccess` e `useAlert()` + `handleClientError` no erro.
- [ ] Zero `fetch`/axios cru e zero URL de API hardcoded. Use a skill `/new-crud`.

### 5.3 Formulários e listas

- [ ] Schema **Yup** (em `services/<dominio>/schema.ts` ou junto do form) com mensagens pt-BR;
      `useForm({ resolver: yupResolver(schema) })`, `defaultValues` completo; edição faz `reset` quando o
      dado chega.
- [ ] Campos via `HookForm*` dentro de `FormContainer`, com `FormProvider`.
- [ ] Lista via `table` de `src/shared/components/ui/` (`createColumn<T>()`), com paginação e filtros no
      padrão de `/painel/eventos`.
- [ ] Estados: loading inicial, submit com `isPending` (bloqueia duplo clique), vazio, erro.

### 5.4 Idioma, tema e a11y

- [ ] Texto em **pt-BR direto no JSX**. Não há i18n.
- [ ] **Dark mode**: variantes `dark:` com os tokens do tema em todo componente novo; antd respeitando o
      `ConfigProvider`.
- [ ] **Mobile-first**: 375 px primeiro; toque, teclado virtual e câmera no celular quando for o fluxo do
      convidado.
- [ ] Rótulos acessíveis em botão de ícone, contraste nos dois temas, foco visível.

---

## 6. Autorização e segurança

- [ ] **Autorização espelhada no servidor.** UI oculta nunca é a única proteção: todo endpoint tem guard e
      checagem de dono.
- [ ] Camadas envolvidas: `src/proxy.ts` (redirect de sessão na borda) → `AuthInitializer`/`EventContext`
      no client → guard da API. Diga em qual(is) a regra entra.
- [ ] Convidado restrito ao evento do próprio `event-token`; ações após o fim do evento barradas por
      `EventEndAtGuard` quando for o caso.
- [ ] Nenhum id vindo do body é confiado sem checar vínculo com o usuário ou evento autenticado.
- [ ] Dado sensível (token, segredo, hash, PII) não vaza em DTO, log, alerta do Discord nem mensagem de
      erro.
- [ ] **Fotos de convidados são dado pessoal** (LGPD): quem vê, quem baixa, por quanto tempo ficam no S3, e
      o que acontece quando o organizador ou o convidado pede remoção.
- [ ] Endpoint público que dispara custo (e-mail, upload) tem limite por IP/e-mail ou o risco está
      registrado.

---

## 7. Testes (Jest, só na API)

- [ ] **Unit** do service em `<ação>.service.spec.ts`: `Test.createTestingModule` com fakes dos
      repositórios e entidades fake (`@faker-js/faker`); caminho feliz + **cada** `throw`
      (`rejects.toThrow(XErrors.Foo)`).
- [ ] Unit de VO/entidade quando a validação do `create()` tem regra não trivial.
- [ ] **E2E** (`*.e2e-spec.ts`, supertest, Postgres de pé com `pnpm db:up`) só quando o objeto do teste é
      HTTP ou banco: guard, pipe de validação, envelope, constraint, consulta Prisma real, transação. Se
      planejar um, escreva o que ele prova que o unitário não provaria.
- [ ] Cenários: caminho feliz, validação, não encontrado, sem permissão, recurso de outro usuário/evento.
- [ ] Web: sem testes automatizados. O que importa vira critério de aceite e entra na passada do `/test`.
- [ ] Comandos: `pnpm test` (unit), `pnpm test:e2e` (e2e da API), `pnpm --filter @qinstante/api test:cov`.

---

## 8. O que o `/test` vai ter de percorrer

Front-end não está pronto sem ser percorrido com `agent-browser`, **uma vez**, no `/test`. Aqui o plano
**encomenda** essa passada; quem executa é o `analista-qa`.

- [ ] Fluxos a percorrer, nomeados (qual tela, qual ação, qual resultado esperado).
- [ ] Estados que precisam existir para o fluxo ser observável: normal, vazio, erro, formulário inválido,
      submit em andamento, evento encerrado, plano sem pagamento. E **como produzir cada um** (seed,
      requisição direta à API, dado de QA).
- [ ] Combinações que o diff torna arriscadas: **light + dark + mobile** (mobile primeiro na frente
      `(event)`); organizador × convidado × admin × não autenticado.
- [ ] O que **não** dá para observar sem infra externa (checkout real da Stripe, entrega real de e-mail,
      bucket S3 de produção), já marcado para virar 🔒 em vez de reprovar.

---

## 9. Critérios de aceite

Monte um quadro com casos explícitos, cobrindo:

- [ ] Autorização: organizador dono × outro organizador × admin × convidado × não autenticado.
- [ ] Dono do recurso: tentar acessar, editar ou excluir recurso de **outro** usuário ou evento (esperado:
      404).
- [ ] Convidado: token de outro evento, evento encerrado, link sem `?t=`.
- [ ] Valores-limite: mínimo/máximo de tamanho, `0`, negativo, string vazia, campo só com espaços, data
      inválida, campo opcional ausente × `null` × preenchido, arquivo grande ou de tipo errado.
- [ ] Filtros/busca combinados e resultado vazio; manipulação de URL/query param para acessar dado alheio.
- [ ] Duplo clique / submit repetido / cancelar durante requisição.
- [ ] Comportamento **anterior × posterior** à mudança.
- [ ] Erros esperados com o status HTTP, o identificador de erro (quando houver) e a `message` exata em pt-BR.
- [ ] Tema (light/dark) e responsivo (mobile/desktop).

### 9.1 Formato obrigatório de entrega

Sempre que a IA gerar os critérios de aceite, o output **deve** estar neste formato:

```markdown
# Critérios de Aceite (Checklist)

- [ ] **Título do Critério**
  Descrição detalhada do comportamento esperado (pelo menos 2 frases). Inclua regras de negócio,
  estados especiais, status HTTP e mensagem esperados e referência a fluxos alternativos.

- [ ] **...**
```

Regras adicionais:
- A lista contém *todos* os critérios relevantes levantados na análise, sem limite máximo.
- Cada critério tem um parágrafo explicativo abaixo do título, com ênfase em cenários-limite, estados
  nulos, erros esperados, múltiplos cliques, mudança de URL e manipulação de filtro.
- Casos específicos (valor `null`, lista vazia, permissão negada, arredondamento) são detalhados
  explicitamente dentro do texto do critério.

---

## 10. Blueprint técnico (Etapa 2)

Depois da análise, produza exemplos concretos para aprovação **antes** de implementar:

- [ ] **Schema e migration**: o diff do `.prisma` e o SQL esperado, com a estratégia para dados existentes.
- [ ] **Domínio**: entidades/VOs novos e as invariantes do `create()`.
- [ ] **Use case**: pasta da ação, guard, DTO de entrada escrito, assinatura do `execute`, erros
      (`XErrors` → classe base → status), payload e resposta de exemplo (JSON com o envelope).
- [ ] **Persistência**: métodos novos na interface do repositório, no fake e o que o mapper converte.
- [ ] **Web**: tipos/DTO, métodos do service, hooks e query keys, árvore de arquivos da tela
      (`(pages)`, `(components)`, `(hooks)`) e a lista de campos do formulário com o `HookForm*` de cada um.
- [ ] **Adaptação de código existente**: arquivos afetados, pseudo-diffs, pontos de atenção.
- [ ] **Ordem de implementação/commit**: `apps/api` (schema/migration → domínio → repositório + mapper →
      use case → controller) → `apps/web` (tipos/DTO → service → hook → UI).
- [ ] **Env/config nova**: onde entra em dev (`apps/*/.env`) e em produção (`API_ENV_FILE`, Vercel).

> **Objetivo:** um mini blueprint validado antes de codar, para reduzir retrabalho e alinhar decisões.

---

## 11. Revisão pós-implementação (Etapa 3)

Compare o entregue com a análise e o blueprint. O checklist operacional de revisão (o que o
`revisor-codigo` e o `code-reviewer` aplicam) é [`review-checklist.md`](review-checklist.md).

- [ ] Cada item do blueprint foi entregue? Divergências registradas e justificadas?
- [ ] Cada critério de aceite foi verificado: por unit, e2e da API ou passada no browser? Anexe evidência
      em texto.
- [ ] `pnpm lint`, `pnpm typecheck` e `pnpm test` limpos; `pnpm test:e2e` quando o diff tocou HTTP ou banco.
- [ ] Contrato API ↔ Web conferido campo a campo.
- [ ] Fluxo percorrido pelo `/test` (light/dark/mobile), com o observado descrito **em texto** no
      `report.md`. O screenshot é gitignored e não sobrevive.
- [ ] Melhorias detectadas durante a revisão documentadas, mesmo que fiquem fora de escopo.

---

## 12. Pós-entrega

- [ ] Variáveis de ambiente de produção: API no secret `API_ENV_FILE` (environment `production` do GitHub),
      Web no projeto da Vercel. Segredos da Stripe, AWS e e-mail.
- [ ] Migration: o que ela faz no banco de produção ao subir o container, e quanto tempo pode travar a
      tabela.
- [ ] Webhook a cadastrar no provedor (Stripe) e o que valida que ele chegou.
- [ ] Smoke depois do deploy: `/health-check` da API e o fluxo principal na Web publicada.
- [ ] Plano de rollback: é só reverter o commit? A migration é reversível? Há dado gravado que fica órfão?
- [ ] Pendências que exigem ação manual em provedor vão para [`PRE-PRODUCTION.md`](PRE-PRODUCTION.md).
