# Handoff do `/develop`: SEO base da web

Só `apps/web` e documentação: nada de API, contrato HTTP ou migration. O `/develop` implementou o delta D1 a D7
e o item de console do §10.8 do plano, e conferiu os oito itens que já estavam na branch. O working tree é o
mesmo da feature `trial-event-and-passwordless-auth`, também sem commit; nenhum arquivo dela foi revertido ou
reformatado. Nada foi commitado e nenhuma branch foi criada.

## Blueprint → arquivos

| Item | O que mudou | Arquivos |
|------|-------------|----------|
| D2 | `path` vira `og:url` sempre e canonical só quando a página não tem `noindex`; sem `path`, nenhum dos dois. O evento ganha `path: /evento/<slug>` (sem `?t=`) e a description sem espaço duplo quando o nome falta | `apps/web/src/shared/seo/metadata.ts`, `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx` |
| D3 | `/entrar` e `/cadastro` com `path` e as descrições do §10.5 | `apps/web/src/app/(painel)/(public)/entrar/layout.tsx`, `apps/web/src/app/(painel)/(public)/cadastro/layout.tsx` |
| D5 | Layout novo com `noindex`, sem `path`, para `/entrar/magic` (o `page.tsx` é `'use client'`). O trial não tinha criado esse arquivo | `apps/web/src/app/(painel)/(public)/entrar/magic/layout.tsx` (novo) |
| D1 | FAQ com `<details>`/`<summary>` e fonte única. O `Collapse` do antd sai da home. O `FAQPage` é montado por `buildFaqPageSchema(faqItems)` | `apps/web/src/app/(home)/components/Faq/faqItems.ts` (novo), `apps/web/src/app/(home)/components/Faq/index.tsx` (novo), `apps/web/src/shared/seo/structuredData.ts`, `apps/web/src/app/(home)/page.tsx`, `apps/web/src/app/(home)/components/Home.tsx` |
| D4 | Description da home com o texto exato da decisão 3 (152 caracteres, contados com `node`) | `apps/web/src/app/(home)/page.tsx` |
| D6 | `theme_color` `#FAFAFA` e ícone de 192 px no manifest | `apps/web/src/app/manifest.ts`, `apps/web/public/images/shared/qinstante-192.png` (novo) |
| D7 | Regra de indexação e peças de SEO documentadas; `NEXT_PUBLIC_APP_URL` comentada no exemplo de env | `apps/web/CLAUDE.md`, `apps/web/.env.example`, `docs/feature-analysis-guide.md` (linha 185), `docs/review-checklist.md` (linha 150) |
| §10.8 | Item novo §7 "Domínio canônico, `NEXT_PUBLIC_APP_URL` e Search Console", numa seção nova depois de "Limpeza", sem renumerar nada. A caixa do FAQ no §5 do trial passou a apontar `faqItems.ts` | `docs/PRE-PRODUCTION.md` |

O PNG de 192 px saiu do de 512 com o comando abaixo, rodado na raiz do monorepo. O `qinstante.png` original
não mudou (`git status` não o lista).

```bash
sips -z 192 192 apps/web/public/images/shared/qinstante.png --out apps/web/public/images/shared/qinstante-192.png
file apps/web/public/images/shared/qinstante-192.png   # PNG image data, 192 x 192, 8-bit/color RGBA
```

Em `Home.tsx`, os hunks do SEO são dois: a troca do import do `Collapse` por `import Faq from './Faq'` (linha
18 da árvore atual) e o bloco do FAQ (`@@ -212,62 +225 @@`, que vira `<Faq />`). Os outros quatro hunks do
arquivo (imports novos e `handleCreateEvent`) são do trial. O `/review` separa com `git add -p`.

## Migration

N/A.

## Contrato

Nenhuma rota, DTO ou service mudou. Mudaram duas interfaces internas da web:

- `createMetadata({ path })`: `og:url` passa a ser o `path` sem fallback para `/`, e o canonical só sai quando
  não há `noindex`. Quem chama: layout raiz (sem `path`, então `/painel/*` e `not-found` deixam de emitir
  `og:url` da home), home, `/entrar`, `/cadastro`, `/entrar/magic` e o layout do evento.
