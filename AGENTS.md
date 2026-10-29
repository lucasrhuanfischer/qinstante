# Orientação para agentes (IA e contribuidores)

Convenções que atravessam as duas apps do Qinstante. O mapa e as regras de ouro estão no [`CLAUDE.md`](CLAUDE.md) raiz; as regras de cada app, em [`apps/api/CLAUDE.md`](apps/api/CLAUDE.md) e [`apps/web/CLAUDE.md`](apps/web/CLAUDE.md), carregados automaticamente ao trabalhar naquela pasta.

## Onde vive cada coisa

| Área | Caminho | Papel |
|------|---------|-------|
| API NestJS | `apps/api/` | Domínio, regras de negócio, auth, persistência (Prisma), integrações (S3, Stripe). |
| Web Next.js | `apps/web/` | Landing, painel do organizador, experiência do convidado. Nenhuma regra de negócio que a API não repita. |
| Contrato no front | `apps/web/src/lib/services/<recurso>/types.ts` + `apps/web/src/shared/types/dtos/` | Espelho manual dos DTOs da API. Não existe pacote compartilhado ainda. |
| Pacotes compartilhados | `packages/` | Reservado (`packages/contracts`, no futuro). Vazio hoje. |

## Contrato API ↔ Web

- **No browser**, a Web chama `/api/v1/...`; o catch-all `apps/web/src/app/api/v1/[...path]/route.ts` repassa para a API em `:4000/v1`. **No servidor** (SSR, server actions), o cliente axios chama `NEXT_PUBLIC_API_URL/v1` direto. A escolha está em `apps/web/src/lib/clients/client.ts`.
- A API versiona por URI (`/v1`, `VersioningType.URI`). `GET /health-check` é neutro de versão.
- DTOs de saída da API: `apps/api/src/module/<dominio>/dto/`. DTOs de entrada: `.../useCases/<recurso>/<ação>/dto/`. O espelho na Web: `apps/web/src/shared/types/dtos/<dominio>/` (entidades, estendem `BaseDTO`) e `apps/web/src/lib/services/<recurso>/types.ts` (Request/Response de cada chamada).
- **Mudou rota, payload, resposta, status HTTP ou mensagem de erro de que a Web depende?** Atualize os dois lados no mesmo PR, em commits separados (`apps/api` primeiro).
- Datas trafegam como ISO string. Na API são `Date`; na Web, `string` nos DTOs.

## Envelope de resposta

O `TransformResponseInterceptor` (global, `apps/api/src/shared/interceptors/transformResponse.interceptor.ts`) embrulha tudo:

| O controller devolve | O cliente recebe |
|----------------------|------------------|
| um DTO ou array | `{ data: <valor> }` |
| `{ data, meta }` (listagem paginada, `PaginatedResult<T>`) | `{ data, meta }` |
| `null`/`undefined` | `{ data: [] }` |
| `StreamableFile`/`Buffer` (download) | o arquivo, sem envelope |

`meta` de paginação: `{ total, page, limit, pages, hasNextPage }` (`PaginationMeta` na Web). Na Web, o service devolve o corpo inteiro e o hook desembrulha `data`.

## Erros

- A API sinaliza falha com `throw` de uma subclasse de `GenericErrors` (`NotFound` 404, `InvalidParam` 400, `NotAuthorized` 401, `NotCreated` 403, `Conflict` 409, `BadGateway` 502, `Unexpected` 500). Erros específicos ficam no `<ação>.error.ts`, com mensagem em **pt-BR**.
- O `HttpExceptionFilter` responde **`{ message, statusCode, code? }`**. `message` pode ser string ou array (erros do `ValidationPipe`). `code` é um identificador estável e opcional, passado como segundo argumento da classe de `GenericErrors` (ex.: `super('Este e-mail já está cadastrado', 'EMAIL_ALREADY_EXISTS')`).
- A Web mostra `message` ao usuário: `handleClientError(error)` (`apps/web/src/shared/utils/helpers/handleClientError.ts`) sobre `FormattedError`, dentro de `errorAlert` do `useAlert()`. Por isso a mensagem da API é copy de produto: escreva como o organizador ou o convidado vai ler.
- Se a Web precisar **reagir** a um erro específico (redirecionar, mostrar outro estado), a API lança o erro com um `code` e a Web decide pelo `FormattedError.code` (constantes em `apps/web/src/shared/consts/apiErrorCodes.ts`). Status ou `code` novo é mudança de contrato e entra nos dois lados no mesmo PR. Comparar texto de mensagem no front é proibido.
- Nunca vaze stack trace ou mensagem interna como copy.

## Públicos e autenticação (resumo)

| Público | Token (cookie na Web) | Header | Guard na API |
|---------|----------------------|--------|--------------|
| Organizador / admin | `accessToken` + `refreshToken` | `Authorization: Bearer`, `refresh-token` | `JwtAuthGuard` / `JwtRefreshGuard` (+ `UserRoleGuard` para admin) |
| Convidado | `eventToken` | `event-token` | `JwtEventAuthGuard` (+ `EventEndAtGuard`) |
| Webhook Stripe | — | `x-api-secret` (posto pela rota da Web) | `StripeWebhookGuard` |

