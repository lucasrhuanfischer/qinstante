---
topic: seo-platform-requirements
question: O que Google, Meta, Vercel e Lighthouse exigem hoje para os dados estruturados, o preview de compartilhamento e a medição de SEO que a home e as páginas de evento do Qinstante usam?
lens: interno
panel: []
collected: 2026-10-22
revalidate_after: 2027-04-22
confidence: alta
---

# Requisitos de plataforma para o SEO base da web

## Resposta curta

O Google deixou de mostrar o rich result de FAQ em 7 de maio de 2026 e removeu a documentação em junho. O
`FAQPage` do Qinstante não gera mais nada visível no Google; se for mantido, é por organização do conteúdo e
por outros consumidores, cujo efeito não foi confirmado. O `SoftwareApplication` só é elegível a rich result
com `offers.price` e com `aggregateRating` ou `review`, e o Qinstante não tem nenhum dos dois. O Facebook trata
o `og:url` como a URL canônica do link e busca o preview nela, então um `og:url` apontando para a home faz
todo link de evento virar a home. O Lighthouse SEO tem 10 auditorias automáticas; nota 95 ou mais exige, na
prática, que todas passem, e o preview da Vercel sai com `noindex`, o que derruba a nota.

## Prevalência

Não se aplica. A pergunta é sobre requisitos de plataforma, não sobre o que os concorrentes fazem. Nenhum
painel de concorrentes foi montado.

## O que as plataformas exigem (mínimo)

### Google: dados estruturados

- **FAQ.** Entrada de 8 de maio de 2026 no registro de atualizações do Search Central: "This feature will no
  longer appear in Google Search starting May 7, 2026." Em 15 de junho de 2026 a documentação foi removida:
  "The FAQ rich result feature is no longer shown in Google Search results." A página de ajuda do Rich
  Results Test não lista mais FAQ entre os tipos testados (Organization e Software app continuam na lista).
- **Conteúdo visível.** As diretrizes gerais valem para qualquer tipo: "Don't mark up content that is not
  visible to readers of the page" e "Your structured data must be a true representation of the page
  content." Resposta de FAQ que não está no HTML entregue ao robô viola a primeira regra.
- **SoftwareApplication.** Propriedades obrigatórias para o rich result: `name`, `offers.price` e
  `aggregateRating` ou `review`. "If the app is available without payment, set `offers.price` to `0`."
  Recomendadas: `applicationCategory` e `operatingSystem`. Página atualizada em 8 de setembro de 2026.
- **Organization.** Não há propriedade obrigatória. O logo precisa ter pelo menos 112x112 px e uma URL
  rastreável e indexável. O Google recomenda colocar o bloco na home ou numa página "sobre".
- **WebSite (nome do site).** Obrigatórios `name` e `url`, com `url` igual à home canônica do domínio. O
  bloco precisa estar na home (raiz do domínio).
- **Validação.** O Rich Results Test mostra o que vira rich result no Google. Para validar schema.org em
  geral, sem os avisos específicos do Google, a própria documentação aponta o Schema Markup Validator
  (`validator.schema.org`).

### Google: rastreamento e indexação

- **Meta keywords.** "The meta-keyword tag is not used by Google Search, and it has no effect on indexing and
  ranking at all."
- **robots.txt.** O Google aceita `user-agent`, `allow`, `disallow` e `sitemap`; "other fields such as
  `crawl-delay` aren't supported". `host` não está na lista.
- **Sitemap.** "Google ignores `<priority>` and `<changefreq>` values." O `<lastmod>` só é usado se for
  "consistently and verifiably" preciso. Enviar sitemap "is merely a hint".
- **Canonical.** `rel="canonical"` é "a strong signal" de qual URL deve ser a canônica.
- **Search Console.** Uma propriedade de domínio é verificada por registro DNS TXT e cobre http/https e
  www/sem www. O sitemap pode ser enviado pelo relatório Sitemaps ou pela linha `Sitemap:` do robots.txt.

### Meta (Facebook): preview de compartilhamento

- `og:url` é "The canonical URL for your page", sem parâmetros de sessão ou de identificação do usuário.
- "All links that specify the same canonical URL are treated as the same resource by Facebook's link sharing
  infrastructure for the purpose of metrics and metadata." O crawler segue o `og:url` e pega os dados de
  preview do link final.
- Sem `og:url`, a URL da própria página é tratada como canônica.

### Vercel

- "Vercel adds an `X-Robots-Tag: noindex` HTTP response header to every Preview Deployment automatically."
  A exceção é domínio próprio associado a uma branch que não é de produção.

### Lighthouse (SEO)

- Na versão 13.5.0 (branch `main` do repositório), a categoria SEO tem 10 auditorias automáticas:
  `is-crawlable` (peso 93/23, cerca de 4), `document-title`, `meta-description`, `http-status-code`,
  `link-text`, `crawlable-anchors`, `robots-txt`, `image-alt`, `hreflang` e `canonical` (peso 1 cada).
  `structured-data` é manual, com peso 0.
- Conta: uma auditoria de peso 1 falhando deixa a nota em cerca de 92. Nota 95 ou mais exige todas passando.
  Uma página com `noindex` falha `is-crawlable` e cai para perto de 69.
