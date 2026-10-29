# Plano: SEO base da web (indexação, metadata e dados estruturados)

- **Spec:** [`specs/web-seo-baseline.md`](../../../../specs/web-seo-baseline.md) (approved), com a nota
  [`specs/research/seo-platform-requirements.md`](../../../../specs/research/seo-platform-requirements.md).
- **Branch de trabalho:** `guilhermebittelbrunn/ai-workflow-feature-rework`. O nome final é decisão do `/review`.
- **Apps:** só `apps/web`. Não há API, contrato nem migration.
- **Data da análise:** 2026-10-22.

## Como ler este plano

A análise é retroativa. Os commits `5ff1af7` (SEO) e `f5894aa` (marca "Qinstante") já estão na branch, fora
da `main`, misturados com a feature `trial-event-and-passwordless-auth`. O plano descreve a feature como se o
fluxo tivesse começado do zero, e cada item diz de onde parte:

- **Na branch**: construído e versionado; a evidência é `arquivo:linha` na árvore atual. O `/develop` não
  mexe nesses itens, salvo quando um delta passa pelo mesmo arquivo.
- **Delta**: falta implementar. São os sete itens `[ ]` do corte da spec, numerados aqui de D1 a D7.

Correspondência com os rótulos usados pelo `/analyze`: G1 → D1 (FAQ), G2 → D2 (`og:url`), G4 → D3
(`/entrar` e `/cadastro`), G5 → D4 (description da home), G8 → D5 (`/entrar/magic`), manifest → D6,
C4 → D7 (documentação). C3, o texto do FAQ diante do trial, virou a decisão 1 da seção "Decisões".

---

# Etapa 1: análise

## 1. Contexto

**Resumo.** A web passa a dar ao Google e às redes sociais sinais coerentes sobre o que indexar e qual URL
mostrar: páginas públicas com canonical e `og:url` próprios, páginas privadas com `noindex`, dados
estruturados que batem com o texto da tela e um manifest instalável.

**Objetivo de negócio** (da spec): a busca por "Qinstante" leva à home, a home aparece para buscas de fotos
de casamento e eventos, e o link de um evento compartilhado mostra o evento, não a home.

**Fora de escopo** (decidido na spec, `specs/web-seo-baseline.md:163-176`): imagem OG de 1200x630, origem
única para a URL base, ícone `maskable`, CTA do hero e TrialWizard, blog, landing por termo, `llms.txt`, OG
gerada por evento, eventos públicos indexáveis, `lastmod` real no sitemap e a configuração do Search Console
e do domínio (vira pendência em `docs/PRE-PRODUCTION.md`, ver §10.8).

### 1.1 Corte de MVP: o que já existe e o que falta

| # | Item do corte | Estado | Evidência |
|---|---------------|--------|-----------|
| 1 | Sitemap só com páginas públicas indexáveis, URL absoluta | Na branch | `apps/web/src/app/sitemap.ts:19-33` |
| 2 | robots.txt bloqueia `/painel` e `/api`, aponta o sitemap, deixa `/evento/*` rastreável | Na branch | `apps/web/src/app/robots.ts:8-18` |
| 3 | URL base absoluta, título sem a marca repetida, `index, follow` por padrão, canonical na home | Na branch | `apps/web/src/shared/seo/metadata.ts:49-52,74,79,83-86`; `apps/web/src/app/(home)/page.tsx:7-12` |
| 4 | Evento com `noindex, nofollow` mesmo com a API fora do ar; preview com nome e capa | Na branch | `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx:8-31` |
| 5 | Manifest e `/images/*` sem redirecionamento para o login | Na branch | `apps/web/src/proxy.ts:84-99` |
| 6 | `Organization` e `WebSite` em todas as páginas; `SoftwareApplication` (sem `offers`) e `FAQPage` na home | Na branch | `apps/web/src/shared/seo/structuredData.ts:13-85`; `apps/web/src/app/layout.tsx:63`; `apps/web/src/app/(home)/page.tsx:17` |
| 7 | Home com um só `h1`, hero `next/image` com `priority`, alt em pt-BR, marca "Qinstante", e-mail real | Na branch | `apps/web/src/app/(home)/components/Home.tsx:46-54,85-93,111-113,141-149,157-159,282,300-305` |
| 8 | Manifest com nome, descrição, cores e ícone; `keywords`; `host` no robots | Na branch | `apps/web/src/app/manifest.ts:7-28`; `apps/web/src/shared/seo/metadata.ts:54-63,80`; `apps/web/src/app/robots.ts:17` |
| D1 | FAQ com fonte única, cinco respostas no HTML inicial | Delta | Respostas fechadas não chegam ao HTML (§5.4); texto da tela (`Home.tsx:213-273`) difere do JSON-LD (`structuredData.ts:54-75`) |
| D2 | `og:url` de cada página aponta para ela mesma; no evento, sem o token | Delta | `metadata.ts:101` usa `path ?? '/'` |
| D3 | `/entrar` e `/cadastro` com canonical e descrição próprios | Delta | `entrar/layout.tsx:3-6` e `cadastro/layout.tsx:3-6` sem `path`, descrições "Entrar no Qinstante" e "Cadastrar no Qinstante" |
| D4 | Description da home com casamento, fotos dos convidados e QR code | Delta | `(home)/page.tsx:10` repete a description do layout raiz (`layout.tsx:40`) |
| D5 | `/entrar/magic` com `noindex` | Delta | `entrar/magic/page.tsx:1` é `'use client'` e não pode exportar metadata; herda `index` de `entrar/layout.tsx` |
| D6 | Manifest com a cor de tema do site e ícone de 192 px | Delta | `manifest.ts:16` usa `#CBA135`, o `viewport` usa `#FAFAFA`/`#1C1B19` (`layout.tsx:51-54`); `manifest.ts:19-26` só declara o 512; `public/images/shared/` só tem `qinstante.png` (512x512) |
| D7 | `apps/web/CLAUDE.md` e `docs/feature-analysis-guide.md` alinhados à regra de indexação | Delta | `apps/web/CLAUDE.md:16` diz "Privado, sem indexação" para `/entrar` e `/cadastro`; `:45,99-101` não citam JSON-LD, manifest, canonical nem `noindex`; `docs/feature-analysis-guide.md:185` diz "`(painel)` não indexa" |

### 1.2 Público e frente

| Público | Onde | O que muda para ele |
|---------|------|---------------------|
| Visitante (e o robô de busca) | `(home)` `/` | FAQ completo no HTML, description com os termos de busca |
| Organizador | `(painel)` público: `/entrar`, `/cadastro`, `/entrar/magic` | Resultado de busca com descrição própria; o magic link sai do índice. Nenhuma mudança de tela |
| Convidado | `(event)` `/evento/[slug]` | O preview do link compartilhado aponta para o evento. Nenhuma mudança de tela |
| Admin, webhook | | N/A |

- **Plano pago e estado do evento:** N/A. O `generateMetadata` do evento não olha pagamento nem `endAt`
  (`evento/[slug]/layout.tsx:8-31`); o preview sai igual para evento pago, trial ou encerrado. A mudança não
  altera isso.