Detalhe do fluxo de cada um em [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#autenticação-as-três-frentes).

## Padrões da Web (camadas)

```
Componente → hook (React Query) → service (classe) → cliente axios (via useApi()) → /api/v1 → API
```

- **Service**: classe `XService extends BaseService` em `src/lib/services/<recurso>/service.ts`, com `baseUrl` e um método tipado por chamada. Registrada no construtor de `src/lib/clients/client.ts` (e em `event.ts` quando o convidado usa). `BaseService.buildQueryProperties()` monta a query string.
- **Hooks de dados** em `src/shared/hooks/`:
  - por id: `useFindXById(id)` com `queryKey: [FIND_X_BY_ID, id]` e `enabled: !!id` (modelo: `useFindEventById.ts`);
  - CRUD: `useXCrud()` expõe as mutations e o `useListPaginatedX` (modelo: `useEventCrud.ts`);
  - query key é uma constante string exportada no arquivo do hook;
  - mutation: `onSuccess` com `successAlert` + `invalidateQueries` da lista; `onError: error => errorAlert(handleClientError(error))`.
- **`useApi()`** escolhe o cliente pela rota: `/evento/*` → `eventClient` (header `event-token`); o resto → `client` (Bearer). Componente nunca importa o cliente direto.
- **Estado**: global de app em Zustand (`src/shared/store/`: `useAuth`, `useMemory`, `useTheme`); estado de uma subárvore de rotas em Context numa pasta `(store)` da rota. `EventContext` (auth do convidado) é Context, não Zustand.

## Formulários (React Hook Form + Yup)

- Schema **Yup** em `src/lib/services/<recurso>/schema.ts` (`@hookform/resolvers/yup`). Zod não é usado na Web. Na API a validação é `class-validator`; as regras precisam bater, mas cada lado tem a sua.
- Página: `useForm({ resolver: yupResolver(schema) })` → `<FormProvider>` → `<form onSubmit={handleSubmit(onSubmit)}>` → `FormContainer` (`src/shared/components/form/container`) com `HookForm*`.
- `src/shared/components/form/` tem os inputs base (envolvem antd, recebem `label` e `error`). `src/shared/components/hookForm/` tem os `HookForm*` (`HookFormInput`, `HookFormSelect`, `HookFormSwitch`, `HookFormDatePicker`, `HookFormRangePicker`, `HookFormTextArea`, `HookFormUpload`, `HookFormComboBox`, `HookFormInputDecimal`, `HookFormInputPassword`, `HookFormInputSearch`), que ligam o input base ao RHF via `Controller` e repassam `fieldState.error`.
- Prop de erro é **`error`**. Campo novo que não tem `HookForm*`: crie o input base em `form/` e o wrapper em `hookForm/`, no mesmo padrão, e exporte no `index.tsx`.
- Upload é antd `<Upload>` (`form/inputUpload`) com `customRequest` para não postar sozinho; o arquivo vai no submit.

## UI, tema e mobile

- **Dark mode obrigatório.** `darkMode: ['class']`; o `useTheme` alterna a classe `dark` no `<html>` e o `ConfigProvider` do antd (`src/app/clientLayout.tsx`) troca de algoritmo. Todo componente declara as variantes `dark:` com os tokens (`soft-gold`, `matte-black`, `snow-white`, `champagne`, escalas `gray`/`brand`), nunca cor crua.
- Componha classes com `cn()` (`src/shared/utils/helpers/cn.ts`). Prefira os primitivos de `src/shared/components/ui/` ao antd cru.
- **Mobile-first**: breakpoints `2xsm` (375px), `xsm` (425px), `3xl` (2000px) além dos padrões do Tailwind. A frente `(event)` é usada no celular, durante a festa.
- Texto em pt-BR direto no JSX. Não há i18n.

## Padrões da API (resumo)

Use case por ação, domínio com `static create` + `Guard`, repositório por interface + `Symbol`, mapper singleton, `transactionManager.run` no controller, soft delete transparente, Prisma modular. Detalhe e receita em [`apps/api/CLAUDE.md`](apps/api/CLAUDE.md).

## Estilo

| | API | Web |
|--|-----|-----|
| Lint | ESLint 8 (`.eslintrc.js`) + Prettier | ESLint 9 flat (`eslint.config.mjs`) + Prettier |
| Indentação | 2 espaços | 4 espaços |
| Aspas / `;` / `printWidth` | simples / sim / 112 | simples / sim / 112, `arrowParens: 'avoid'` |
| Validação | `class-validator` | Yup |
| Testes | Jest (unit + e2e) | nenhum |
| TS | `strict: false` | `strict: true` |

Nomes: classes e componentes em `PascalCase`; DTOs `XxxDTO`; enums `XxxEnum`; models Prisma `XxxModel`; símbolos de DI `IXRepositorySymbol`; hooks `useX`; services `XxxService`.
