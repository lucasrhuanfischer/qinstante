---
id: web-seo-baseline
title: SEO base da web (indexação, metadata e dados estruturados)
status: in-progress
value: médio
effort: P
audience: organizador
area: [apps/web]
source: user
depends_on: []
contends_on: [apps/web/src/app/(home)/components/Home.tsx, apps/web/src/shared/seo/metadata.ts, apps/web/src/app/(painel)/(public)/entrar/layout.tsx]
feature: web-seo-baseline
created: 2026-10-22
updated: 2026-10-22
---

# SEO base da web (indexação, metadata e dados estruturados)

> **Spec retroativa.** A maior parte do corte já foi construída na branch
> `guilhermebittelbrunn/ai-workflow-feature-rework` (commits `5ff1af7` e `f5894aa`) e ainda não está na
> `main`. Esta spec registra o que foi feito como se o fluxo spec → `/analyze` → `/develop` → `/review` →
> `/test` tivesse rodado desde o início, e define o que falta para fechar. A mesma branch carrega a feature
> `trial-event-and-passwordless-auth`; as duas são documentadas separadamente e entram na `main` juntas.

## Problema

O visitante que procura "Qinstante" no Google (por exemplo, alguém que viu o QR code numa festa) precisa
cair na home, e a home precisa aparecer para buscas de fotos de casamento e eventos. Na `main`, a base técnica para isso estava quebrada: o sitemap listava `/api` e nenhuma página
útil, o título da home saía "QInstante | QInstante", OG e canonical podiam sair com URL relativa, o
manifest e os ícones redirecionavam o visitante anônimo (e o robô) para a tela de login, e as páginas de
evento, que são privadas, não tinham `noindex`. Sem correção, o Google recebe sinais errados sobre o que
indexar, e o link de um evento compartilhado pode mostrar o preview errado.

## O que já existe no repo

Na `main` (antes):

- `apps/web/src/app/sitemap.ts` — varria as pastas de `src/app` e emitia só `/` e `/api`.
- `apps/web/src/app/robots.ts:8-11` — liberava tudo, sem `disallow`.
- `apps/web/src/shared/seo/metadata.ts:43-54` — título sempre `<título> | QInstante`; `metadataBase`
  ficava `undefined` sem variável de ambiente.
- `apps/web/src/proxy.ts:91` — o matcher não excluía `/manifest.webmanifest` nem `/images/*`, e o visitante
  anônimo era redirecionado para `/entrar`.
- `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx` — sem `noindex`, e uma falha da API
  derrubava a metadata inteira.
- `apps/web/src/app/(home)/components/Home.tsx:33-38` — o logo do header era um `h1`, então a home tinha
  dois. O hero era imagem de fundo em CSS, os alt eram "Mockup iOS"/"Mockup Desktop" e o e-mail de contato
  era `Qinstante@teste.com`.
- Nenhum dado estruturado, nenhum manifest.

Na branch (construído, fora da `main`):

- `apps/web/src/app/sitemap.ts:19-23` — só `/`, `/entrar` e `/cadastro`, com URL absoluta.
- `apps/web/src/app/robots.ts:14-17` — bloqueia `/painel` e `/api`; sitemap e `host` absolutos;
  `/evento/*` continua rastreável para o preview funcionar.
- `apps/web/src/shared/seo/metadata.ts:49-52,79` — URL base com fallback fixo para
  `https://qinstante.com.br` e protocolo normalizado.
- `apps/web/src/shared/seo/metadata.ts:74` — a marca não se repete quando o título já a contém.
- `apps/web/src/shared/seo/metadata.ts:34-37,83-86` — opções de caminho canônico e de `noindex`; o padrão é
  `index, follow`.
- `apps/web/src/shared/seo/metadata.ts:54-63,80` — `keywords`.
- `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx:14-30` — `noindex, nofollow` mesmo com a API
  fora do ar, com nome e capa do evento no preview.
- `apps/web/src/proxy.ts:98` — manifest e `/images/` fora do matcher.
- `apps/web/src/shared/seo/structuredData.ts:13-37` e `apps/web/src/app/layout.tsx:63` — `Organization` e
  `WebSite` em todas as páginas.