- `structuredData.ts`: o `faqSchema` fixo saiu, e entraram o tipo `FaqItem` e `buildFaqPageSchema(items)`. O
  único consumidor era `(home)/page.tsx` (`grep -rn faqSchema apps/web/src` não traz mais nada).

## Erros novos

Nenhum.

## Conferência do que estava "Na branch"

Os oito itens batem com o plano no conteúdo. Mudou só onde as coisas estão, porque o trial editou parte desses
arquivos depois da análise:

- `Home.tsx`: o `h1` está na linha 124, o hero `next/image` com `priority` em 98-106, os alts em pt-BR em 100,
  156 e 161 e o e-mail real em 252-256. O plano citava 46-54, 85-93 e outras.
- `proxy.ts`: o matcher que deixa `manifest.webmanifest` e `images/` de fora está em 85-98.
- `/entrar/magic/page.tsx`: o trial trocou o link do erro para "Pedir um novo link" (`/entrar?acesso=link`). O
  critério "O magic link fica fora do índice" do §9 do plano ainda cita "Voltar para o login"; o `/test` deve
  usar o texto novo.

Não achei bug no escopo dos itens da branch. Uma observação fora do corte, que ficou sem correção: o
`createMetadata` declara `width: 1200, height: 630` para a imagem OG padrão, que é o logo de 512x512. A imagem
OG de 1200x630 está fora de escopo na spec.

## Desvios em relação ao plano

1. **Cor do anel de foco do FAQ.** O esboço do plano usava `focus-visible:outline-soft-gold` nos dois temas.
   Calculei a razão de contraste com a fórmula de luminância relativa da WCAG (script `node`):
   `#CBA135` sobre `#FFFFFF` dá 2,42:1, abaixo do 3:1 que a WCAG pede para indicador de foco. Ficou
   `outline-soft-gold-dark` no claro (3,49:1 sobre branco) e `dark:outline-soft-gold` no escuro (7,12:1 sobre
   `#1C1B19`). Só tokens do tema.
2. **`rounded-xl` fixo no `<summary>`**, em vez de só no `focus-visible`. O `<summary>` não tem fundo, então
   nada muda fora do foco, e o anel acompanha a borda do cartão.
3. **A caixa do FAQ no §5 do `PRE-PRODUCTION.md`.** O plano previa o texto "FAQ da home revisado para o trial
   (P1 da `web-seo-baseline`)", mas o trial gravou "FAQ da home revisado para falar do teste grátis". Mantive o
   sentido do trial e acrescentei o caminho de `faqItems.ts` e o aviso de que três respostas descrevem só o
   evento pago. O passo 4 do "O que fazer" do §5 ficou como o trial escreveu.
4. **Comentários.** A linha nova no layout do evento diz por que o `og:url` sai sem `?t=` com outras palavras
   ("o id de acesso do convidado não pode virar a URL canônica do link compartilhado"). O JSDoc de `path` em
   `metadata.ts` foi quebrado em três linhas. O cabeçalho de `structuredData.ts` manteve a frase "Tudo em
   pt-BR, refletindo o conteúdo visível".
5. **Import do `Faq`** na linha 18, onde estava o do `Collapse`. O plano dizia linha 15; o trial acrescentou
   três imports acima.

## Validação

| Gate | Comando | Resultado |
|------|---------|-----------|
| Typecheck web | `pnpm --filter @qinstante/web typecheck` | ok, na árvore final |
| Lint web | `pnpm --filter @qinstante/web lint` | 0 erros, 2 warnings que já existiam (`shared/components/ui/paginationTable/index.tsx:57`, `shared/hooks/useQueryParams.ts:274`) |
| Prettier | `prettier --check` nos 11 arquivos de código tocados | ok |
| Monorepo | `pnpm check` (sem `--force`), rodado de novo depois do último ajuste de classe | exit 0. API: 32 suítes, 170 testes passando. Web: build ok, `/entrar/magic` aparece como rota estática |

