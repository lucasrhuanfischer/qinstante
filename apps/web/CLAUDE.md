# Web (`apps/web`)

Regras de escopo da Web Next.js do Qinstante (`@qinstante/web`). O Claude carrega este arquivo sozinho ao trabalhar em `apps/web`. Veja também o [`CLAUDE.md`](../../CLAUDE.md) raiz (regras de ouro), o [`AGENTS.md`](../../AGENTS.md) (contrato com a API, hooks, formulários, tema) e o [`docs/ARCHITECTURE.md`](../../docs/ARCHITECTURE.md). Recursos de referência: **`event`** e **`plan`**.

## Stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript `strict` · Tailwind 4 + antd 5 · React Query 5 · Zustand · React Hook Form + **Yup** · axios. Porta 3000. A API (`apps/api`) roda em `:4000`.

**Não existe** nesta app: testes (Jest/Vitest), i18n, Zod, Biome, `@repo/*`/SDK. Não invente comando nem pacote.

## As três frentes

| Frente | Rota | Público | Prioridade |
|--------|------|---------|------------|
| `(home)` | `/` | visitante | **SEO** e conversão (casamento). `components/Home.tsx`, `createMetadata()`, `sitemap.ts`, `robots.ts`, `manifest.ts`, JSON-LD em `src/shared/seo/`. |
| `(painel)` | `/painel/*`, `/entrar`, `/cadastro` | organizador e admin | UX de formulário e listagem. `/painel/*` fica fora do rastreamento; `/entrar` e `/cadastro` são indexáveis, com canonical. |
| `(event)` | `/evento/[slug]`, `/evento/[slug]/fotos` | convidado, via link/QR, sem cadastro | **Performance acima de tudo**: celular modesto, rede ruim, muita gente ao mesmo tempo. |

Rotas do painel (`src/app/(painel)/(private)/painel/(pages)/`): dashboard, `eventos` (lista), `eventos/cadastrar`, `eventos/[id]/editar`, `.../detalhes` (galeria com seleção, download, ocultar), `.../acessos` (QR/link), `.../apresentar` (slideshow em tela cheia), `.../confirmar-pagamento` (checkout Stripe), `planos` e `planos/[id]/editar`. Públicas: `(painel)/(public)/entrar` e `cadastro`.

Convidado (`src/app/(event)/(private)/evento/[slug]/`): início com `GuestCover`, `RankingCard`, `ChallengeCard` e `GuestIdentity`; galeria em `(pages)/fotos` com `GalleryHeader`, `GalleryFilters` e `GuestPhotoGrid`. A barra inferior `GuestDock` (com `CameraButton`, `GalleryButton` e a prévia de envio `GuestUpload`) é renderizada pelo layout nas duas telas; o ranking abre na `RankingSheet`.

## Estrutura

```
src/
├── app/
│   ├── (home)/ (painel)/ (event)/        # route groups
│   ├── api/v1/[...path]/route.ts         # proxy catch-all → API :4000/v1
│   ├── api/v1/webhook/process-payment/   # recebe o webhook da Stripe e repassa à API
│   ├── layout.tsx · clientLayout.tsx     # providers; ConfigProvider do antd (tema)
│   └── sitemap.ts · robots.ts · manifest.ts
├── lib/
│   ├── baseService.ts
│   ├── clients/                          # client.ts (Bearer) · event.ts (event-token)
│   └── services/<recurso>/               # service.ts · types.ts · schema.ts (Yup) · index.ts
├── shared/
│   ├── components/ui/                    # primitivos (button, modal, table, card, themeToggleButton…)
│   ├── components/form/                  # inputs base sobre antd (label, error)
│   ├── components/hookForm/              # HookForm* (Controller do RHF)
│   ├── context/                          # EventContext · QueryContext · SidebarContext
│   ├── store/                            # Zustand: useAuth · useMemory · useTheme
│   ├── hooks/                            # useApi · useAlert · useXCrud · useFindXById…
│   ├── types/dtos/<dominio>/ · types/utils/
│   ├── seo/                              # createMetadata() · structuredData (JSON-LD) · JsonLd
│   └── utils/helpers/                    # cn · cookies · token · formattedError · handleClientError
└── proxy.ts                              # middleware do Next 16 (proteção de rota)
```