- **Receita e conversão:** efeito indireto, pela home encontrável. Nada toca checkout, plano ou trial.
- **Dependências externas e env:** nenhuma variável nova. `NEXT_PUBLIC_APP_URL` já é lida em quatro lugares
  (`metadata.ts:50`, `sitemap.ts:3`, `robots.ts:3`, `structuredData.ts:8`) e falta no
  `apps/web/.env.example`; o D7 documenta a variável. Configurar o valor em Production é pendência de
  console (§10.8).
- **Custo de infra:** zero. Um PNG de 192 px a mais em `public/`.

### 1.3 Fontes

- A spec e a nota de pesquisa foram lidas por completo. As fontes externas da nota (Google Search Central,
  Meta, Vercel, Lighthouse, web.dev) não foram buscadas de novo; o plano usa as citações da nota.
- Não há card do ClickUp, Figma nem print.
- Referências não lidas: nenhuma.

## 2. Dados (Prisma)

N/A. A feature não lê nem grava dado novo.

## 3. Contrato API ↔ Web

N/A. O único consumo de API envolvido é o `generateMetadata` do evento, que chama `GET /v1/event/slug/:slug`
pela server action `fetchEventBySlug` (`apps/web/src/shared/actions/event/fetchEvent.ts:7-21`). A rota
continua igual e não exige token (`apps/api/src/module/event/useCases/event/findEventBySlug/findEventBySlug.controller.ts:10-20`,
sem guard), por isso o preview funciona para o robô sem `?t=`.

## 4. API

N/A.

## 5. Front-end (`apps/web`)

### 5.1 Rotas, indexação e URLs

Estado esperado depois do delta. Entre parênteses, o que sai hoje quando é diferente.

| Rota | Frente | `robots` (meta) | canonical | `og:url` | Sitemap |
|------|--------|-----------------|-----------|----------|---------|
| `/` | `(home)` | `index, follow` | `/` | `/` | sim |
| `/entrar` (inclusive `?redirect=...`) | `(painel)` público | `index, follow` | `/entrar` (hoje nenhum) | `/entrar` (hoje `/`) | sim |
| `/cadastro` | `(painel)` público | `index, follow` | `/cadastro` (hoje nenhum) | `/cadastro` (hoje `/`) | sim |
| `/entrar/magic` | `(painel)` público | `noindex, nofollow` (hoje `index, follow`) | nenhum | nenhum (hoje `/`) | não |
| `/evento/[slug]` e `/evento/[slug]/fotos` | `(event)` | `noindex, nofollow` | nenhum | `/evento/<slug>` (hoje `/`) | não |
| `/painel/*` | `(painel)` privado | bloqueado no robots.txt | nenhum | nenhum (hoje `/`) | não |

As URLs saem absolutas porque o Next resolve `alternates.canonical` e `openGraph.url` contra o
`metadataBase` (`metadata.ts:79`).

Três comportamentos do Next 16.0.10 sustentam o desenho. Foram conferidos em
`node_modules/.pnpm/next@16.0.10*/node_modules/next/dist/lib/metadata/`:

- `mergeMetadata` percorre as chaves com `for...in` (`resolve-metadata.js:167`), então uma chave presente com
  valor `undefined` também é processada. `alternates: undefined` vira `null` (`resolvers/resolve-basics.js:112-113`)
  e apaga o canonical herdado do layout pai. É o que tira o canonical de `/entrar` do `/entrar/magic`.
- O `openGraph` do filho substitui o do pai inteiro (`resolve-metadata.js:180-183`), e `openGraph.url`
  ausente não gera a tag (`resolvers/resolve-opengraph.js:153`). Toda chamada de `createMetadata` monta o
  próprio `openGraph`, então cada página tem o `og:url` que pediu.
- `/evento/[slug]/fotos` é `'use client'` e não define metadata, então herda o `generateMetadata` do layout
  do evento, com `og:url` `/evento/<slug>`.

O `?redirect=` que o `proxy.ts:63-71` acrescenta ao mandar o visitante anônimo para `/entrar` gera variações
da URL. O canonical `/entrar` consolida todas elas. O robô não chega a essas variações pelo painel porque o
`robots.txt` bloqueia `/painel`.

Os componentes continuam onde estão: `Home.tsx` segue `'use client'` (`Home.tsx:1`), e o FAQ novo é um
componente sem estado. A metadata e o JSON-LD continuam em Server Components (`(home)/page.tsx`, layouts).

### 5.2 Dados, 5.3 formulários e listas

N/A. Não há service, hook, formulário nem tabela.

### 5.4 FAQ no HTML inicial (D1)

O FAQ usa o `Collapse` do antd com `accordion` e `defaultActiveKey={['1']}` (`Home.tsx:213-273`). O
`rc-collapse` 3.9.0 só monta o conteúdo do painel ativo ou com `forceRender`:
`PanelContent.js:15` inicia `rendered` com `isActive || forceRender` e `:24-26` devolve `null` quando é falso.
No SSR, portanto, só a resposta 1 vai para o HTML.

Duas saídas atendem a spec:

| Critério | `<details>`/`<summary>` nativo | `forceRender: true` em cada item do antd |
|----------|--------------------------------|------------------------------------------|
| Respostas no HTML inicial | Sim, sempre, sem depender de biblioteca | Sim. O `CSSMotion` do `rc-motion` 2.9.5 renderiza o painel fechado com `display: none` (`CSSMotion.js:95-100`) |
| Funciona antes da hidratação | Sim; o toque abre e fecha sem JS | Não; o clique só funciona depois que o React hidrata |
| JS na `(home)` | Tira o `rc-collapse` do bundle da home (o `Collapse` só é usado em `Home.tsx`; o `Button` do antd continua) | Igual a hoje |
| Dark mode | Estilo novo com tokens e `dark:`; precisa de QA em light e dark | Igual a hoje, pelo `ConfigProvider` de `clientLayout.tsx:64-73` |
| Acessibilidade | Nativa: teclado, leitor de tela, estado aberto/fechado | A do antd |
| Accordion exclusivo | `name="faq"` no `<details>` (Chrome 120+, Safari 17.2+, Firefox 130+); navegador antigo deixa abrir mais de um | Igual a hoje |
| Tamanho do diff | Componente novo de umas 30 linhas | Uma propriedade por item |

**Decidido em 2026-10-22: `<details>`/`<summary>`** (decisão 2). O requisito fica garantido pelo HTML, e não
por um detalhe interno do antd, a home perde JS e o FAQ responde ao toque antes da hidratação, o que importa
no celular com rede ruim. O custo é estilizar com os tokens e conferir light, dark e 375 px no `/test`, que
já vai percorrer a home.

**Direção visual** (para não precisar de `brainstorming`): o mesmo bloco de hoje, largura `max-w-4xl`, um
cartão por pergunta com borda `soft-gold/30` (no dark, `soft-gold-dark/30`, o mesmo par do rodapé em
`Home.tsx:277`), pergunta em `font-montserrat font-semibold`, seta à direita que gira ao abrir, resposta em
texto corrido. A primeira pergunta abre por padrão, como o `defaultActiveKey` atual.