**Smoke**, um só: `next start -p 3000` sobre o build do primeiro `pnpm check`, com `NEXT_PUBLIC_APP_URL` sem
valor e a API desligada; `curl` anônimo em cada rota, e o processo foi encerrado no fim (porta 3000 conferida
livre antes e depois). Esse build é anterior à troca da cor do anel de foco, que só mexe em `className`.

| Rota | `robots` | canonical | `og:url` | description |
|------|----------|-----------|----------|-------------|
| `/` | `index, follow` | `https://qinstante.com.br` | `https://qinstante.com.br` | texto da decisão 3 (meta e `og:description`) |
| `/entrar` e `/entrar?redirect=%2Fpainel%2Feventos` | `index, follow` | `https://qinstante.com.br/entrar` | `https://qinstante.com.br/entrar` | nova |
| `/cadastro` | `index, follow` | `https://qinstante.com.br/cadastro` | `https://qinstante.com.br/cadastro` | nova |
| `/entrar/magic` e `?token=invalido` | `noindex, nofollow` | nenhum | nenhum | "Validando seu link de acesso ao Qinstante." |
| `/evento/qualquer-slug?t=abc` e `.../fotos?t=abc` | `noindex, nofollow` | nenhum | `https://qinstante.com.br/evento/qualquer-slug` | "Envie e veja as fotos do evento em tempo real no Qinstante.", título `Evento \| Qinstante` |

Outras medições do mesmo smoke:

- Um script `node` sobre o HTML de `/` (com os `<script>` removidos) achou 5 `<details>`, todos com
  `name="faq"`, só o primeiro com `open`. As 5 perguntas e as 5 respostas são iguais, caractere por caractere,
  ao `name` e ao `acceptedAnswer.text` do `FAQPage` (5/5). O HTML não tem `ant-collapse`. Os blocos JSON-LD da
  home são `Organization`, `WebSite`, `SoftwareApplication` e `FAQPage`.
- `/manifest.webmanifest`: `theme_color` e `background_color` `#FAFAFA`; ícones `qinstante-192.png 192x192` e
  `qinstante.png 512x512`.
- `/sitemap.xml`: as três URLs (`/`, `/entrar`, `/cadastro`) em `https://qinstante.com.br`.
- `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/favicon.ico`, `/images/shared/qinstante.png` e
  `/images/shared/qinstante-192.png`: 200, sem `Location`.
- `/painel` anônimo: 307 para `/entrar?redirect=%2Fpainel`.

## A verificar no `/test`

Nada abaixo foi medido no `/develop`:

- **FAQ no browser**, em 375 px nos temas claro e escuro e depois no desktop: a primeira pergunta aberta, a
  seta girando, Tab chegando a cada `<summary>` com anel visível, Enter alternando, e abrir uma pergunta fechando
  a anterior onde o navegador suporta `name`. O contraste do anel acima é cálculo, não renderização.
- **FAQ antes da hidratação**: com JavaScript desligado, tocar numa pergunta abre a resposta.
- **Console da home** sem aviso de hidratação vindo do `open` do `<details>`.
- **Bundle da home** sem `rc-collapse`. O HTML sem `ant-collapse` não prova nada sobre o JS.
- **Evento real**: com `pnpm db:up`, `pnpm dev:api` e um evento de seed, `/evento/<slug>?t=<id>` sai com nome
  e capa do evento e o mesmo `og:url` sem `t`.
- **Magic link**: sem `token`, a página vai para `/entrar`; com token inválido, mostra a mensagem e o link
  "Pedir um novo link" (o critério do plano cita "Voltar para o login", texto que o trial trocou).
- **Validadores**: HTML da home no Schema Markup Validator e no Rich Results Test, pela opção de código.
- **Lighthouse SEO mobile** de 95 ou mais na home, no build local.
- **Regressão de header, hero e CTA**: o diff do SEO em `Home.tsx` são os dois hunks citados acima; o
  comportamento na tela não foi percorrido.

## Lacunas de teste conhecidas