- `apps/web/src/shared/seo/structuredData.ts:39-85` e `apps/web/src/app/(home)/page.tsx:17` —
  `SoftwareApplication` (sem `offers`) e `FAQPage` na home.
- `apps/web/src/app/(home)/page.tsx:7-12` — título da home com os termos e canonical `/`.
- `apps/web/src/app/(home)/components/Home.tsx:111-113` — um só `h1`, com os termos; o logo virou botão
  (`Home.tsx:46-54`).
- `apps/web/src/app/(home)/components/Home.tsx:85-93` — hero com `next/image` e `priority` (LCP).
- `apps/web/src/app/(home)/components/Home.tsx:143,148,157-159,282,300,311` — alt em pt-BR, H2 com termo,
  títulos do rodapé em `h2`, e-mail real.
- `apps/web/src/app/manifest.ts:7-28` e `apps/web/src/app/layout.tsx:42-55` — manifest com nome, cores e
  ícone; `viewport` com cor de tema clara e escura.
- Commit `f5894aa` — marca grafada "Qinstante" na UI, na metadata, no JSON-LD e no manifest.

**Lacunas** (achadas na leitura do código em 2026-10-22):

- `apps/web/src/app/(home)/components/Home.tsx:213-273` — o FAQ usa o `Collapse` do antd, que não
  renderiza painel fechado; só a primeira resposta chega ao HTML. O texto do JSON-LD
  (`structuredData.ts:54-75`) também difere do visível: a pergunta de suporte (`Home.tsx:263`) e a redação
  de três respostas. São duas fontes para o mesmo conteúdo.
- `apps/web/src/shared/seo/metadata.ts:101` — `og:url` vale `/` em toda página que não informa caminho:
  evento, `/entrar` e `/cadastro`.
- `apps/web/src/app/(painel)/(public)/entrar/layout.tsx:3-6` e `cadastro/layout.tsx:3-6` — sem canonical e
  com descrições genéricas ("Entrar no Qinstante"). O proxy gera variações `/entrar?redirect=...`
  (`proxy.ts:68-69`).
- `apps/web/src/app/(home)/page.tsx:10` — a description da home é a mesma do layout raiz e não cita
  casamento, fotos nem QR code.
- `/entrar/magic` herda `index` do layout de `/entrar`.
- `apps/web/src/app/manifest.ts:16,19-26` — `theme_color` `#CBA135` diferente do `viewport`
  (`layout.tsx:51-54`) e só um ícone, de 512 px.
- `apps/web/CLAUDE.md:16` diz que `/entrar` e `/cadastro` são "Privado, sem indexação", e
  `apps/web/CLAUDE.md:45,99-101` não cita dados estruturados, manifest, caminho canônico nem `noindex`.

## Evidência

- **Relato do usuário** (`source: user`): quer documentar no fluxo de specs as melhorias de SEO já feitas
  na branch, com o objetivo de ranquear a marca Qinstante e termos de casamento e eventos. Na entrevista de
  2026-10-22 ele decidiu o corte (entregue mais as correções pequenas), manter `FAQPage` e
  `SoftwareApplication` com fonte única, manter `/entrar` e `/cadastro` indexáveis, o comportamento do
  link de evento, manter os itens sem efeito de ranking como higiene e o critério de sucesso.
- **Uso/negócio:** não há dado de tráfego orgânico. Também não há sinal de Search Console configurado:
  nenhuma verificação no código e nenhum item em `docs/PRE-PRODUCTION.md` (uma verificação por DNS não
  seria visível no repositório). O efeito esperado é a busca pela marca
  levar à home e o link de evento compartilhado mostrar o evento certo. Não há efeito medido em receita.
- **Provedor:** nota [`research/seo-platform-requirements.md`](research/seo-platform-requirements.md),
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

Construído na branch, fora da `main`:

- [x] O sitemap lista só páginas públicas indexáveis, com URL absoluta.
- [x] O robots.txt bloqueia o painel e a API, aponta o sitemap e deixa as páginas de evento rastreáveis.
- [x] Toda página sai com URL base absoluta, título sem a marca repetida e `index, follow` por padrão; a
      home tem canonical.