**Fonte única.** Um módulo de dados, `src/app/(home)/components/Faq/faqItems.ts`, alimenta a tela (o
componente `Faq`) e o JSON-LD (`(home)/page.tsx`, por um construtor genérico em `structuredData.ts`). Cada
resposta é uma string só, renderizada num único `<p>`, para o texto do HTML ser idêntico ao do `FAQPage`. Os
dados ficam em `(home)` porque só a home usa; a regra de `src/shared/` vale para o que é usado em mais de uma
frente (`apps/web/CLAUDE.md:50`).

### 5.5 Idioma, tema e acessibilidade

- Texto em pt-BR direto no código (descrições e FAQ, §10.4 e §10.5).
- Superfícies novas para o QA conferir em light e dark: os cartões do FAQ (borda, fundo, texto da pergunta,
  texto da resposta, seta, anel de foco). Nenhuma outra superfície visual muda.
- Mobile-first: o FAQ ocupa a largura em 375 px; a área de toque do `<summary>` é a linha inteira.
- O `<summary>` não leva heading dentro (alguns leitores de tela achatam o heading no papel de botão); a
  pergunta vai num `<span>`.

### 5.6 Performance

A frente `(event)` não muda: só a metadata do servidor ganha o `path`. Na `(home)`, a recomendação de D1 tira
o `rc-collapse` do bundle e não acrescenta biblioteca. O ícone da seta vem de `react-icons/fa`, que
`Home.tsx:18` já importa.

## 6. Autorização e segurança

- O `og:url` do evento é montado a partir do `slug` do segmento da rota e nunca inclui o `?t=` (o id de acesso
  do convidado). O token não vira URL canônica no Facebook.
- `/evento/*` segue com `noindex, nofollow`; nada muda no `EventContext` nem no `proxy.ts`.
- `/entrar/magic?token=...` sai do índice. Hoje a página herda `index, follow` e, se algum link com token
  vazasse para um rastreador, a URL poderia ser indexada.
- LGPD: o preview do evento expõe nome e capa a quem tem o link. É regra de negócio da spec
  (`specs/web-seo-baseline.md:152-153`) e já é o comportamento da branch.
- Observação fora de escopo: `GET /v1/event/slug/:slug` não tem guard e devolve o `EventDTO` completo
  (`findEventBySlug.controller.ts:15-20`). O preview só precisa de nome e capa. Vale um achado no backlog,
  sem entrar nesta entrega.

## 7. Testes

- API: N/A, sem suíte nova.
- Web: não há suíte. A prova são os critérios do §9, medidos no `/test` com build de produção local, `curl`
  e `agent-browser`.

## 8. O que o `/test` vai percorrer

**Ambiente.** Build de produção local (`pnpm --filter @qinstante/web build` e depois
`pnpm --filter @qinstante/web start`), sem rodar `typecheck` da web em paralelo. `NEXT_PUBLIC_APP_URL` fica
sem valor (está comentada no `apps/web/.env` local), então a base é `https://qinstante.com.br`. Não medir no
preview da Vercel: o `X-Robots-Tag: noindex` derruba o Lighthouse (nota de pesquisa, "Armadilhas").

**Fluxos e estados.**

1. Home anônima, `curl -s http://localhost:3000/`: as cinco respostas aparecem fora dos `<script>`, e o texto
   de cada uma é igual ao `acceptedAnswer.text` do `FAQPage` (comparar depois de decodificar as entidades
   HTML). Description, canonical e `og:url` da home.
2. FAQ no browser, mobile 375 px em light e dark, depois desktop: a primeira pergunta aberta, abrir outra
   fecha a anterior (onde o navegador suporta `name`), a seta gira, Tab chega no `<summary>` e Enter alterna,
   contraste legível nos dois temas.
3. `/entrar`, `/entrar?redirect=%2Fpainel%2Feventos` e `/cadastro`, anônimos: canonical e `og:url` próprios,
   descrições novas.
4. `/entrar/magic` sem `token` (redireciona para `/entrar` no cliente) e com `?token=invalido` (mostra o
   erro): nos dois, o HTML do servidor tem `noindex, nofollow` e não tem canonical nem `og:url`.
5. `/evento/qualquer-slug?t=abc` com a API desligada: `noindex, nofollow`, título `Evento | Qinstante`,
   description sem espaço duplo, `og:url` `https://qinstante.com.br/evento/qualquer-slug`, sem `t` e sem
   canonical. Com a API e o Postgres de pé (`pnpm db:up`, `pnpm dev:api`) e um evento de seed, o mesmo com
   nome e capa do evento. O mesmo `og:url` em `/evento/<slug>/fotos`.
6. Arquivos públicos sem sessão: `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/favicon.ico`,
   `/images/shared/qinstante.png`, `/images/shared/qinstante-192.png` respondem 200 sem `Location`. O
   manifest traz `theme_color` `#FAFAFA` e os ícones 192 e 512; o sitemap continua com três URLs.
7. Dados estruturados: colar o HTML da home no Schema Markup Validator (validator.schema.org, opção de código)
   e no Rich Results Test (opção de código). O localhost não é acessível pela internet, por isso a opção de
   código.
8. Lighthouse SEO mobile na home do build local, por exemplo
   `pnpm dlx lighthouse@13 http://localhost:3000/ --only-categories=seo --form-factor=mobile --chrome-flags="--headless=new"`.
   Se a auditoria `canonical` reclamar do domínio diferente do localhost, refazer o build com
   `NEXT_PUBLIC_APP_URL=http://localhost:3000` (a variável é embutida no build) e medir de novo.

**Regressão.** Header, hero e a CTA "Criar meu evento" continuam como o trial deixou; o D1 só substitui o
bloco do FAQ.

**Não dá para medir aqui (🔒).** Search Console (indexação, posição para "qinstante", impressões),
Sharing Debugger do Facebook com um link real de evento e o preview no WhatsApp. Dependem do deploy e do
domínio de produção.

## 9. Critérios de aceite (rascunho para o `/test`)

# Critérios de Aceite (Checklist)

- [ ] **As cinco respostas do FAQ estão no HTML inicial da home**
  Com JavaScript desligado ou via `curl` anônimo em `/`, o HTML contém as cinco perguntas e as cinco
  respostas, inclusive as que aparecem fechadas na tela. Uma resposta que só aparece depois da hidratação ou
  de um clique reprova o critério.

- [ ] **O texto do FAQ é idêntico na tela e no JSON-LD**
  Cada `acceptedAnswer.text` e cada `name` de `Question` do `FAQPage` aparece igual, caractere por caractere,
  no HTML visível da home, depois de decodificar as entidades HTML. A pergunta de suporte e as três
  respostas que hoje divergem passam a ter um texto só, vindo de `faqItems.ts`.

- [ ] **O FAQ funciona no celular, em light e dark**
  Em 375 px, a primeira pergunta abre por padrão, as outras ficam fechadas, tocar numa pergunta abre a
  resposta e, onde o navegador suporta `name` no `<details>`, fecha a anterior. Em dark, borda, fundo, texto e
  seta usam os tokens do tema com contraste legível; pelo teclado, Tab foca cada pergunta com anel visível e
  Enter alterna.

- [ ] **Os quatro blocos JSON-LD passam no Schema Markup Validator**
  `Organization`, `WebSite`, `SoftwareApplication` e `FAQPage` validam sem erro. No Rich Results Test,
  `Organization` passa e `SoftwareApplication` aparece como não elegível por falta de preço e avaliação, o
  que é esperado; o FAQ não aparece porque o Google não oferece mais esse rich result.