A web não tem suíte. A igualdade entre o FAQ da tela e o `FAQPage` foi medida por um script avulso que não
ficou no repo; o `/test` repete a medição sobre o HTML do build. O plano lista os itens que não dá para
medir antes do deploy (Search Console, Sharing Debugger, preview no WhatsApp).

## Decisões em aberto e pendências

- Nenhum bloqueio.
- Os riscos do plano continuam valendo para o `/review`: a promessa "ao vivo no celular e na TV da festa" da
  description (atualização a cada 1 minuto; apresentação bloqueada com pagamento pendente) e o texto do FAQ
  diante do trial, que agora tem a caixa no §5 do `PRE-PRODUCTION.md` apontando `faqItems.ts`.
- A imagem OG padrão declara 1200x630 para um arquivo de 512x512 (`metadata.ts`). Fica fora do corte e sem
  correção nesta entrega.

## Rodada de correção (pós-/test)

Rodada de 2026-10-29, depois do `/test`, para os achados 🟡 1 e 🟡 2 do `test/report.md`. O usuário decidiu
corrigir os dois antes do merge. Só mexi em `apps/web`; nada foi commitado e nenhuma branch foi criada. O
working tree tinha só `docs/features/` fora do índice quando a rodada começou.

### Blueprint → arquivos

| Achado | O que mudou | Arquivo |
|--------|-------------|---------|
| 🟡 1 | Regra nova em `headers()`: `source: '/evento/:path*'` responde com `X-Robots-Tag: noindex, nofollow`. A metadata do layout do evento não mudou | `apps/web/next.config.ts` |
| 🟡 2 | Os dois véus do hero (claro e escuro) trocaram o `style` inline por classes `bg-[linear-gradient(...)]`. Abaixo de `md` (768 px), o véu fica em 0,95 até 35% da altura do hero, desce a 0,85 em 70% e some em 82%. De `md` para cima, `md:bg-[...]` traz o degradê antigo com os mesmos valores (0,95 em 30%, 0,6 em 42%, transparente em 50%). Copy, CTA, `handleCreateEvent` e FAQ não mudaram | `apps/web/src/app/(home)/components/Home.tsx` |

Os números do véu saem das medidas do `test/report.md`: a 375 px o hero vai de y=64 a y=748 e o parágrafo
termina em y=512, a 65,5% da altura. Em telas mais estreitas o texto quebra em mais linhas e desce um pouco
mais; estimei uns 68% a 320 px, sem medir. Por isso o véu fica em 0,85 ou mais até 70%.

O custo é visual: abaixo de 768 px a foto aparece bem menos. Atrás do texto ela fica com 5% a 15% de
intensidade, e só reaparece em degradê atrás dos botões, entre 70% e 82% da altura. Abaixo disso o cartão da
demonstração (`-mt-28`) cobre quase todo o resto. Isso é conta sobre as medidas do relatório; não abri o
navegador.

Os dois arquivos ganharam um comentário curto com o porquê: em `next.config.ts`, que o Googlebot recebe o
`noindex` por streaming no `<body>`; em `Home.tsx`, o comentário que já existia sobre o degradê passou a dizer
por que o véu vai mais longe no celular.

### Instrumentos

1. **CSS do build.** Um script `node` leu `apps/web/.next/static/chunks/869ce43973f8ea83.css`, gerado pelo
   `pnpm check` desta rodada. Fora de media query estão `linear-gradient(#fff 0%,#fffffff2 35%,#ffffffd9 70%,#0000 82%)`
   e o mesmo com `#1c1c1c`. Dentro de `@media (min-width:768px)` estão
   `linear-gradient(#fff 0%,#fffffff2 30%,#fff9 42%,#0000 50%)` e o mesmo com `#1c1c1c`: as paradas do `style`
   antigo. O minificador tirou o `to bottom`, que é a direção padrão, e passou as cores para hex (`f2` é 0,949,
   `d9` é 0,851, `99` é 0,6). As quatro regras saem com `!important`, porque o `globals.css` importa o Tailwind
   com `important`, e as de `md` vêm depois das de base no arquivo.