Pastas entre parênteses não viram segmento de URL: `(private)`/`(public)` separam proteção; `(pages)` guarda os `page.tsx`; `(components)`, `(hooks)` e `(store)` são locais da rota. Usado em mais de uma frente vai para `src/shared/`.

## Receita de ponta a ponta

Detalhada na skill **`/new-crud`**. A API vem antes (ver `apps/api/CLAUDE.md`).

1. **DTO** em `src/shared/types/dtos/<dominio>/` (estende `BaseDTO`, datas como `string`, enums `XxxEnum` iguais aos da API).
2. **Tipos** Request/Response em `src/lib/services/<recurso>/types.ts`; schema **Yup** em `schema.ts` se houver formulário.
3. **Service** `XService extends BaseService` em `service.ts`, um método por chamada (`this.client.<verbo><T>(url)`), e registro no construtor de `src/lib/clients/client.ts` (e `event.ts` se o convidado usa).
4. **Hook** em `src/shared/hooks/`: `useFindXById` (query key constante + `enabled: !!id`) e/ou `useXCrud` (mutations com `successAlert`, `invalidateQueries`, `errorAlert(handleClientError(error))`), sempre via `useApi()`.
5. **UI** na frente certa, em `(pages)`/`(components)`: `FormProvider` + `FormContainer` + `HookForm*`, primitivos de `ui/`, variantes `dark:`, layout mobile-first, texto pt-BR.

## Regras

### Dados e API

- Componente nunca importa `client`/`eventClient`: use `useApi()`, que escolhe pelo prefixo da rota (`/evento` → `eventClient`; resto → `client`).
- No browser a base é `/api/v1` (proxy, tokens fora de CORS); no servidor, `NEXT_PUBLIC_API_URL/v1`. Não escreva URL da API em lugar nenhum além de `src/lib/clients/`.
- O `client` anexa `Authorization: Bearer` e `refresh-token` a partir dos cookies; em 401 limpa a sessão e dispara o evento `auth:session-expired`.
- A resposta chega como `{ data, meta }`; erro chega como `{ message, statusCode }` e é mostrado com `handleClientError`. Não compare texto de mensagem para decidir fluxo.
- Server action (`src/shared/actions/`) é exceção (ex.: `fetchEvent.ts` com cache para metadata do evento).

### Auth e rotas

- `src/proxy.ts` é o middleware ativo: rota privada sem `accessToken` válido → `/entrar?redirect=...`; logado em `/entrar`/`/cadastro` → `/painel`; `/` e `/evento/*` passam. `src/app/(event)/middleware.ts` está desligado (só `NextResponse.next()`).
- Organizador: `useAuth` (Zustand) faz login e grava cookies; `AuthInitializer` restaura a sessão no `(painel)` e escuta `auth:logout`/`auth:session-expired`.
- Convidado: `EventContext` lê `?t=<id do acesso>`, chama `signInByToken`, grava `eventToken` em cookie e valida o evento; evento encerrado redireciona para `/evento/[slug]/fotos`.
- Esconder botão não protege nada: a API repete a checagem.

### Estado

- Global de app → Zustand em `src/shared/store/` (`useAuth`, `useMemory` com compressão de imagem a no máximo 1920px, `useTheme`).
- Subárvore de rotas → Context numa pasta `(store)` (ex.: `eventos/(store)/useEventPage.tsx`).
- React Query com `refetchOnWindowFocus: false` e `retry: false` por padrão (`QueryContext`).

### UI, dark mode e mobile

