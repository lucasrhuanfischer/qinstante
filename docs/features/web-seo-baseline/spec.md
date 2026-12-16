---
id: web-seo-baseline
title: SEO base da web (indexação, metadata e dados estruturados)
status: done
value: médio
effort: P
audience: organizador
area: [apps/web]
source: user
depends_on: []
contends_on: [apps/web/src/app/(home)/components/Home.tsx, apps/web/src/shared/seo/metadata.ts, apps/web/src/app/(painel)/(public)/entrar/layout.tsx]
feature: web-seo-baseline
created: 2026-10-22
updated: 2026-12-15
---


> **Separação em 2026-10-29:** a pedido do usuário, o SEO saiu da branch do trial e segue sozinho na branch `web/feat/seo-baseline`, criada a partir da `main` com só o que não depende do trial (SEO, hardening da API `2990c49`, ajustes de UI `b371bb2`, posse no delete de memória, memórias apagadas fora das listas, mensagem de erro de rede em pt-BR, 401 em rota pública, compose com `name: qinstante`) e a correção do Polaroid. O trial continua em `api/feat/trial-event-and-passwordless-auth` e não vai junto neste merge.

# SEO base da web (indexação, metadata e dados estruturados)

> **Spec retroativa, corte construído, fora da `main`.** O corte inteiro passou por `/analyze`, `/develop`,
> `/review` e `/test` na branch `api/feat/trial-event-and-passwordless-auth`, a mesma da feature
> `trial-event-and-passwordless-auth`. Em 2026-10-29 a branch estava 71 commits à frente da `main`
> (`239008f`) e não tinha sido pushada, então a spec continua `in-progress` até o merge. A auditoria de
> 2026-10-29 trocou a regra do `og:url` do evento pela decisão DS1 e registrou as correções que o `/test`
> pediu (ver [Decisões do pipeline](#decisões-do-pipeline-deriva-aceita)).

## Problema

O visitante que procura "Qinstante" no Google (por exemplo, alguém que viu o QR code numa festa) precisa
cair na home, e a home precisa aparecer para buscas de fotos de casamento e eventos. Na `main`, a base
técnica para isso estava quebrada: o sitemap listava `/api` e nenhuma página útil, o título da home saía
"QInstante | QInstante", OG e canonical podiam sair com URL relativa, o manifest e os ícones redirecionavam
o visitante anônimo (e o robô) para a tela de login, e as páginas de evento, que são privadas, não tinham
`noindex`. Sem correção, o Google recebe sinais errados sobre o que indexar, e o link de um evento
compartilhado pode mostrar o preview errado.

## O que já existe no repo

Na `main` (`239008f`):

- `apps/web/src/app/sitemap.ts` — varre as pastas de `src/app` e emite só `/` e `/api`.
- `apps/web/src/app/robots.ts:8-11` — libera tudo, sem `disallow`.
- `apps/web/src/shared/seo/metadata.ts:43-54` — título sempre `<título> | QInstante`; `metadataBase` fica
  `undefined` sem variável de ambiente; a página do evento não emite `og:url`.
- `apps/web/src/proxy.ts:91` — o matcher não exclui `/manifest.webmanifest` nem `/images/*`, e o visitante
  anônimo é redirecionado para `/entrar`.
- `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx` — sem `noindex`, e uma falha da API derruba
  a metadata inteira.
- `apps/web/src/app/(home)/components/Home.tsx` — dois `h1`, hero como imagem de fundo em CSS, alt
  "Mockup iOS"/"Mockup Desktop", e-mail de contato `Qinstante@teste.com`, FAQ no `Collapse` do antd.
- Nenhum dado estruturado, nenhum manifest. `git grep` na `main` por `faqItems` e `X-Robots-Tag` não
  encontra nada.

Na branch `api/feat/trial-event-and-passwordless-auth`, conferido no código em 2026-10-29:

- `apps/web/src/app/sitemap.ts:21-22,29` — só `/`, `/entrar` e `/cadastro`, com URL absoluta.
- `apps/web/src/app/robots.ts:14-17` — bloqueia `/painel` e `/api`; sitemap e `host` absolutos.
- `apps/web/src/shared/seo/metadata.ts:53` — URL base com fallback fixo para `https://qinstante.com.br`.
- `apps/web/src/shared/seo/metadata.ts:34-40,86-89` — `path` vira `og:url` sempre e canonical só em página
  indexável; `noindex` tira a página do índice. O padrão é `index, follow`.
- `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx:24-31` — `noindex, nofollow` mesmo com a API
  fora do ar, nome e capa do evento no preview, e nenhum `og:url` (DS1).
- `apps/web/next.config.ts:33-39` — cabeçalho `X-Robots-Tag: noindex, nofollow` em `/evento/:path*`.
- `apps/web/src/proxy.ts:85-94` — manifest e `/images/` fora do matcher.
- `apps/web/src/shared/seo/structuredData.ts:16,33,42` e `apps/web/src/app/layout.tsx:63` — `Organization`
  e `WebSite` em todas as páginas; `SoftwareApplication` (sem `offers`) na home.
- `apps/web/src/app/(home)/components/Faq/faqItems.ts:3` — fonte única do FAQ, consumida pela tela
  (`Faq/index.tsx:2`, `<details>` com as cinco respostas no HTML) e pelo `FAQPage` (`(home)/page.tsx:19`).
- `apps/web/src/app/(home)/page.tsx:11-13` — description com os termos e canonical `/`.
- `apps/web/src/app/(painel)/(public)/entrar/layout.tsx:5-7` e `cadastro/layout.tsx` — canonical e
  descrição próprios; `entrar/magic/layout.tsx:5-6` — `noindex`.
- `apps/web/src/app/(home)/components/Home.tsx:102,115` — hero com `next/image` e `priority`, um só `h1`;
  `:109-113` — véus do hero ajustados no celular e a partir de 768 px, e espaço abaixo dos botões
  (`pb-32 sm:pb-40`).
- `apps/web/src/app/manifest.ts:12,18,24` — `theme_color` igual ao do site, ícones de 192 e 512 px.
- `apps/web/CLAUDE.md:15-16,101` e `docs/feature-analysis-guide.md:186` — regra de indexação de `/entrar`,
  `/cadastro` e `/entrar/magic` e as peças de SEO.

Medido pelo `/test` em 2026-10-29: 19 de 20 critérios passaram, Lighthouse SEO mobile da home 100, os quatro
blocos JSON-LD sem erro no Schema Markup Validator
([`report.md`](test/report.md)).

**Lacuna:** nenhuma no corte. Falta o merge na `main` e as verificações que só existem depois do deploy.

## Evidência

- **Relato do usuário** (`source: user`): quer documentar no fluxo de specs as melhorias de SEO já feitas
  na branch, com o objetivo de ranquear a marca Qinstante e termos de casamento e eventos. Na entrevista de
  2026-10-22 ele decidiu o corte (entregue mais as correções pequenas), manter `FAQPage` e
  `SoftwareApplication` com fonte única, manter `/entrar` e `/cadastro` indexáveis, manter os itens sem
  efeito de ranking como higiene e o critério de sucesso. Em 2026-10-29 decidiu o `og:url` do evento (DS1).
- **Uso/negócio:** não há dado de tráfego orgânico nem Search Console configurado no código. O efeito
  esperado é a busca pela marca levar à home e o link de evento compartilhado mostrar o evento certo. Não há
  efeito medido em receita.
- **Provedor:** nota [`research/seo-platform-requirements.md`](../../../specs/research/seo-platform-requirements.md),
  com fontes do Google Search Central, Meta, Vercel e Lighthouse:
  - o rich result de FAQ não aparece no Google desde 2026-05-07, então o `FAQPage` não rende resultado
    visível no Google;
  - o `SoftwareApplication` sem preço e sem avaliação não é elegível a rich result;
  - o Facebook trata o `og:url` como canônico e busca o preview nele;
  - o preview da Vercel sai com `X-Robots-Tag: noindex`;
  - meta `keywords` não tem efeito no Google, e `host` não é campo aceito no robots.txt;
  - o Chrome pede ícones de 192 e 512 px no manifest.
- **A pesquisar:** se o WhatsApp segue o `og:url`; se outros buscadores e assistentes de IA usam
  `FAQPage`; volume de busca em pt-BR dos termos da home (fica para uma spec de conteúdo).

## Proposta — corte de MVP

> **Entregue em 2026-10-29** pela PR #7 (merge `2cb46b4`, `CI ok` e deploy da API verdes). Conferido na `main`
> `fa0d3ed` em 2026-12-15: `apps/web/src/app/{sitemap,robots,manifest}.ts`, `X-Robots-Tag` em
> `next.config.ts:38`, FAQ com fonte única em `(home)/components/Faq/faqItems.ts`, JSON-LD em
> `src/shared/seo/structuredData.ts`, `pb-32 sm:pb-40` no hero (`Home.tsx:85`) e a regra de indexação no
> `apps/web/CLAUDE.md:101-103`.
>
> **Deriva:** o item do `noindex` em `/entrar/magic` não está na `main`, porque a rota do magic link só existe
> na branch do trial. O SEO saiu da branch do trial antes do merge, e o item segue com
> `trial-event-and-passwordless-auth`.

Tudo na `main` desde a PR #7, menos o `noindex` do magic link (ver a deriva acima):

- [x] O sitemap lista só páginas públicas indexáveis, com URL absoluta.
- [x] O robots.txt bloqueia o painel e a API, aponta o sitemap e deixa as páginas de evento rastreáveis.
- [x] Toda página sai com URL base absoluta, título sem a marca repetida e `index, follow` por padrão; a
      home tem canonical.
- [x] A página de evento sai com `noindex, nofollow` mesmo com a API fora do ar, no HTML e no cabeçalho
      `X-Robots-Tag`, e o preview mostra nome e capa do evento.
- [x] O visitante anônimo e o robô recebem o manifest e as imagens sem redirecionamento para o login.
- [x] Todas as páginas têm `Organization` e `WebSite` em JSON-LD; a home tem também `SoftwareApplication` e
      `FAQPage`.
- [x] A home tem um só `h1` com os termos, título com os termos, hero otimizado como LCP, alt em pt-BR,
      marca "Qinstante" e e-mail real.
- [x] Manifest com nome, descrição, cores e ícone; `keywords` na metadata e `host` no robots.txt.
- [x] O FAQ tem uma única fonte, que alimenta a tela e o JSON-LD, e as cinco respostas estão no HTML
      inicial da home.
- [x] O `og:url` de cada página pública aponta para ela mesma. A página de evento não emite `og:url` (DS1).
- [x] `/entrar` e `/cadastro` têm canonical e descrição próprios.
- [x] A description da home cita os termos de busca (casamento, fotos dos convidados, QR code).
- [ ] O fluxo de magic link (`/entrar/magic`) sai com `noindex`. Segue com o trial.
- [x] O manifest usa a mesma cor de tema do site e tem também um ícone de 192 px.
- [x] `apps/web/CLAUDE.md` descreve a regra de indexação de `/entrar` e `/cadastro` e as peças de SEO.

### Decisões do pipeline (deriva aceita)

| tema | a spec pedia | o código faz | origem |
|------|--------------|--------------|--------|
| `og:url` do evento | `og:url` = URL do evento sem o token | a página de evento não emite `og:url`, como na `main`. O Facebook usa a URL compartilhada, com o `?t=`, e o clique abre o evento. O preview continua com nome e capa. Com `og:url` sem token, quem clicasse no post sem o cookie do evento poderia perder o acesso; o comportamento do clique não foi confirmado | DS1, opção (a), decidida pelo usuário em 2026-10-29 |
| `noindex` do evento | meta robots | meta robots **e** cabeçalho `X-Robots-Tag: noindex, nofollow` em `/evento/:path*`. Em rota dinâmica, o Next 16 manda a metadata no `<head>` só para robôs de preview e Bingbot; o Googlebot recebia o `noindex` por streaming no `<body>` | achado 🟡 1 do `/test`, corrigido em `1fa0b57` |
| hero da home | não previsto | o texto mais longo do hero (`5ff1af7`) deixava o parágrafo sobre a foto sem véu no celular e o cartão da demonstração cobria "Ver como funciona". Os véus foram esticados (celular e a partir de 768 px) e o espaço abaixo dos botões passou a `pb-32 sm:pb-40` | achados do `/test`, corrigidos em `d3f7afc` e `8edbcfa` |

### Regras de negócio

- Página de evento nunca é indexada (meta robots e cabeçalho). O preview do link mostra nome e capa do
  evento, e a página não emite `og:url`, para o link compartilhado manter o token de acesso.
- `/painel` e `/api` ficam fora do rastreamento. `/entrar` e `/cadastro` são indexáveis e ficam no
  sitemap, com canonical próprio. O fluxo de magic link nunca é indexado.
- Os dados estruturados só descrevem o que está visível no HTML da página. O FAQ tem uma única fonte de
  texto.
- O `SoftwareApplication` fica sem `offers` enquanto não houver preço público.
- A marca é grafada "Qinstante"; URLs, e-mails e perfis continuam em minúsculas.
- Meta `keywords`, `host` no robots.txt e o manifest ficam como higiene. A spec não promete efeito deles no
  ranqueamento.

### Fora do corte

- Imagem OG dedicada de 1200x630. O preview usa o logo quadrado de 512 px e a capa do evento, os dois
  declarados como 1200x630 (`metadata.ts:108-109,129-130`). Precisa de arte; correção pontual no backlog.
- Uma só origem para a URL base do site. Ela é calculada em quatro lugares com fallbacks diferentes
  (`metadata.ts:53`, `sitemap.ts`, `robots.ts`, `structuredData.ts`); o `docs/PRE-PRODUCTION.md` §7
  resolve sem código.
- Ícone `maskable` no manifest.
- CTA do hero e TrialWizard: pertencem à feature `trial-event-and-passwordless-auth`.
- Blog e conteúdo, landing por termo de busca, `llms.txt`, OG gerada por evento, eventos públicos
  indexáveis por escolha do organizador.
- `lastmod` real no sitemap.
- Configuração do Search Console e do domínio (`docs/PRE-PRODUCTION.md` §7).
- Correções pontuais registradas no [`BACKLOG.md`](../../../specs/BACKLOG.md#achados-correções-pontuais-não-specs): chunk
  de 810 KB com o barrel do antd na home, duas meta robots em `/_not-found`, aviso de hidratação do
  `<details>` do FAQ, id aleatório do `InstagramEmbed`, e as duas decisões visuais do hero que o usuário
  aceitou como estão (pouca foto de 640 a 767 px e véu sobre os rostos no desktop).

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | N/A |
| `apps/web` | `(home)`: FAQ com fonte única, description, `h1`, hero. `(painel)` público: metadata de `/entrar`, `/cadastro` e do magic link. `(event)`: `noindex` e preview. Helper de metadata, sitemap, robots, manifest, `next.config.ts` (cabeçalho), `proxy.ts` (matcher). `apps/web/CLAUDE.md`. |
| Contrato API ↔ Web | nenhum |
| Infra/env | Nenhuma variável nova, custo zero. Pendências de console em `docs/PRE-PRODUCTION.md` §7: propriedade `qinstante.com.br` verificada no Search Console por DNS TXT e sitemap enviado; domínio canônico sem www na Vercel, com o www redirecionando; `NEXT_PUBLIC_APP_URL` em Production igual ao domínio canônico. |

## Riscos e trade-offs

- **FAQ e o trial.** O FAQ diz que o QR code chega "após a confirmação do pagamento" e que o pagamento é só
  por cartão de crédito. Com o trial gratuito ligado, esse texto fica falso na tela e no JSON-LD ao mesmo
  tempo. A revisão do `faqItems.ts` é caixa do `docs/PRE-PRODUCTION.md` §5, antes de ligar a flag do trial.
- **Medição no lugar errado.** No preview da Vercel, o `X-Robots-Tag: noindex` derruba o Lighthouse SEO.
  A medição precisa ser num build de produção local ou no domínio de produção.
- **Dados estruturados sem rich result.** O `FAQPage` não gera mais nada visível no Google, e o
  `SoftwareApplication` aparece como não elegível no Rich Results Test. O custo de manter é baixo, com o
  texto numa única fonte.
- **URL base em quatro lugares.** Se `NEXT_PUBLIC_APP_URL` faltar em Production e o domínio de produção da
  Vercel for diferente de `https://qinstante.com.br`, canonical e sitemap divergem. Configurar a variável
  elimina o risco sem código.
- **Preview no WhatsApp.** Sem `og:url` no evento, o WhatsApp e o Facebook usam a URL compartilhada. Nenhum
  dos dois foi conferido com um post real.
- **Peso da home.** Um chunk de 810 KB sem compressão, com partes do antd que a home não usa, é carregado
  por `/`, `/entrar`, `/cadastro` e pelo painel. Não afeta o Lighthouse SEO, mas pesa no LCP do celular.
- **Métrica de negócio depende de console.** As metas do Search Console só podem ser verificadas depois do
  deploy e com acesso à propriedade (🔒).

## Sinais de pronto

Medidos localmente pelo `/test` em 2026-10-29, num build de produção:

- Os quatro blocos JSON-LD passam sem erro e sem aviso no Schema Markup Validator. O Rich Results Test ficou
  sem medição: exige login numa conta Google.
- As cinco respostas do FAQ estão no HTML inicial da home, com texto idêntico ao do JSON-LD.
- Lighthouse SEO de 100 na home em mobile.
- Sem sessão, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/favicon.ico` e as imagens de
  `/images/` respondem 200, sem redirecionamento.
- `/evento/<slug>` sai com `noindex` no HTML e no cabeçalho `X-Robots-Tag`, sem `og:url`, com nome e capa
  do evento no preview. `/entrar/magic` sai com `noindex`. `/entrar` e `/cadastro` têm canonical próprio.
- "Ver como funciona" fica tocável de 320 a 1440 px, e o parágrafo do hero passa de 10:1 de contraste no
  pior ponto, de 320 a 1920 px.

Depois do deploy (🔒):

- O Search Console processa o sitemap sem erro, e a home aparece indexada.
- A inspeção de URL de uma página de evento mostra o `noindex`.
- A home fica na 1ª posição para "qinstante" em até 60 dias.
- As impressões em termos sem a marca são acompanhadas, sem meta numérica até existir base de comparação.
- O Sharing Debugger do Facebook mostra o preview do evento, e não o da home, para um link de evento, e o
  clique no post abre o evento.

## Perguntas em aberto

- ~~Quem revisa o texto do FAQ quando o trial entrar na `main`?~~ Decidido: caixa no
  `docs/PRE-PRODUCTION.md` §5, antes de ligar a flag do trial.
- ~~Ajustar `docs/feature-analysis-guide.md`?~~ Feito na branch (`:186`).
- ~~Domínio canônico com ou sem www?~~ Decidido em 2026-10-22: sem www. Configurar na Vercel é o
  `docs/PRE-PRODUCTION.md` §7.
- `SoftwareApplication` com `offers.price` igual a `0` por causa do trial? — **recomendação:** não. O
  produto é pago e o trial é limitado; o preço entra quando houver página de preços pública.