2. **Contraste no pior caso.** Script `node` com a fórmula de luminância relativa da WCAG, compondo o véu em
   sRGB sobre o pior pixel de foto possível (preto no tema claro, branco no escuro). Com véu de 0,85, o
   parágrafo (90% de opacidade) dá 9,59:1 no claro e 8,66:1 no escuro; o `h1` dá 12,16:1 e 10,24:1. Para
   comparar, o 0,6 de antes dava 3,83:1 ao parágrafo no escuro. É conta, não renderização: textura de foto
   atrapalha a leitura mesmo com razão alta.
3. **Smoke por `curl`**, descrito abaixo.

### Smoke

Um só: `next start -p 3000` sobre o build do `pnpm check`, com `NEXT_PUBLIC_API_URL=http://localhost:4000` e
a porta 4000 livre, então o layout do evento cai no fallback. Conferi a porta 3000 livre antes, encerrei o
processo com `kill` no fim e conferi a porta livre de novo. Cabeçalhos lidos com `curl -s -o /dev/null -D -`
(GET, não HEAD).

| Rota | User-agent | Status | `X-Robots-Tag` |
|------|------------|--------|----------------|
| `/evento/qualquer-slug?t=abc` | anônimo, Googlebot, `facebookexternalhit/1.1`, `WhatsApp/2.23.20.0` | 200 | `noindex, nofollow` |
| `/evento/qualquer-slug/fotos?t=abc` | anônimo | 200 | `noindex, nofollow` |
| `/evento` | anônimo | 404 | `noindex, nofollow` |
| `/`, `/entrar`, `/entrar?redirect=%2Fpainel`, `/cadastro`, `/entrar/magic` | anônimo | 200 | nenhum |
| `/painel/eventos` | anônimo | 307 para `/entrar?redirect=%2Fpainel%2Feventos` | nenhum |
| `/eventos-qualquer` (prefixo parecido) | anônimo | 404 | nenhum |
| `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/images/shared/qinstante.png` | anônimo | 200 | nenhum |

`<head>` de `/evento/qualquer-slug?t=abc`, extraído com script `node`:

| User-agent | `<title>` | `robots` | `og:title` | `og:description` | `og:image` | `og:url` / canonical |
|------------|-----------|----------|------------|------------------|------------|----------------------|
| `facebookexternalhit/1.1` | Evento \| Qinstante | `noindex, nofollow` | Evento \| Qinstante | Envie e veja as fotos do evento em tempo real no Qinstante. | logo (`/_next/static/media/qinstante.ea158c9f.png`) | nenhum |
| `WhatsApp/2.23.20.0` | igual ao de cima | igual | igual | igual | igual | nenhum |
| Googlebot | nenhum | nenhum | nenhum | nenhum | nenhum | nenhum |

Para os robôs de preview o `<head>` continua igual ao que o `/test` mediu sem API, e o cabeçalho repete a
diretiva que a meta tag do `<head>` já mandava para eles. Para o Googlebot o `<head>` segue vazio de
metadata, como o achado 1 descreve; o cabeçalho é o que cobre esse caso. Nome e capa de um evento real não
foram medidos nesta rodada (sem API nem banco).

### Validação

| Gate | Comando | Resultado |
|------|---------|-----------|
| Lint web | `pnpm --filter @qinstante/web lint` | 0 erros, os 2 avisos antigos (`paginationTable/index.tsx:57`, `useQueryParams.ts:274`). O `eslint src` não lê o `next.config.ts` |
| Typecheck web | `pnpm --filter @qinstante/web typecheck` | ok. O `tsconfig.json` inclui `**/*.ts`, então cobre o `next.config.ts`. Rodou antes do build, não em paralelo |
| Prettier | `prettier --check` nos dois arquivos | ok |
| Monorepo | `pnpm check` (sem `--force`) | exit 0. Lint, typecheck e test: 6 tarefas, 3 do cache; API com 34 suítes e 190 testes passando. Build: 3 tarefas, 1 do cache; a web teve cache miss, compilou e gerou 15 páginas estáticas, com `/evento/[slug]` e `/evento/[slug]/fotos` dinâmicas |