- O Lighthouse não valida JSON-LD. A validação fica com as ferramentas do Google e do schema.org.

### Chrome: instalação de PWA

- O manifest precisa de um ícone de 192 px e um de 512 px, `short_name` ou `name`, `start_url` e `display`
  em `fullscreen`, `standalone`, `minimal-ui` ou `window-controls-overlay` (web.dev, atualizado em
  2024-09-19).

## O que é opcional

- `alternateName` no `WebSite`, para variações do nome do site.
- Ícone `maskable` no manifest. A lista de critérios de instalação do Chrome não pede.

## Obrigações e requisitos externos

Nenhuma obrigação legal. Tudo acima é requisito de plataforma (nível 2 da hierarquia de fontes).

## Armadilhas conhecidas

- Medir o Lighthouse SEO num preview da Vercel dá nota baixa por causa do `X-Robots-Tag: noindex`. A medição
  precisa ser feita num build de produção local ou no domínio de produção.
- O antd `Collapse` não renderiza o conteúdo de painel fechado. Com o FAQ em accordion, as respostas
  fechadas não chegam ao HTML, e o `FAQPage` passa a descrever conteúdo invisível. A biblioteca está em
  `node_modules/.pnpm/rc-collapse@3.9.0_*/node_modules/rc-collapse/es/PanelContent.js:24-25` (lido em
  2026-10-22).
- Um `og:url` padrão igual à home, em página que não é a home, junta no Facebook o link compartilhado com a
  home, e o preview mostra os dados da home.
- O Rich Results Test acusa o `SoftwareApplication` sem preço e sem avaliação como não elegível. Isso é
  esperado e não quebra os outros blocos.

## Não confirmado

- Se o WhatsApp segue o `og:url` como o Facebook. Não há documentação oficial do WhatsApp sobre isso.
- Se Bing, ChatGPT, Perplexity ou outros buscadores usam `FAQPage` para ranquear ou citar. Nenhuma fonte
  primária consultada afirma isso.
- Volume de busca em pt-BR para termos como "álbum colaborativo casamento" ou "fotos dos convidados QR
  code". Exige ferramenta paga ou conta no Google Ads. Fica para uma spec de conteúdo.

## Custo para o Qinstante

Zero. Metadata, sitemap, robots, manifest e JSON-LD são gerados pela própria Web na Vercel, sem serviço novo
e sem variável de ambiente nova. Search Console é gratuito; o custo é uma entrada DNS TXT.

## Fontes

- https://developers.google.com/search/updates — entradas de 2026-05-08 (descontinuação do rich result de FAQ) e 2026-06-15 (remoção da documentação) (acessado em 2026-10-22)
- https://support.google.com/webmasters/answer/7445569 — tipos testados pelo Rich Results Test; FAQ fora da lista (acessado em 2026-10-22)
- https://developers.google.com/search/docs/appearance/structured-data/sd-policies — conteúdo visível e representação fiel (atualizado em 2026-07-10; acessado em 2026-10-22)
- https://developers.google.com/search/docs/appearance/structured-data/software-app — propriedades obrigatórias de SoftwareApplication (atualizado em 2026-09-08; acessado em 2026-10-22)
- https://developers.google.com/search/docs/appearance/structured-data/organization — Organization e logo (atualizado em 2026-09-08; acessado em 2026-10-22)
- https://developers.google.com/search/docs/appearance/site-names — WebSite e nome do site (atualizado em 2025-12-10; acessado em 2026-10-22)
- https://developers.google.com/search/docs/appearance/structured-data — Rich Results Test e Schema Markup Validator (acessado em 2026-10-22)
- https://developers.google.com/search/docs/crawling-indexing/special-tags — meta keywords sem efeito (atualizado em 2025-12-10; acessado em 2026-10-22)
- https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt — campos aceitos no robots.txt (atualizado em 2026-08-31; acessado em 2026-10-22)
- https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap — lastmod, priority, changefreq e envio do sitemap (atualizado em 2026-07-08; acessado em 2026-10-22)
- https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls — canonical como sinal forte (atualizado em 2026-07-10; acessado em 2026-10-22)
- https://support.google.com/webmasters/answer/9008080 — verificação de propriedade de domínio por DNS TXT (acessado em 2026-10-22)
- https://developers.facebook.com/docs/sharing/webmasters/ — definição de `og:url` (acessado em 2026-10-22)
- https://developers.facebook.com/docs/sharing/webmasters/getting-started/versioned-link/ — URL canônica, crawler segue `og:url` (acessado em 2026-10-22)
- https://vercel.com/kb/guide/are-vercel-preview-deployment-indexed-by-search-engines — `X-Robots-Tag: noindex` em preview (atualizado em 2026-10-02; acessado em 2026-10-22)
- https://raw.githubusercontent.com/GoogleChrome/lighthouse/main/core/config/default-config.js — auditorias e pesos da categoria SEO, versão 13.5.0 (acessado em 2026-10-22)
- https://web.dev/articles/install-criteria — critérios de instalação de PWA no Chrome (atualizado em 2024-09-19; acessado em 2026-10-22)