- [x] A página de evento sai com `noindex, nofollow` mesmo com a API fora do ar, e o preview mostra nome e
      capa do evento.
- [x] O visitante anônimo e o robô recebem o manifest e as imagens sem redirecionamento para o login.
- [x] Todas as páginas têm `Organization` e `WebSite` em JSON-LD; a home tem também `SoftwareApplication` e
      `FAQPage`.
- [x] A home tem um só `h1` com os termos, título com os termos, hero otimizado como LCP, alt em pt-BR,
      marca "Qinstante" e e-mail real.
- [x] Manifest com nome, descrição, cores e ícone; `keywords` na metadata e `host` no robots.txt.

Falta para fechar:

- [ ] O FAQ tem uma única fonte, que alimenta a tela e o JSON-LD, e as cinco respostas estão no HTML
      inicial da home.
- [ ] O `og:url` de cada página aponta para ela mesma. No evento, é a URL do evento sem o token de acesso.
- [ ] `/entrar` e `/cadastro` têm canonical e descrição próprios.
- [ ] A description da home cita os termos de busca (casamento, fotos dos convidados, QR code).
- [ ] O fluxo de magic link (`/entrar/magic`) sai com `noindex`.
- [ ] O manifest usa a mesma cor de tema do site e tem também um ícone de 192 px.
- [ ] `apps/web/CLAUDE.md` descreve a regra de indexação de `/entrar` e `/cadastro` e as peças de SEO
      (dados estruturados, manifest, canonical, `noindex`).

### Regras de negócio

- Página de evento nunca é indexada. O preview do link mostra nome e capa do evento, e o `og:url` é a URL do
  evento sem o token, porque quem recebe o link já tem acesso ao evento.
- `/painel` e `/api` ficam fora do rastreamento. `/entrar` e `/cadastro` são indexáveis e ficam no
  sitemap, com canonical próprio. O fluxo de magic link nunca é indexado.
- Os dados estruturados só descrevem o que está visível no HTML da página. O FAQ tem uma única fonte de
  texto.
- O `SoftwareApplication` fica sem `offers` enquanto não houver preço público.
- A marca é grafada "Qinstante"; URLs, e-mails e perfis continuam em minúsculas.
- Meta `keywords`, `host` no robots.txt e o manifest ficam como higiene. A spec não promete efeito deles no
  ranqueamento.

### Fora do corte

- Imagem OG dedicada de 1200x630. Hoje o preview usa o logo quadrado de 512 px, declarado como 1200x630.
  Precisa de arte.
- Uma só origem para a URL base do site. Hoje ela é calculada em quatro lugares com fallbacks diferentes;
  o risco é tratado abaixo.
- Ícone `maskable` no manifest.
- CTA do hero e TrialWizard: pertencem à feature `trial-event-and-passwordless-auth`. O SEO mudou a CTA
  para link, e o trial voltou para botão (`Home.tsx:120-122`). Esta spec não reivindica a CTA; o header
  continua com links para `/entrar` e `/cadastro` (`Home.tsx:65-70`).
- Blog e conteúdo, landing por termo de busca, `llms.txt`, OG gerada por evento, eventos públicos
  indexáveis por escolha do organizador.
- `lastmod` real no sitemap. O Google só usa o valor quando ele é preciso, e hoje é a data da geração.
- Configuração do Search Console e do domínio: são pendências de console, não código (ver "Infra/env").

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | N/A |
| `apps/web` | `(home)`: FAQ com fonte única e description. `(painel)` público: metadata de `/entrar`, `/cadastro` e do magic link. Helper de metadata (`og:url`). Manifest. `apps/web/CLAUDE.md`. |
| Contrato API ↔ Web | nenhum |
| Infra/env | Nenhuma variável nova, custo zero. Pendências de console, a registrar em `docs/PRE-PRODUCTION.md`: propriedade de domínio `qinstante.com.br` verificada no Google Search Console por DNS TXT e sitemap enviado; domínio canônico definido na Vercel (sem www ou com www) e o outro redirecionando; `NEXT_PUBLIC_APP_URL` em Production na Vercel igual ao domínio canônico. |