### A verificar no `/test`

- **Hero a 375 px, claro e escuro**: o parágrafo inteiro legível sobre o véu, a foto ainda visível atrás dos
  botões e nenhuma faixa marcada onde o véu termina. Repro: `agent-browser` a 375 px no build de produção,
  `getBoundingClientRect()` do `#inicio` e do `<p>` do hero, e conferir que o parágrafo termina antes de
  70% da altura do `#inicio`. Vale repetir a 320 px e a 360 px, onde a estimativa de uns 68% não foi medida.
- **Hero em 768 px e 1440 px, nos dois temas**: igual ao de antes. O CSS de `md` tem as mesmas paradas, mas
  ninguém olhou renderizado. Em 768 px o degradê antigo continua; não sei se o texto passa dos 50% da altura
  ali.
- **Cabeçalho nas rotas**: a tabela do smoke cobre o build local sem API. Com API e banco de pé, repetir o
  `curl -D -` em `/evento/<slug>?t=<id>` e `/fotos` e conferir nome e capa no `<head>` para
  `facebookexternalhit` e `WhatsApp`.
- **Depois do deploy**: inspeção de URL do Search Console num `/evento/<slug>`, que deve acusar o `noindex`, e
  o Sharing Debugger do Facebook mostrando nome e capa no preview.

### Decisões em aberto

- **Quanto de foto o hero mostra no celular.** Com o véu esticado, a foto quase some atrás do texto abaixo de
  768 px. Se isso pesar na conversão, as saídas são encurtar o parágrafo no mobile (mexe na copy, que é
  decisão de SEO) ou trocar o véu de página inteira por um fundo só atrás do bloco de texto. Nenhuma das duas
  foi feita.
- **Faixa de 768 px a 1023 px.** Ficou com o degradê antigo, porque é `md` e a instrução era não mexer no
  desktop. Se o `/test` achar o mesmo problema ali, a correção é mover o corte para `lg`.

## Segunda rodada de correção

Rodada de 2026-10-29, depois do reteste que deixou `test = blocked` (seção "Reteste (rodada de correção,
2026-10-29)" do `test/report.md`). O usuário decidiu duas coisas: corrigir agora o botão "Ver como funciona", que
o cartão `#demonstracao` cobre no celular, e esticar o véu do hero também de 768 px para cima, aceitando que o
desktop mude um pouco. Só mudou `apps/web/src/app/(home)/components/Home.tsx`. A primeira rodada já estava
commitada (`1fa0b57` e `d3f7afc`); nada novo foi commitado e nenhuma branch foi criada.

### Blueprint → arquivos

| Decisão | O que mudou | Arquivo |
|---------|-------------|---------|
| Botão coberto | O conteúdo do hero passou de `pb-20` (80 px) para `pb-32 sm:pb-40` (128 px abaixo de 640 px, 160 px a partir dele). O cartão sobe 112 px (`-mt-28`) e 144 px a partir de `sm` (`sm:-mt-36`), então sobram 16 px entre o fundo do segundo botão e o topo do cartão em qualquer largura, mesmo quando o texto empurra o hero além do `min-h`. O `#demonstracao` não mudou | `Home.tsx:115-117` |
| Véu de 768 px para cima | A classe `md:` dos dois véus (claro e escuro) passou de 0,95 em 30%, 0,6 em 42% e transparente em 50% para 0,95 em 30%, 0,85 em 55% e transparente em 68%. O véu abaixo de 768 px não mudou | `Home.tsx:107-112` |

Copy, `handleCreateEvent`, os botões e o FAQ não mudaram. O comentário do véu foi reescrito sem números de
altura, e o comentário novo acima do conteúdo diz por que o `pb` depende do quanto o cartão sobe: as duas
classes estão em elementos diferentes e nada no código as liga.

### Instrumentos