- [ ] **Cada página indexável tem canonical e `og:url` próprios**
  `/` tem canonical e `og:url` `https://qinstante.com.br`; `/entrar` e `/cadastro` apontam para
  `https://qinstante.com.br/entrar` e `https://qinstante.com.br/cadastro`. Nenhuma página que não seja a home
  emite `og:url` da home.

- [ ] **Variações de `/entrar` consolidam no canonical**
  `/entrar?redirect=%2Fpainel%2Feventos` sai com canonical `https://qinstante.com.br/entrar`, sem o parâmetro.
  O redirecionamento para `/painel` de quem já está logado continua igual.

- [ ] **`/entrar` e `/cadastro` têm descrição própria**
  As descrições deixam de ser "Entrar no Qinstante" e "Cadastrar no Qinstante" e passam a ser as do §10.5. O
  título continua "Entrar | Qinstante" e "Cadastrar | Qinstante".

- [ ] **O magic link fica fora do índice**
  `/entrar/magic`, com ou sem `token`, sai com `noindex, nofollow`, sem canonical e sem `og:url`. A troca do
  token por sessão funciona como antes: sem `token` vai para `/entrar`, com token inválido mostra a mensagem
  de erro e o link "Voltar para o login".

- [ ] **O link do evento aponta para o evento, sem o token**
  `/evento/<slug>?t=<id>` sai com `og:url` `https://qinstante.com.br/evento/<slug>`, sem `t`, com
  `noindex, nofollow` e sem canonical. Com a API fora do ar, a página continua respondendo com título
  `Evento | Qinstante`, description "Envie e veja as fotos do evento em tempo real no Qinstante." (sem espaço
  duplo) e o mesmo `og:url`; `/evento/<slug>/fotos` herda o mesmo `og:url`.

- [ ] **A description da home cita os termos de busca**
  A meta description e a `og:description` de `/` são exatamente o texto da decisão 3 (152 caracteres), com
  "casamentos", "convidados enviam fotos" e "QR code". As outras páginas não herdam essa description; o
  layout raiz continua com a description genérica.

- [ ] **O manifest é coerente e instalável**
  `/manifest.webmanifest` traz `theme_color` `#FAFAFA` (igual ao `viewport` claro e ao `background_color`) e
  dois ícones PNG, 192x192 e 512x512, que respondem 200 para visitante anônimo. O arquivo de 192 px tem de
  fato 192x192.

- [ ] **Arquivos públicos não redirecionam o visitante anônimo**
  Sem cookie de sessão, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/favicon.ico` e as imagens
  de `/images/` respondem 200, sem `Location`. O sitemap continua com `/`, `/entrar` e `/cadastro`, e o
  robots.txt continua bloqueando `/painel` e `/api`.

- [ ] **Lighthouse SEO de 95 ou mais na home, em mobile**
  Medido num build de produção local, nunca no preview da Vercel. Pelos pesos do Lighthouse 13.5, a nota
  exige todas as auditorias automáticas passando; uma falha fora do delta (por exemplo, `image-alt` vindo de
  um embed) vira achado no relatório, com a auditoria e o elemento.

- [ ] **Header, hero e CTA não mudam com esta entrega**
  O header com "Fazer login" e "Cadastre-se", o `h1` do hero e a CTA "Criar meu evento" ficam como a feature
  de trial deixou. O diff do D1 em `Home.tsx` toca só o import do `Collapse` e o bloco do FAQ.

---

# Etapa 2: blueprint técnico (só `apps/web`)

## 10.1 Árvore de arquivos

```
apps/web/
├── .env.example                                        D7  documenta NEXT_PUBLIC_APP_URL (comentada)
├── CLAUDE.md                                           D7  regra de indexação e peças de SEO
├── public/images/shared/
│   ├── qinstante.png                                   (na branch, 512x512)
│   └── qinstante-192.png                               D6  NOVO, gerado a partir do 512
└── src/
    ├── app/
    │   ├── manifest.ts                                 D6  theme_color + ícone 192
    │   ├── (home)/
    │   │   ├── page.tsx                                D1, D4  JSON-LD da fonte única + description
    │   │   └── components/
    │   │       ├── Home.tsx                            D1  Collapse → <Faq />
    │   │       └── Faq/
    │   │           ├── index.tsx                       D1  NOVO, <details>/<summary>
    │   │           └── faqItems.ts                     D1  NOVO, fonte única do FAQ
    │   ├── (painel)/(public)/
    │   │   ├── entrar/layout.tsx                       D3  path + description
    │   │   ├── entrar/magic/layout.tsx                 D5  NOVO, noindex
    │   │   └── cadastro/layout.tsx                     D3  path + description
    │   └── (event)/(private)/evento/[slug]/layout.tsx  D2  path do evento + description sem espaço duplo
    └── shared/seo/
        ├── metadata.ts                                 D2  og:url = path; canonical só se indexável
        └── structuredData.ts                           D1  buildFaqPageSchema(items) no lugar da lista fixa

docs/
├── feature-analysis-guide.md                           D7  linha 185
├── review-checklist.md                                 D7  linha 150 (recomendado)
└── PRE-PRODUCTION.md                                   §10.8  item novo de domínio e Search Console
```

## 10.2 D2: `og:url` por página (`metadata.ts` e layout do evento)

`path` passa a ser "o caminho da página". Vira `og:url` sempre e canonical só quando a página é indexável;
sem `path`, a página não emite nenhum dos dois, e o Facebook usa a própria URL.

```diff
 // apps/web/src/shared/seo/metadata.ts
-    /** Caminho canônico relativo ao domínio (ex.: '/', '/cadastro'). Omitir quando não indexável. */
+    /** Caminho da página (ex.: '/', '/cadastro', '/evento/abc'). Vira og:url; vira canonical se a página for indexável. */
     path?: string;
@@
-        alternates: path ? { canonical: path } : undefined,
+        alternates: path && !noindex ? { canonical: path } : undefined,
@@
             locale: 'pt_BR',