- **Dark mode obrigatório** em todo componente novo: `cn('bg-white text-matte-black dark:bg-matte-black dark:text-white/90', className)`. Tokens em `tailwind.config.js` + `src/app/globals.css` (`soft-gold` #CBA135, `matte-black`, `snow-white`, `champagne`, `gray`/`brand`). Cor crua (`#fff`, `gray-200` solto) é achado de revisão.
- O antd segue o tema pelo `ConfigProvider` de `clientLayout.tsx` (`colorPrimary: '#CBA135'`, locale `pt_BR`). Componente antd novo precisa ser conferido nos dois temas.
- **Mobile-first**: desenhe para 375px (`2xsm`) e depois amplie. Desktop funciona, não é o foco.
- Prefira os primitivos de `src/shared/components/ui/` ao antd cru; `table` expõe `createColumn<T>()`.
- Texto em pt-BR direto no JSX.

### Frente `(event)`: performance

- Mínimo de JS no cliente; nada de biblioteca pesada nova sem justificativa no plano.
- Imagem por `next/image` (hosts S3 liberados em `next.config.ts`) ou `ProgressiveImage`; compressão antes do upload (`useMemory.compressImage`).
- Listas longas paginadas/infinite scroll; evite re-render em cascata. Consulte `vercel-react-best-practices`.

### SEO

- `createMetadata()` (`src/shared/seo/metadata.ts`) em toda página pública, com `path`: o caminho vira `og:url` sempre e canonical quando a página é indexável. `noindex: true` tira a página do índice e omite o canonical.
- Indexáveis e no `sitemap.ts`: `/`, `/entrar` e `/cadastro`. O `robots.ts` bloqueia `/painel` e `/api`. `/evento/[slug]` continua rastreável para o preview do link, com `noindex` e sem `og:url`: assim o Facebook mantém como canônica a URL compartilhada, com o `?t=` que dá acesso ao convidado.
- Dados estruturados em `src/shared/seo/structuredData.ts`, renderizados por `JsonLd` num Server Component: `Organization` e `WebSite` no layout raiz; `SoftwareApplication` (sem `offers` enquanto não houver preço público) e `FAQPage` na home. JSON-LD só descreve o que está no HTML da página. O FAQ tem uma fonte única, `(home)/components/Faq/faqItems.ts`, que alimenta a tela e o `FAQPage`.
- Manifest em `src/app/manifest.ts`, com ícones de 192 e 512 px em `public/images/shared/`. O `proxy.ts` deixa `manifest.webmanifest` e `/images/` fora do matcher.
- A marca é grafada "Qinstante"; URLs, e-mails e perfis ficam em minúsculas.

### Pagamento

- `confirmar-pagamento` redireciona para o checkout hospedado da Stripe. O webhook chega em `src/app/api/v1/webhook/process-payment/route.ts`, que adiciona `x-api-secret` (`NEXT_API_SECRET`) e repassa à API. Toda regra de cobrança vive na API.

## Estilo

ESLint 9 flat (`eslint.config.mjs`) + Prettier (`prettier.config.js`): **4 espaços**, aspas simples, `;`, `trailingComma: 'all'`, `printWidth: 112`, `arrowParens: 'avoid'`. `console.log` é erro (`warn`/`error`/`info` liberados). Componente em pasta própria com `index.tsx`, `PascalCase`; hooks `useX`; query keys `CONSTANTE_STRING`.

## Definition of Done

```bash
pnpm --filter @qinstante/web lint
pnpm --filter @qinstante/web typecheck   # next typegen && tsc --noEmit
pnpm --filter @qinstante/web build       # mudou rota, config ou algo estrutural
pnpm check                               # antes de entregar (não rode typecheck e build da web em paralelo)
```

- Não há teste automatizado: quem prova o comportamento são os critérios de aceite e a passada com **`agent-browser`** no `/test` (light + dark + **mobile**, os fluxos do diff), feita pelo `analista-qa`. O `/develop` e o `/review` não sobem a app para validar tela.
- Contrato com a API conferido (DTO, service, tipos) no mesmo PR.
- Componente novo com `dark:` e layout em 375px.

## Armadilhas

- ❌ Inventar `packages/sdk`/`@repo/*`, Zod, Vitest ou arquivo de tradução.
- ❌ Importar `client`/`eventClient` num componente.
- ❌ Componente sem `dark:` ou com cor crua.
- ❌ Procurar `src/middleware.ts`: é `src/proxy.ts`.
- ❌ Pesar JS ou imagem na frente `(event)`.
- ❌ `react-dropzone` para upload: está no `package.json`, mas o padrão é antd `<Upload>`.
- ❌ Esperar que só código dispare deploy: o `vercel-ignore.sh` builda a web por qualquer mudança em `apps/web/**` (inclusive `.md`). Ver [`docs/AI-WORKFLOW.md`](../../docs/AI-WORKFLOW.md#cicd-e-deploy-o-que-dispara-o-quê).