1. **CSS do build.** Um script `node` leu `apps/web/.next/static/chunks/81e871697a032ea0.css`, do `pnpm check`
   desta rodada:
   - base: `linear-gradient(#fff 0%,#fffffff2 35%,#ffffffd9 70%,#0000 82%)` e o mesmo com `#1c1c1c`, igual à
     rodada anterior;
   - `@media (min-width:768px)`: `linear-gradient(#fff 0%,#fffffff2 30%,#ffffffd9 55%,#0000 68%)` e o mesmo com
     `#1c1c1c` (`d9` é 0,851);
   - `.pb-32` na base e `.sm\:pb-40` em `@media (min-width:640px)`, com `--spacing:.25rem`, o que dá 128 px e
     160 px; `.-mt-28` e `.sm\:-mt-36` continuam 112 px e 144 px;
   - nas duas famílias a regra da media query vem depois da de base no arquivo, e todas saem com `!important`.

   O HTML pré-renderizado da home (`apps/web/.next/server/app/index.html`) tem `pb-32 sm:pb-40`.
2. **Geometria.** Script `node` que aplica as classes novas às medidas do reteste. Fórmula: o hero tem
   `max(min-h, fundo do 2º botão + pb)` de altura, o cartão começa na altura do hero menos o quanto ele sobe, e o véu sai da
   interpolação linear entre as paradas. As medidas de entrada são do `test/report.md`. O fundo do botão a
   414 px (564 px) saiu da cobertura de 16 px que o QA mediu. No desktop, o fundo do botão (434 px) é estimativa:
   fim do `<p>` medido (336 px) mais o `py-8`, o `gap-4`, o `mt-2` e os 42 px do botão medidos no celular.

   | Largura | Hero (antes → agora) | Fim do `<p>` | Véu no fim do `<p>` | Botão ↔ cartão | Véu < 0,5 até o cartão | Sem véu até o cartão |
   |---------|----------------------|--------------|---------------------|----------------|------------------------|----------------------|
   | 320 px | 780 → 828 px | 65,7% | 0,862 | 16 px livres (antes 32 px cobertos) | 95 px | 37 px |
   | 360 e 375 px | 684 → 732 px | 61,2% | 0,875 | 16 px livres (antes 32 px cobertos) | 71 px | 20 px |
   | 414 px | 660 → 692 px | 59,0% | 0,882 | 16 px livres (antes 16 px cobertos) | 61 px | 13 px |
   | 768 a 1535 px | 660 px (sem mudança) | 50,9% | 0,866 (antes 0) | 82 px livres (estimativa) | 118 px, de 398 a 516 px | 67 px, de 449 a 516 px |
   | 1536 a 1999 px (`2xl`) | 800 px | 42,0% | 0,902 (antes 0,6) | 222 px livres (estimativa) | 173 px | 112 px |
   | 2000 px ou mais (`3xl`) | 1000 px | 33,6% | 0,936 | 422 px livres (estimativa) | 252 px | 176 px |

   No desktop, o topo da última linha do parágrafo (44,7% da altura) fica sob véu de 0,891, contra 0,27 antes.
   Os botões ficam entre 392 e 434 px, onde o véu cai de 0,56 para 0,14. A partir de uns 1060 px de largura, a
   foto também aparece sem véu dos dois lados do cartão (`max-w-5xl`), de 449 px até o fim do hero.
3. **Contraste no pior caso**, o mesmo script `node` da rodada anterior (WCAG, véu composto em sRGB sobre o
   pior pixel de foto). Com véu de 0,85, o parágrafo dá 9,59:1 no claro e 8,66:1 no escuro, e o `h1`, 12,16:1 e
   10,24:1. Todo ponto do texto no desktop fica com véu de 0,866 ou mais, então o piso continua esse. É conta,
   não renderização.

**De 640 a 767 px**, faixa que o QA não mediu, só há estimativa. O `h1` (`text-4xl`) deve quebrar em 2 ou 3
linhas e o parágrafo em 4: em 382 px de largura o QA mediu 4 e 6 linhas, e em 672 px com `text-5xl`, 3 e 4.
Com isso o `<p>` termina entre 268 e 308 px, de 41% a 47% da altura. Os botões quebram em duas linhas até uns
660 px de largura, então o fundo do segundo botão fica entre 366 e 464 px e o hero continua com 660 px (o
conteúdo mais o `pb` de 160 px não passa de 624 px). O cartão começa em 516 px, entre 52 e 150 px abaixo do
botão. O véu nessa faixa é o do celular: vale de 0,92 a 0,93 no fim do `<p>`, cai abaixo de 0,5 em 495 px e
não chega a ficar transparente antes do cartão. A foto quase não aparece ali, só nas margens de 16 px dos
lados do cartão. Nada disso foi medido.