-            url: path ?? '/',
+            url: path,
             images: [
```

```diff
 // apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx
     return createMetadata({
         title: eventName ?? 'Evento',
-        description: `Envie e veja as fotos do evento ${eventName ?? ''} em tempo real no Qinstante.`.trim(),
+        description: eventName
+            ? `Envie e veja as fotos do evento ${eventName} em tempo real no Qinstante.`
+            : 'Envie e veja as fotos do evento em tempo real no Qinstante.',
         image: eventImage,
+        // Sem o ?t=: o token de acesso do convidado nunca vira URL canônica do link.
+        path: `/evento/${slug}`,
         // Mantemos title/OG para o preview ao compartilhar o link, mas barramos a indexação.
         noindex: true,
     });
```

A correção da description entra de carona porque o arquivo já está no diff: com `eventName` vazio, o
template atual gera "do evento  em" com espaço duplo (o `.trim()` só limpa as pontas).

O slug vem do segmento da rota. A API só aceita slug ASCII (`[a-zA-Z0-9_-]`, em
`apps/api/src/module/event/domain/event/eventSlug.ts:29`), então o `og:url` não precisa de codificação extra.
Uma URL com slug inexistente sai com o mesmo `og:url` e o título de fallback.

Efeito no layout raiz (`layout.tsx:38-46`, sem `path`): ele deixa de emitir `og:url`, e as páginas que herdam
a metadata dele (`/painel/*`, `not-found`) param de apontar para a home.

## 10.3 D1: FAQ com fonte única

```ts
// apps/web/src/app/(home)/components/Faq/faqItems.ts  (NOVO)
import type { FaqItem } from '@/shared/seo/structuredData';

export const faqItems: FaqItem[] = [
    { question: 'O que é o Qinstante?', answer: '...' },
    // as cinco perguntas e respostas do §10.4
];
```

```tsx
// apps/web/src/app/(home)/components/Faq/index.tsx  (NOVO)
import { FaChevronDown } from 'react-icons/fa';
import { faqItems } from './faqItems';

export default function Faq() {
    return (
        <div className="flex w-full max-w-4xl flex-col gap-3">
            {faqItems.map(({ question, answer }, index) => (
                <details
                    key={question}
                    name="faq"
                    open={index === 0}
                    className="group rounded-xl border border-soft-gold/30 bg-white dark:border-soft-gold-dark/30 dark:bg-matte-black"
                >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-montserrat font-semibold text-matte-black dark:text-snow-white [&::-webkit-details-marker]:hidden focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-soft-gold">
                        <span>{question}</span>
                        <FaChevronDown aria-hidden className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                    </summary>
                    <p className="px-5 pb-4 font-montserrat text-matte-black/80 dark:text-snow-white/80">{answer}</p>
                </details>
            ))}
        </div>
    );
}
```

Notas para o `/develop`:

- `open={index === 0}` é estável entre renders; o React só mexe no atributo se o valor mudar, então fechar a
  primeira pergunta não é desfeito quando o `Home` re-renderiza (ao abrir o wizard, por exemplo).
- `name` e `open` estão tipados em `DetailsHTMLAttributes` do `@types/react` 19
  (`node_modules/.pnpm/@types+react@19*/.../index.d.ts:2993-2996`).
- As classes de cor usam só tokens do tema (`soft-gold`, `soft-gold-dark`, `matte-black`, `snow-white`); o
  dark mode é por classe (`globals.css:4`).
- O `forceRender` do antd ficou descartado (decisão 2). O `Collapse` sai de `Home.tsx`.

```diff
 // apps/web/src/app/(home)/components/Home.tsx
-import { Collapse } from 'antd';
+import Faq from './Faq';
@@  (bloco #faq, linhas 208-274 hoje)
                 <h2 className="text-2xl font-montserrat font-bold text-matte-black dark:text-snow-white">
                     Perguntas frequentes
                 </h2>
-
-                <Collapse
-                    ...
-                    defaultActiveKey={['1']}
-                />
+                <Faq />
             </div>
```

O import do `Faq` entra no lugar do import do `Collapse` (linha 15) para o hunk ficar longe das linhas que o
trial altera (o handler da CTA em `:28-39` e o botão em `:119-122`).

```diff
 // apps/web/src/shared/seo/structuredData.ts
- * `Organization` + `WebSite` são site-wide (raiz). `SoftwareApplication` e
- * `FAQPage` ficam na home. Tudo em pt-BR, refletindo o conteúdo visível.
+ * `Organization` + `WebSite` são site-wide (raiz). `SoftwareApplication` e
+ * `FAQPage` ficam na home; o `FAQPage` é montado da mesma lista que a tela renderiza.
@@
-/** Perguntas frequentes — deve espelhar o conteúdo visível na home. */
-const faqItems: { question: string; answer: string }[] = [ ...cinco itens... ];
-
-export const faqSchema = {
-    '@context': 'https://schema.org',
-    '@type': 'FAQPage',
-    mainEntity: faqItems.map(({ question, answer }) => ({ ... })),
-};
+export type FaqItem = { question: string; answer: string };
+
+export const buildFaqPageSchema = (items: FaqItem[]) => ({
+    '@context': 'https://schema.org',
+    '@type': 'FAQPage',
+    mainEntity: items.map(({ question, answer }) => ({
+        '@type': 'Question',
+        name: question,
+        acceptedAnswer: { '@type': 'Answer', text: answer },
+    })),
+});
```

```diff
 // apps/web/src/app/(home)/page.tsx
-import { faqSchema, softwareApplicationSchema } from '@/shared/seo/structuredData';
+import { buildFaqPageSchema, softwareApplicationSchema } from '@/shared/seo/structuredData';
+import { faqItems } from './components/Faq/faqItems';
@@
-            <JsonLd data={[softwareApplicationSchema, faqSchema]} />
+            <JsonLd data={[softwareApplicationSchema, buildFaqPageSchema(faqItems)]} />
```

O `SoftwareApplication` continua sem `offers`, como recomenda a spec (`specs/web-seo-baseline.md:237-238`).

## 10.4 Texto da fonte única do FAQ

Parte do texto da tela (`Home.tsx:220-268`), que é o que o visitante lê hoje. A resposta 1 ganha sujeito
para fazer sentido sozinha, fora da página, o que ajuda buscadores e assistentes que citam trechos (skill
`ai-seo`). As respostas 2, 3 e 4 ficam com o sentido de hoje (decisão 1): continuam verdadeiras enquanto a
flag `TRIAL_SIGNUP_ENABLED` da API estiver desligada, e a revisão para o trial fica cobrada no
`docs/PRE-PRODUCTION.md` (§10.8).

| # | Pergunta | Resposta |
|---|----------|----------|
| 1 | O que é o Qinstante? | O Qinstante é um jeito diferente e cheio de significado de eternizar o grande dia. Os convidados se tornam parte da história e registram os próprios momentos num álbum de fotos colaborativo, pelo QR code disponível em todo o evento. |
| 2 | Quais são as formas de pagamento? | Atualmente, aceitamos pagamento com cartão de crédito. |
| 3 | Quanto tempo demora para receber o QR code? | Você recebe o QR code na hora, assim que o pagamento é confirmado. Seus convidados podem acessar o evento a qualquer momento durante a celebração. |
| 4 | Até quando posso acessar o evento? | Você tem acesso irrestrito ao evento para ver os álbuns de fotos e compartilhar com seus amigos. |
| 5 | Como faço para entrar em contato com o suporte ao cliente? | Você pode falar com o nosso suporte pelo e-mail qinstante@gmail.com. |

A pergunta 5 segue a forma da tela, mais próxima de como as pessoas perguntam. A resposta 5 fica em texto
corrido, sem link `mailto:`, para o texto do HTML bater com o JSON-LD sem depender de marcação.

## 10.5 D3, D4 e D5: metadata das páginas

```diff
 // apps/web/src/app/(painel)/(public)/entrar/layout.tsx
 export const metadata = createMetadata({
     title: 'Entrar',
-    description: 'Entrar no Qinstante',
+    description:
+        'Acesse o painel do Qinstante para criar seu evento, baixar o QR code e ver as fotos que os convidados enviaram.',
+    path: '/entrar',
 });
```

```diff
 // apps/web/src/app/(painel)/(public)/cadastro/layout.tsx
 export const metadata = createMetadata({
     title: 'Cadastrar',
-    description: 'Cadastrar no Qinstante',
+    description:
+        'Crie sua conta no Qinstante e monte o álbum colaborativo do seu casamento ou evento, com as fotos dos convidados enviadas pelo QR code.',
+    path: '/cadastro',
 });
```

```tsx
// apps/web/src/app/(painel)/(public)/entrar/magic/layout.tsx  (NOVO, mesmo padrão de entrar/layout.tsx)
import { createMetadata } from '@/shared/seo/metadata';

export const metadata = createMetadata({
    title: 'Validando acesso',
    description: 'Validando seu link de acesso ao Qinstante.',
    noindex: true,
});

export default function MagicLinkLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
```

O layout é necessário porque `entrar/magic/page.tsx` é `'use client'` e não pode exportar `metadata`. Sem
`path`, ele apaga o canonical `/entrar` herdado (§5.1). Antes de criar, o `/develop` confere se o trial não
criou o arquivo.

```diff
 // apps/web/src/app/(home)/page.tsx
 export const metadata = createMetadata({
     title: 'Qinstante — Fotos colaborativas para casamentos e eventos',
     image: qinstanteLogo.src,
-    description: 'Qinstante - Transforme seu evento em uma experiência ao vivo',
+    description:
+        'Álbum colaborativo para casamentos e eventos: os convidados enviam fotos pelo QR code, sem cadastro, e tudo aparece ao vivo no celular e na TV da festa.',
     path: '/',
 });
```

O texto é a opção escolhida na decisão 3 (152 caracteres). O layout raiz (`layout.tsx:40`) fica com a
description genérica: ela só vale para páginas que não definem a própria.

Lastro de "ao vivo no celular e na TV da festa", conferido no código em 2026-10-22:

- **TV:** o modo apresentação existe. Na galeria do painel, "apresentar" abre
  `/painel/eventos/<id>/apresentar` numa janela nova com `fullscreen=yes`
  (`apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/page.tsx:128-131`); a
  página carrega as fotos visíveis do evento (`apresentar/page.tsx:18-24`) e o slideshow avança sozinho
  (`apresentar/(components)/Slideshow/index.tsx:88`). A própria home já promete o mesmo no hero
  (`Home.tsx:115-116`) e no alt do mockup (`Home.tsx:148`).
- **Celular:** a galeria do convidado em `/evento/[slug]/fotos` usa o mesmo hook de fotos
  (`(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx:9,31-32`).
- **"Ao vivo" tem atraso.** A apresentação e a galeria do convidado buscam fotos novas a cada 1 minuto
  (`detalhes/(hooks)/useInfiniteMemoryQuery.ts:40`, `refetchInterval: 1 * 60 * 1000`). Não há push nem
  websocket. Não existe app de TV: o organizador abre a apresentação num computador ligado à TV. E a
  apresentação fica bloqueada para evento com pagamento pendente (`[id]/layout.tsx:12,45`).

O texto fica como decidido. O atraso de até 1 minuto e o bloqueio por pagamento pendente vão para o
`/review` como risco de copy (ver "Riscos").

## 10.6 D6: manifest

```diff
 // apps/web/src/app/manifest.ts
         background_color: '#FAFAFA',
-        theme_color: '#CBA135',
+        theme_color: '#FAFAFA',
         lang: 'pt-BR',
         categories: ['photo', 'social', 'lifestyle'],
         icons: [
+            {
+                src: '/images/shared/qinstante-192.png',
+                sizes: '192x192',
+                type: 'image/png',
+                purpose: 'any',
+            },
             {
                 src: '/images/shared/qinstante.png',
```

`#FAFAFA` é o token `snow-white` (`globals.css:47`) e o `themeColor` claro do `viewport` (`layout.tsx:52`). O
manifest aceita uma cor só; no navegador, a `<meta name="theme-color">` da página, que já varia com o tema,
tem precedência.

O PNG de 192 px não existe: `public/images/shared/` só tem `qinstante.png`, 512x512 RGBA. Gerar a partir dele,
na raiz do monorepo:

```bash
# macOS
sips -z 192 192 apps/web/public/images/shared/qinstante.png --out apps/web/public/images/shared/qinstante-192.png
# fora do macOS: o sharp 0.34.5 já está no store do pnpm (dependência do Next), sem instalar nada
node -e "require('./node_modules/.pnpm/sharp@0.34.5/node_modules/sharp')('apps/web/public/images/shared/qinstante.png').resize(192,192).png().toFile('apps/web/public/images/shared/qinstante-192.png')"
# conferir
file apps/web/public/images/shared/qinstante-192.png   # PNG image data, 192 x 192
```

O `proxy.ts:98` já exclui `images/` do matcher, então o arquivo novo sai sem redirecionamento.

## 10.7 D7: documentação

`apps/web/CLAUDE.md`:

```diff
-| `(home)` | `/` | visitante | **SEO** e conversão (casamento). `components/Home.tsx`, `createMetadata()`, `sitemap.ts`, `robots.ts`. |
-| `(painel)` | `/painel/*`, `/entrar`, `/cadastro` | organizador e admin | UX de formulário e listagem. Privado, sem indexação. |
+| `(home)` | `/` | visitante | **SEO** e conversão (casamento). `components/Home.tsx`, `createMetadata()`, `sitemap.ts`, `robots.ts`, `manifest.ts`, JSON-LD em `src/shared/seo/`. |
+| `(painel)` | `/painel/*`, `/entrar`, `/cadastro` | organizador e admin | UX de formulário e listagem. `/painel/*` fica fora do rastreamento; `/entrar` e `/cadastro` são indexáveis, com canonical; `/entrar/magic` tem `noindex`. |
@@
-│   └── sitemap.ts · robots.ts
+│   └── sitemap.ts · robots.ts · manifest.ts
@@
-│   ├── seo/metadata.ts                   # createMetadata()
+│   ├── seo/                              # createMetadata() · structuredData (JSON-LD) · JsonLd
@@ ### SEO
-- `createMetadata()` em toda página pública. `(home)` e `generateMetadata` de `/evento/[slug]` importam; `(painel)` não.
+- `createMetadata()` (`src/shared/seo/metadata.ts`) em toda página pública, com `path`: o caminho vira `og:url` sempre e canonical quando a página é indexável. `noindex: true` tira a página do índice e omite o canonical.
+- Indexáveis e no `sitemap.ts`: `/`, `/entrar` e `/cadastro`. O `robots.ts` bloqueia `/painel` e `/api`. `/evento/[slug]` continua rastreável para o preview do link, com `noindex` e `og:url` sem o `?t=`. `/entrar/magic` tem `noindex`.
+- Dados estruturados em `src/shared/seo/structuredData.ts`, renderizados por `JsonLd` num Server Component: `Organization` e `WebSite` no layout raiz; `SoftwareApplication` (sem `offers` enquanto não houver preço público) e `FAQPage` na home. JSON-LD só descreve o que está no HTML da página. O FAQ tem uma fonte única, `(home)/components/Faq/faqItems.ts`, que alimenta a tela e o `FAQPage`.
+- Manifest em `src/app/manifest.ts`, com ícones de 192 e 512 px em `public/images/shared/`. O `proxy.ts` deixa `manifest.webmanifest` e `/images/` fora do matcher.
+- A marca é grafada "Qinstante"; URLs, e-mails e perfis ficam em minúsculas.
```

`docs/feature-analysis-guide.md:185`:

```diff
-- [ ] SEO: `createMetadata()` na `(home)` e `generateMetadata` em `/evento/[slug]`; `(painel)` não indexa.
+- [ ] SEO: `createMetadata()` com `path` em toda página pública e `generateMetadata` em `/evento/[slug]`
+      (`noindex`). `/painel` fica fora do rastreamento; `/entrar` e `/cadastro` são indexáveis, com
+      canonical; `/entrar/magic` tem `noindex`. Dado estruturado só descreve o que está no HTML.
```

`docs/review-checklist.md:150` (recomendado, não exigido pela spec; o checklist é a fonte do que a revisão
cobra):

```diff
-- [ ] SEO da `(home)`: `createMetadata()`, `sitemap.ts` e `robots.ts` coerentes com o padrão existente.
+- [ ] SEO: página pública nova usa `createMetadata()` com `path` (vira `og:url` e canonical); página
+      privada ou com token sai com `noindex`; `sitemap.ts` e `robots.ts` coerentes; JSON-LD só com o que está
+      no HTML (o FAQ da home tem fonte única).
```

`apps/web/.env.example`, ao fim do arquivo:

```diff
+# URL pública do site (canonical, og:url, sitemap, robots, JSON-LD). Em produção: https://qinstante.com.br
+# NEXT_PUBLIC_APP_URL=
```

## 10.8 Pendência de console para `docs/PRE-PRODUCTION.md`

São duas mudanças no arquivo, as duas feitas pelo `/develop` do SEO, que roda depois do `/develop` do trial.

**1. Seção nova no fim do arquivo**, depois de "Limpeza", sem renumerar os itens que já existem (outros
documentos citam o §2, o §3 e o §4). O item leva o próximo número livre: `<N>` abaixo é o número seguinte ao
último item do arquivo depois que o trial gravar o dele. Texto proposto (passa pelo `humanizer` antes de
gravar):

```markdown
---

## Indexação no Google e domínio canônico

### <N>. Domínio canônico, `NEXT_PUBLIC_APP_URL` e Search Console

- [ ] Domínio canônico definido na Vercel: `qinstante.com.br` (sem www) como principal e `www.qinstante.com.br` redirecionando para ele
- [ ] `NEXT_PUBLIC_APP_URL=https://qinstante.com.br` em Production na Vercel, seguido de um redeploy
- [ ] Propriedade de domínio `qinstante.com.br` verificada no Google Search Console por registro DNS TXT
- [ ] Sitemap `https://qinstante.com.br/sitemap.xml` enviado no relatório Sitemaps

**O que fazer.**
1. Vercel → projeto da web → Settings → Domains: deixe `qinstante.com.br` como domínio de produção e configure `www.qinstante.com.br` para redirecionar a ele (308).
2. Vercel → Settings → Environment Variables → Production: `NEXT_PUBLIC_APP_URL=https://qinstante.com.br`, sem barra no fim. A variável é embutida no build; o valor só vale depois de um redeploy.
3. Google Search Console → Adicionar propriedade → Domínio → `qinstante.com.br`. Copie o registro TXT, publique no provedor de DNS do domínio e clique em Verificar.
4. Search Console → Sitemaps → envie `sitemap.xml`.

**O que acontece sem.** Se o domínio servido (com ou sem www) não for o mesmo do canonical, do sitemap e do `og:url`, o Google escolhe a canônica sozinho e pode dividir os sinais entre os dois endereços. Sem `NEXT_PUBLIC_APP_URL`, a metadata usa `VERCEL_PROJECT_PRODUCTION_URL` e o sitemap, o robots e o JSON-LD usam `https://qinstante.com.br`; se os dois forem diferentes, o canonical aponta para um domínio e o sitemap para outro. Sem o Search Console, ninguém vê erro de indexação, e os sinais de pronto da spec `web-seo-baseline` (home indexada, 1ª posição para "qinstante" em até 60 dias) não podem ser medidos.

**Como verificar.**
- `curl -sI https://www.qinstante.com.br/ | grep -i '^location'` aponta para `https://qinstante.com.br/`.
- `curl -s https://qinstante.com.br/ | grep -o '<link rel="canonical"[^>]*>'` mostra `href="https://qinstante.com.br"`.
- `curl -s https://qinstante.com.br/robots.txt` traz `Sitemap: https://qinstante.com.br/sitemap.xml`, e o `sitemap.xml` lista as três URLs com o mesmo domínio.
- No Search Console, a propriedade aparece verificada, o sitemap aparece como processado sem erro e a inspeção de URL da home diz que ela está no Google.
- No Sharing Debugger do Facebook, um link real de evento mostra nome e capa do evento, não a home.
```

O domínio sem www é a decisão 4.

**2. A caixa do FAQ fica no item do trial, sem duplicar.** O plano do trial
(`docs/features/trial-event-and-passwordless-auth/analyze/plan.md`, §10.5) cria o item "Ligar o evento
trial", depois do §4, com a caixa "FAQ da home revisado para o trial (P1 da `web-seo-baseline`)" antes da
caixa que liga `TRIAL_SIGNUP_ENABLED=true` no `API_ENV_FILE`. O item do SEO não repete essa caixa. Quando o
trial grava a caixa, o arquivo `faqItems.ts` ainda não existe; por isso o `/develop` do SEO só troca a redação
dela para apontar o arquivo:

```diff
-- [ ] FAQ da home revisado para o trial (P1 da `web-seo-baseline`).
+- [ ] FAQ da home revisado para o trial em `apps/web/src/app/(home)/components/Faq/faqItems.ts`, a fonte única que alimenta a tela e o JSON-LD. Hoje as respostas sobre pagamento, prazo do QR code e acesso descrevem só o evento pago.
```

Se o item do trial ainda não existir quando o SEO rodar, o `/develop` do SEO não cria a caixa em outro lugar:
registra a falta no `develop/handoff.md` para o `/review` conferir.

## 10.9 Variáveis de ambiente

Nenhuma nova. `NEXT_PUBLIC_APP_URL` já existe no código; o D7 a documenta no `.env.example` e o §10.8 cobra
o valor em Production na Vercel. Nada entra no `API_ENV_FILE`.

## 10.10 Ordem de implementação e contenção com o trial

A feature `trial-event-and-passwordless-auth` está sendo planejada em paralelo e mexe em `Home.tsx` (item
(d), esconder a CTA de trial) e na tela de `/entrar` (item (c), em `entrar/page.tsx`). As duas features
estão na mesma branch e entram juntas na `main`.

Ordem sugerida, no mesmo working tree:

1. `/develop` do trial roda primeiro. O ideal é que o `/review` do trial também commite antes de o SEO
   começar, para o diff do SEO sair limpo.
2. `/develop` do SEO roda depois, na ordem D2 → D3/D5 → D1 → D4 → D6 → D7 → §10.8. D2 vem primeiro porque
   D3 e D5 dependem da nova regra de `path` e canonical.
3. Se os commits do trial ainda não existirem quando o SEO for revisado, o `/review` separa os hunks de
   `Home.tsx` com `git add -p`: os do SEO são só a troca do import do `Collapse` (linha 15) e o bloco do FAQ
   (linhas 208-274).

Pontos de contenção para o `/develop` conferir antes de editar:

| Arquivo | Trial | SEO |
|---------|-------|-----|
| `src/app/(home)/components/Home.tsx` | handler e botão da CTA (`:28-39`, `:119-122`), possível import novo | import do `Collapse` (`:15`) e bloco do FAQ (`:208-274`) |
| `src/app/(painel)/(public)/entrar/layout.tsx` | não previsto (o item (c) é em `entrar/page.tsx`) | `description` e `path` |
| `src/app/(painel)/(public)/entrar/magic/` | `page.tsx` já existe na branch | `layout.tsx` novo |
| `docs/PRE-PRODUCTION.md` | item "Ligar o evento trial" depois do §4, com a caixa do FAQ; correções no §2 e no §4 | seção nova no fim do arquivo; só a redação da caixa do FAQ no item do trial (§10.8) |

## 10.11 Plano de commits sugerido (decisão final do `/review`)

Todos depois dos commits do trial, um por assunto, só `apps/web` até o fim da parte de código:

| # | Mensagem | Arquivos |
|---|----------|----------|
| 1 | `fix(web): point og:url to each page instead of the home` | `shared/seo/metadata.ts`, `(event)/(private)/evento/[slug]/layout.tsx` |
| 2 | `feat(web): add canonical and descriptions to login and signup, noindex the magic link` | `entrar/layout.tsx`, `cadastro/layout.tsx`, `entrar/magic/layout.tsx` |
| 3 | `feat(web): serve every faq answer in the initial html from a single source` | `(home)/components/Faq/*`, `shared/seo/structuredData.ts`, `(home)/page.tsx` (hunk do JSON-LD), `Home.tsx` (hunks do FAQ) |
| 4 | `feat(web): add wedding search terms to the home description` | `(home)/page.tsx` (hunk da description) |
| 5 | `feat(web): match the manifest theme color and add a 192px icon` | `app/manifest.ts`, `public/images/shared/qinstante-192.png` |
| 6 | `docs(web): document indexing rules and seo building blocks` | `apps/web/CLAUDE.md`, `apps/web/.env.example` |
| 7 | `docs(claude): align analysis guide and review checklist with the indexing rules` | `docs/feature-analysis-guide.md`, `docs/review-checklist.md` |
| 8 | `docs(repo): add search console and canonical domain to pre-production` | `docs/PRE-PRODUCTION.md` |
| 9 | `docs(features): web-seo-baseline` | `docs/features/web-seo-baseline/` |

Os commits 3 e 4 podem virar um só se o `/review` preferir não usar `git add -p` em `page.tsx`. Os arquivos
não rastreados de `specs/` (a spec e a nota de pesquisa) são da rodada do `/write`; o `/review` decide se
entram num `docs(specs)` antes do commit 9. Qualquer mudança em `apps/web/**`, inclusive `.md`, dispara
build na Vercel (`apps/web/CLAUDE.md:132`).

---

## Riscos

- **Clique no Facebook pode seguir o `og:url`.** A nota de pesquisa confirma que o Facebook trata o `og:url`
  como canônico para metadata e métricas. Se o clique no post também levar ao `og:url`, o convidado chega em
  `/evento/<slug>` sem `?t=` e, sem cookie de evento, vê o aviso "Não foi possível acessar o evento"
  (`apps/web/src/shared/context/EventContext.tsx:68-72,125`). Não está confirmado. Hoje o `og:url` é `/`, e
  o mesmo clique levaria à home, então o delta melhora o preview sem piorar o acesso. No WhatsApp, o link vai
  no texto da mensagem, com o `?t=`. O sinal de pronto pós-deploy com o Sharing Debugger cobre o preview; o
  clique precisa de um teste manual com um post real.
- **Texto do FAQ diante do trial e do plano** (decisão 1). As respostas 2 e 3 descrevem só o fluxo pago. A
  resposta 4 promete "acesso irrestrito", mas o plano pode limitar a janela do convidado
  (`apps/api/src/module/event/useCases/event/createEvent/createEvent.service.ts:61-62`, `plan.accessDays`) e
  o trial tem janela de 7 dias depois do fim. O texto vai para o JSON-LD também. A revisão fica presa à caixa
  do item "Ligar o evento trial" no `docs/PRE-PRODUCTION.md`, antes de `TRIAL_SIGNUP_ENABLED=true`.
- **Promessa da description da home, para o `/review`** (decisão 3). "Tudo aparece ao vivo no celular e na
  TV da festa" tem lastro (§10.5), com duas ressalvas: a apresentação e a galeria do convidado atualizam a
  cada 1 minuto (`useInfiniteMemoryQuery.ts:40`), sem push; e a apresentação fica bloqueada para evento com
  pagamento pendente (`[id]/layout.tsx:12,45`). O texto fica como decidido; o `/review` registra o risco de
  promessa maior que o produto, e o hero da home (`Home.tsx:115-116`) já faz a mesma promessa.
- **Disputa de `Home.tsx` e do `docs/PRE-PRODUCTION.md` com o trial.** Tratada em §10.8 e §10.10.
- **Mudança visual do FAQ** (decisão 2). O `/test` cobre light, dark e 375 px.
- **Medição no lugar errado.** Lighthouse só em build de produção local; no preview da Vercel o
  `X-Robots-Tag: noindex` derruba a nota.
- **`NEXT_PUBLIC_APP_URL` é embutida no build.** Mudar o valor na Vercel sem redeploy não muda nada; o
  §10.8 diz isso.
- **Imagem OG quadrada** (fora do corte): o card grande continua cortando o logo.

## Decisões (2026-10-22)

1. **Texto do FAQ diante do trial (C3).** A fonte única nasce com o texto atual unificado (§10.4), que
   continua verdadeiro enquanto a flag `TRIAL_SIGNUP_ENABLED` da API estiver desligada e a CTA de trial
   escondida. A revisão para o trial é uma caixa no item "Ligar o evento trial" do `docs/PRE-PRODUCTION.md`,
   que o plano do trial cria; o SEO só ajusta a redação dela para apontar `faqItems.ts` (§10.8). Descartadas:
   citar o teste grátis agora (falso com a flag desligada) e tirar perguntas do FAQ (contraria as cinco
   respostas da spec).
2. **FAQ no HTML inicial (D1).** `<details>`/`<summary>` nativo, com tokens e `dark:` (§10.3). Descartado o
   `forceRender` do antd.
3. **Description da home (D4).** "Álbum colaborativo para casamentos e eventos: os convidados enviam fotos
   pelo QR code, sem cadastro, e tudo aparece ao vivo no celular e na TV da festa." (152 caracteres). O lastro
   e as ressalvas estão no §10.5 e em "Riscos".
4. **Domínio canônico.** Sem www, `https://qinstante.com.br`, que é o fallback do código (`metadata.ts:50`,
   `sitemap.ts:3`, `robots.ts:3`, `structuredData.ts:8`) e o domínio dos links de evento e do webhook da
   Stripe (`docs/ARCHITECTURE.md:93`, `docs/PRE-PRODUCTION.md:50`). O §10.8 já está escrito assim.

## Perguntas em aberto

Nenhuma.