## Riscos e trade-offs

- **FAQ e o trial.** O FAQ diz que o QR code chega "após a confirmação do pagamento" e que o pagamento é só
  por cartão de crédito (`Home.tsx:234,241`). Quando o evento trial gratuito entrar, esse texto pode ficar
  falso na tela e no JSON-LD ao mesmo tempo.
- **Medição no lugar errado.** No preview da Vercel, o `X-Robots-Tag: noindex` derruba o Lighthouse SEO
  para perto de 69. A medição precisa ser num build de produção local ou no domínio de produção.
- **Dados estruturados sem rich result.** O `FAQPage` não gera mais nada visível no Google, e o
  `SoftwareApplication` aparece como não elegível no Rich Results Test. O efeito em outros buscadores não
  foi confirmado. O custo de manter é baixo, desde que o texto tenha uma única fonte.
- **URL base em quatro lugares.** A metadata considera `VERCEL_PROJECT_PRODUCTION_URL`; sitemap, robots e
  JSON-LD não. Se `NEXT_PUBLIC_APP_URL` faltar em Production e o domínio de produção da Vercel for diferente
  de `https://qinstante.com.br`, canonical e sitemap divergem. Configurar a variável na Vercel elimina o
  risco sem código.
- **Preview no WhatsApp.** O Facebook segue o `og:url`; o WhatsApp não foi confirmado. A correção vale para
  os dois casos.
- **Imagem OG quadrada.** Sem a arte de 1200x630, o card grande corta o logo. Ficou fora do corte de
  propósito.
- **Disputa de arquivo com o trial.** `Home.tsx` e o layout de `/entrar` também são editados pela feature
  de trial, na mesma branch.
- **Métrica de negócio depende de console.** As metas do Search Console só podem ser verificadas depois do
  deploy e com acesso à propriedade; o `/test` não cobre essa parte (🔒).

## Sinais de pronto

No `/test`:

- Os quatro blocos JSON-LD passam sem erro no Schema Markup Validator. No Rich Results Test, `Organization`
  passa sem erro, e o `SoftwareApplication` aparece como não elegível por falta de preço e avaliação, o que
  é esperado.
- As cinco respostas do FAQ estão no HTML inicial da home, com texto idêntico ao do JSON-LD.
- Lighthouse SEO de 95 ou mais na home em mobile, num build de produção. Pelos pesos atuais, isso exige
  todas as auditorias passando.
- Sem sessão, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/favicon.ico` e as imagens de
  `/images/` respondem 200, sem redirecionamento.
- `/evento/<slug>` e `/entrar/magic` saem com `noindex`. O `og:url` do evento é a URL do evento sem token.
  `/entrar` e `/cadastro` têm canonical próprio.

Depois do deploy (pendência, 🔒):

- O Search Console processa o sitemap sem erro, e a home aparece indexada.
- A home fica na 1ª posição para "qinstante" em até 60 dias.
- As impressões em termos sem a marca são acompanhadas, sem meta numérica até existir base de comparação.
- O Sharing Debugger do Facebook mostra o preview do evento, e não o da home, para um link de evento.

## Perguntas em aberto

- Quem revisa o texto do FAQ quando o trial entrar na `main`? — **recomendação:** a fonte única do FAQ é
  revisada na mesma entrega do trial, ajustando as respostas sobre pagamento e sobre quando o QR code
  chega.
- `SoftwareApplication` com `offers.price` igual a `0` por causa do trial? — **recomendação:** não. O
  produto é pago e o trial é limitado; o preço entra quando houver página de preços pública.
- Ajustar também `docs/feature-analysis-guide.md:185` ("`(painel)` não indexa"), que contradiz a decisão
  sobre `/entrar` e `/cadastro`? — **recomendação:** sim, junto com o `apps/web/CLAUDE.md`.
- Domínio canônico com ou sem www? — **recomendação:** sem www (`https://qinstante.com.br`), que é o que o
  código usa como fallback e o que os links de evento e o webhook da Stripe já usam
  (`docs/ARCHITECTURE.md:93`, `docs/PRE-PRODUCTION.md:50`). Confirmar na Vercel.