Sem smoke de servidor nesta rodada: a mudança é só de classe, e o CSS e o HTML do build bastaram como
instrumento. A porta 3000 ficou livre o tempo todo.

### Validação

| Gate | Comando | Resultado |
|------|---------|-----------|
| Lint web | `pnpm --filter @qinstante/web lint` | 0 erros, os 2 avisos antigos |
| Typecheck web | `pnpm --filter @qinstante/web typecheck` | ok, rodado antes do build |
| Prettier | `prettier --check` em `Home.tsx` | ok |
| Monorepo | `pnpm check` (sem `--force`) | exit 0. Lint, typecheck e test: 6 tarefas, 3 do cache; API com 34 suítes e 190 testes. Build: 3 tarefas, 1 do cache; web com cache miss, 15 páginas estáticas |

### A verificar no `/test`

Nada abaixo foi medido no navegador. O QA mede de novo a 320, 360, 375, 414, 640, 768, 1024 e 1440 px, nos
dois temas.

- **Botão "Ver como funciona" inteiro tocável** em todas as larguras. Repro: `elementFromPoint` no centro e nos
  quatro cantos do botão devolve o próprio botão; `#demonstracao.getBoundingClientRect().top` menos o `bottom`
  do botão dá 16 px ou mais. O previsto está na tabela acima: 16 px no celular, de 52 a 150 px de 640 a 767 px
  e uns 82 px no desktop.
- **Altura do hero.** Previsto: 828, 732, 732 e 692 px a 320, 360, 375 e 414 px; 660 px de 640 a 1535 px,
  sem mudança. Se der outra coisa no desktop, o `sm:pb-40` está mexendo onde não devia.
- **Parágrafo legível de 768 px para cima**, nos dois temas: fim do `<p>` sob véu de 0,85 ou mais e o
  contraste da última linha acima de 4,5:1, com o mesmo método de canvas do reteste. Previsto: véu de 0,866 no
  fim do `<p>`.
- **Foto ainda visível abaixo do texto e dos botões no desktop**: medir a faixa entre 68% da altura do hero e
  o topo do cartão (previsto: 67 px no centro de 768 a 1535 px) e olhar o print nos dois temas. Os rostos do
  casal ficam atrás do véu de 0,85 a 0,9 de propósito.
- **Faixa de 640 a 767 px**: botão livre, parágrafo legível e quanto da foto aparece. É a faixa com menos foto
  pela conta (veja a decisão em aberto abaixo).
- **Celular de 320 a 414 px**: o parágrafo continua legível. O hero cresceu 48 px no celular (32 px a 414 px), e
  isso só aumenta a folga do véu, porque o texto passou a terminar mais acima em porcentagem.

### Decisões em aberto

- **Pouca foto de 640 a 767 px.** Nessa faixa vale o véu do celular, que só fica transparente em 82% da
  altura, abaixo do topo do cartão (78%). Pela conta, a foto só aparece nas margens laterais do cartão. Se o
  `/test` confirmar e isso incomodar, trocar `md:` por `sm:` nos dois véus resolve: o texto termina entre 41% e
  47% da altura ali, abaixo dos 55% em que o véu do desktop ainda vale 0,85. Não fiz porque a decisão do
  usuário foi sobre a faixa de 768 px para cima.
- **Rostos do casal no desktop.** Com o texto atual, a última linha do parágrafo cai em cima dos rostos de 768
  a 1535 px. Para o texto ficar legível, o véu de 0,85 a 0,9 lava os rostos. A outra saída, encurtar o
  parágrafo no desktop, mexe na copy, que é decisão de SEO.
