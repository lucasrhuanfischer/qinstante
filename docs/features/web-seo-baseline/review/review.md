# Revisão: SEO base da web

- **Data:** 2026-10-29
- **Spec:** [`specs/web-seo-baseline.md`](../../../../specs/web-seo-baseline.md), com a nota
  [`specs/research/seo-platform-requirements.md`](../../../../specs/research/seo-platform-requirements.md)
- **Plano:** [`../analyze/plan.md`](../analyze/plan.md) · **Handoff:** [`../develop/handoff.md`](../develop/handoff.md)
- **Escopo:** revisão retroativa. Cobre o SEO commitado em `5ff1af7` e `f5894aa` (vieram pelo merge `205c993`)
  em `shared/seo`, `sitemap.ts`, `robots.ts`, `manifest.ts`, `layout.tsx`, `(home)`, layout do evento e
  `proxy.ts`, e o delta D1 a D7 do `/develop`, ainda fora do índice. As partes do trial em `Home.tsx` e
  `proxy.ts` foram revisadas em
  [`../../trial-event-and-passwordless-auth/review/review.md`](../../trial-event-and-passwordless-auth/review/review.md)
  e ficam de fora.

## Branch

| Item | Valor |
|------|-------|
| Atual | `guilhermebittelbrunn/ai-workflow-feature-rework` (nome do Conductor) |
| Regex do `/review` na atual | `BRANCH INVALIDA` |
| Nome proposto na revisão do trial (R5) | `api/feat/trial-event-and-passwordless-auth` |
| Regex no nome proposto | `branch OK` |
| Serve para o SEO | Sim. A branch leva as duas features por decisão do usuário, e o `project` é `api` porque o slice começa na API (`.claude/rules/git-commits.md`). O SEO entra como commits `web` e `docs` na mesma branch, e o título da PR já cita o SEO |
| Condições para renomear | sem upstream, sem `api/feat/trial-event-and-passwordless-auth` no `origin`, e os 21 commits à frente da `main` são do mesmo autor |
| Ação | o orquestrador renomeou a branch com `git branch -m api/feat/trial-event-and-passwordless-auth` em 2026-10-29, depois do "sim" do usuário. O regex, rodado de novo na branch renomeada, dá `branch OK` |

## Achados

| Sev. | Arquivo:linha | Problema | Ação |
|------|---------------|----------|------|
| 🟡 | `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx:30-31` | O `og:url` do evento passa a ser `/evento/<slug>`, sem o `?t=`. Na `main`, a página do evento não emite `og:url` (o `createMetadata` de lá não tem `openGraph.url`), e o Facebook usa a URL compartilhada, com o `?t=`. O Facebook trata o `og:url` como URL canônica (nota de pesquisa, seção da Meta). Se o clique no post seguir o `og:url`, o convidado sem cookie do evento chega sem token e vê "Não foi possível acessar o evento" (`apps/web/src/shared/context/EventContext.tsx:68-72,103-125`). O plano compara com o `og:url` `/` da branch, que nunca foi para produção; contra a `main`, o risco é de regressão. O comportamento do clique não foi confirmado | DS1, decidida pela opção (a): o evento sai sem `og:url`. Corrigido |
| 🟢 | `apps/web/.next/static/chunks/116f4f1b4ac51f1b.js` (build do `pnpm check`) | Trocar o `Collapse` por `<details>` não tira o `rc-collapse` do JS da home, ao contrário do que o plano previa (§5.4 e §5.6). Esse chunk tem 810 KB sem compressão, é carregado por `/`, `/entrar`, `/cadastro`, `/entrar/magic` e `/painel*`, e ainda traz o `Collapse` do antd, junto com `rc-table`, `rc-select`, `rc-tree`, `rc-menu` e `rc-dialog`. Nenhum arquivo de `apps/web/src` importa `Collapse`: ele chega pelo barrel do antd. A home carrega 18 arquivos JS, 1,72 MB sem compressão. O FAQ não acrescenta nem tira JS, e o `<details>` continua valendo pelas respostas no HTML inicial e pelo toque antes da hidratação | Registrado; follow-up de performance |
| 🟢 | `apps/web/src/app/(home)/page.tsx:12-13` | A description diz "tudo aparece ao vivo no celular e na TV da festa". A galeria do convidado e a apresentação buscam fotos novas a cada 1 minuto (`eventos/(pages)/[id]/detalhes/(hooks)/useInfiniteMemoryQuery.ts:40`), sem push. O hero commitado já promete o mesmo (`Home.tsx:127-129`). A apresentação só é bloqueada para evento pago com pagamento pendente (`eventos/(pages)/[id]/layout.tsx:45`), que ainda não está acontecendo, e o trial passa. Um atraso de até 1 minuto durante a festa cabe em "ao vivo" | Risco de copy aceito (decisão 3 do plano) |
| 🟢 | `apps/web/src/shared/seo/metadata.ts:87-89` | `/_not-found` sai com duas meta robots: `noindex`, que o Next acrescenta, e `index, follow`, herdada do `createMetadata` do layout raiz. O Google aplica a mais restritiva e a resposta é 404, então não há efeito prático | Follow-up opcional |
| 🟢 | `apps/web/src/shared/seo/metadata.ts:108-109,129-130` | A imagem OG padrão (logo de 512x512) e a capa do evento (tamanho desconhecido) são declaradas como 1200x630 | Fora do corte da spec; follow-up junto com a arte OG |
| 🟢 | `metadata.ts:52-55`, `sitemap.ts:3`, `robots.ts:3`, `structuredData.ts:9` | A URL base é calculada em quatro lugares, e só a metadata considera `VERCEL_PROJECT_PRODUCTION_URL` | Fora do corte; o §7 do `PRE-PRODUCTION.md` resolve sem código |
| 🟢 | `apps/web/src/app/layout.tsx:48-55` | O `viewport.themeColor` segue `prefers-color-scheme`, mas o tema do site é por classe. Quem escolhe o escuro no botão com o sistema em claro vê a barra do navegador clara | Registrado, cosmético |
| 🟢 | `apps/web/src/app/(home)/components/Home.tsx:92,97` | Dois comentários seguidos dizem a mesma coisa sobre o hero, e o segundo repete o que o `priority` já diz (commit `5ff1af7`) | Registrado. Corrigir abriria mais um hunk em `Home.tsx` só para isso |
| 🟢 | `apps/web/src/app/manifest.ts:3-6` | JSDoc que dizia o que o arquivo é ("Web App Manifest (PWA)…") | Corrigido |
| 🟢 | `develop/handoff.md` e §9 do plano | O handoff cita o hunk do FAQ em `Home.tsx` como `@@ -212,62 +225 @@`; o real é `@@ -209,68 +222,7 @@`. O critério "O magic link fica fora do índice" cita o link "Voltar para o login", que o trial trocou por "Pedir um novo link" | Só documentação. O plano de commits abaixo usa os hunks reais |

Nenhum achado bloqueante.

### ✅ OK

- Indexação por rota, lida no HTML estático do build (`apps/web/.next/server/app/*.html`, gerado pelo
  `pnpm check` desta revisão): `/`, `/entrar` e `/cadastro` saem com `index, follow`, canonical e `og:url`
  próprios; `/entrar/magic` sai com `noindex, nofollow`, sem canonical e sem `og:url`. O
  `alternates: undefined` de `metadata.ts:86` apaga o canonical que viria de `/entrar`, como o plano previa.
- Evento: `noindex, nofollow` sempre (`layout.tsx:33`), metadata montada mesmo com a API fora do ar
  (`:16-22`) e description sem espaço duplo (`:26-28`). Pela DS1, a página não emite `og:url` nem canonical.
- O sitemap tem as três URLs absolutas (`sitemap.ts:19-33`), sem `/evento` nem `/painel`. O robots bloqueia
  `/painel` e `/api`, aponta o sitemap e deixa `/evento` rastreável (`robots.ts:8-17`).
- JSON-LD: `Organization` e `WebSite` no layout raiz; `SoftwareApplication` sem `offers` e `FAQPage` na home.
  O `FAQPage` sai de `faqItems` (`page.tsx:19`), e a tela renderiza cada resposta num único `<p>`
  (`Faq/index.tsx:21-23`). No HTML do build há 5 `<details>`, só o primeiro com `open`, as 5 perguntas e
  respostas iguais às do `FAQPage` (5 de 5) e nenhum `ant-collapse`.
- A resposta 2 do FAQ ("cartão de crédito") bate com `payment_method_types: ['card']`
  (`apps/api/src/shared/infra/paymentGateway/implementations/stripe/stripe.ts:51`).
- FAQ: borda, fundo, pergunta, resposta e seta usam tokens do tema com variante `dark:`
  (`Faq/index.tsx:12-21`). O `<summary>` não tem heading dentro, a seta tem `aria-hidden`, a área de toque é a
  linha inteira (`py-4`) e `name="faq"` faz o acordeão exclusivo. Recalculei o contraste do anel de foco:
  `#A88432` sobre branco dá 3,49:1 e `#CBA135` sobre `#1C1B19` dá 7,12:1 (o `#CBA135` sobre branco daria
  2,42:1).
- O `open={index === 0}` não muda entre renders, então o React não reabre a primeira pergunta quando a `Home`
  renderiza de novo, por exemplo quando chega o status do cadastro sem senha.
- O manifest tem `theme_color` `#FAFAFA` (token `snow-white`) e os ícones de 192 e 512 px; `file` confirma
  192x192. O `proxy.ts:97` deixa `manifest.webmanifest` e `images/` fora do matcher.
- Home, parte commitada: um só `h1` (`Home.tsx:124`); o logo do header virou `<button>` com `aria-label` que
  começa pelo texto visível; hero em `next/image` com `priority` e `sizes`; alts em pt-BR; e-mail real no
  rodapé.
- CTA do trial: os dois hunks do SEO em `Home.tsx` (import e bloco do FAQ) não tocam `handleCreateEvent`
  (`:37-52`) nem o botão "Criar meu evento" (`:133`).
- `.env.example`: o SEO só acrescenta a linha comentada de `NEXT_PUBLIC_APP_URL`, sem valor. O
  `NEXT_PUBLIC_TOKEN_CRYPTO` do arquivo já está na `main` e fica fora deste escopo.
- Nenhum comentário cita o fluxo de agents.
- `apps/web/CLAUDE.md` (hunks de SEO), `docs/feature-analysis-guide.md:185-187`,
  `docs/review-checklist.md:150-152` e o §7 do `docs/PRE-PRODUCTION.md` descrevem o que o código faz. A
  caixa do FAQ no §5 do `PRE-PRODUCTION.md` (hunk do trial) aponta `faqItems.ts`.
- O `/code-review`, com esforço médio, não achou bug de correção nos arquivos de SEO.

## Correções aplicadas

| Arquivo | Mudança |
|---------|---------|
| `apps/web/src/app/manifest.ts` | Removido o JSDoc que dizia o que o arquivo é (`.claude/rules/code-comments.md` §1) |
| `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx` | DS1 (a): saem o `path` (`/evento/<slug>`) e o comentário sobre o `?t=`. A correção da description sem espaço duplo fica |
| `apps/web/src/shared/seo/metadata.ts` | O exemplo do JSDoc de `path` deixa de citar `'/evento/abc'` |
| `apps/web/CLAUDE.md` | O bullet de indexação diz que `/evento/[slug]` sai sem `og:url`, para o Facebook manter como canônica a URL compartilhada, com o `?t=` |

A correção do `manifest.ts` não muda comportamento. A da DS1 muda: a página do evento deixa de emitir
`og:url`, como na `main`. O preview continua com nome e capa do evento, porque a metadata não depende do token,
e a página continua com `noindex, nofollow`. Foi aplicada por decisão do usuário em 2026-10-29.

## Raio de impacto

- Contrato API ↔ Web: nenhum. Nenhuma rota, DTO ou service mudou.
- Interfaces internas da web: `createMetadata({ path })` emite `og:url` só quando recebe `path`, e canonical
  só sem `noindex`. Chamam: o layout raiz (sem `path`), a home, `/entrar`, `/cadastro`, `/entrar/magic` e o
  layout do evento. As páginas que herdam do layout raiz (`/painel/*`, `not-found`) deixam de emitir o
  `og:url` da home. Em `structuredData.ts`, `faqSchema` dá lugar a `FaqItem` e `buildFaqPageSchema`; o único
  consumidor era `(home)/page.tsx`.
- Migration: nenhuma.
- Deploy: só a Vercel. Qualquer arquivo em `apps/web/**`, inclusive o `CLAUDE.md`, dispara build.

## Conformidade com a spec

Seis dos sete itens de "Falta para fechar" estão no código como a spec descreve. O sétimo diverge por
decisão do usuário (DS1, opção a): a spec pede que o `og:url` do evento seja a URL do evento sem o token
(critério em `specs/web-seo-baseline.md:142`, regra de negócio em `:152-153`, sinal de pronto em `:222`), e a
página do evento sai sem `og:url`. A premissa da spec ("quem recebe o link já tem acesso ao evento") só vale
se o clique no Facebook mantiver o `?t=`, o que ninguém confirmou. Sem `og:url`, o Facebook usa a URL
compartilhada, e o objetivo da spec continua atendido: o link do evento mostra o evento, não a home. Para o
`/spec --sync`: trocar o critério, a regra e o sinal de pronto por "a página de evento não emite `og:url`; o
preview mostra nome e capa do evento". O critério correspondente no §9 do plano fica desatualizado e não deve
ser usado pelo `/test`.

## Verificar no `/test`

Herdados do handoff, com o veredito da leitura:

1. FAQ no browser em 375 px, nos temas claro e escuro, e depois no desktop: primeira pergunta aberta, seta
   girando, Tab chegando a cada `<summary>` com anel visível, Enter alternando, e abrir uma pergunta fechando a
   anterior no Chrome 120+, Safari 17.2+ ou Firefox 130+. A leitura confirma as classes e o contraste
   calculado, não a renderização.
2. FAQ antes da hidratação: no DevTools, desligar o JavaScript, recarregar `/` e tocar numa pergunta fechada.
   Ela deve abrir.
3. Console da home em `pnpm dev`, sem aviso de hidratação. Para provocar o caso, ligar "Slow 3G", abrir uma
   pergunta antes de a página hidratar e olhar o console (o React só avisa em dev).
4. Peso de JS da home: não precisa medir para aprovar o FAQ. A leitura do build já mostra o `rc-collapse` num
   chunk carregado por `/` (achado 🟢 acima).
5. Evento real, com `pnpm db:up`, `pnpm dev:api` e um evento de seed: o HTML de `/evento/<slug>?t=<id>` tem
   `noindex, nofollow`, não tem canonical nem `og:url`, e o preview (`og:title`, `og:description`, `og:image`)
   traz o nome e a capa do evento. `/evento/<slug>/fotos` herda o mesmo. Com a API desligada, o título é
   `Evento | Qinstante`, a description é "Envie e veja as fotos do evento em tempo real no Qinstante." e
   continua sem `og:url`. Este item substitui o critério "O link do evento aponta para o evento, sem o token"
   do §9 do plano.
6. Magic link: sem `token`, a página vai para `/entrar`; com `?token=invalido`, mostra a mensagem e o link
   "Pedir um novo link". O critério do plano ainda cita "Voltar para o login".
7. HTML da home no Schema Markup Validator e no Rich Results Test, pela opção de código.
8. Lighthouse SEO mobile de 95 ou mais na home, num build de produção local
   (`pnpm --filter @qinstante/web build` e depois `pnpm --filter @qinstante/web start`), nunca no preview da
   Vercel. Se a auditoria `canonical` reclamar do domínio, refazer o build com
   `NEXT_PUBLIC_APP_URL=http://localhost:3000`.
9. `curl` anônimo em `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/favicon.ico`,
   `/images/shared/qinstante.png` e `/images/shared/qinstante-192.png`: 200, sem `Location`.
10. `og:url` e canonical por página: `/`, `/entrar`, `/cadastro` e `/entrar/magic` já foram conferidos no HTML
    estático do build. Faltam `/entrar?redirect=%2Fpainel%2Feventos` (canonical sem o parâmetro) e o evento
    (item 5).
11. Header, hero e CTA: o diff do SEO em `Home.tsx` não toca essas partes. O comportamento da CTA é o item 7 do
    "Verificar no `/test`" do trial.

Só depois do deploy (🔒):

12. Publicar no Facebook um post com um link real de evento com `?t=` e clicar numa janela anônima (sem cookie
    do evento): o evento abre. No Sharing Debugger, o mesmo link mostra nome e capa do evento.
13. Search Console e domínio canônico, pelo §7 do `PRE-PRODUCTION.md`.

## Lacunas de teste

| Lacuna | Veredito |
|--------|----------|
| Igualdade entre o FAQ da tela e o `FAQPage`, medida no `/develop` por um script que não ficou no repo (handoff) | Fechada nesta revisão: medida de novo no HTML do build final (5 de 5). A fonte única garante a igualdade enquanto cada resposta for um `<p>` com a string inteira. O `/test` só repete se `faqItems.ts` ou `Faq/index.tsx` mudarem |
| Search Console, Sharing Debugger e preview no WhatsApp (handoff) | Fora do alcance do `/test`: dependem do deploy. Ficam no §7 do `PRE-PRODUCTION.md` e no item 12 acima |
| Web sem suíte automatizada | Fora de escopo. O comportamento fica nos critérios de aceite e na passada do `/test` |

## Decisões

**DS1. `og:url` da página de evento.** Decidida pelo usuário em 2026-10-29: opção (a), aplicada (ver
"Correções aplicadas"). Ficam abaixo as opções como foram apresentadas.

| Opção | O que muda | A favor | Contra |
|-------|------------|---------|--------|
| (a) Sem `og:url` no evento (recomendada) | Tirar o `path` e o comentário de `layout.tsx:30-31`; o resto do D2 fica | Igual à `main`: o Facebook usa a URL compartilhada, com o `?t=`, e o clique abre o evento. O preview continua com nome e capa, porque a metadata não depende do token | Diverge do critério da spec. O `?t=` vira a URL canônica do link no Facebook, mas ele já está no próprio post |
| (b) Manter `/evento/<slug>` | Nada | Segue a spec | Se o clique seguir o `og:url`, quem não tem cookie do evento perde o acesso. Só dá para saber depois do deploy, com um post real |

A opção (a) levou junto o exemplo do JSDoc de `path` em `metadata.ts` e o bullet de SEO do
`apps/web/CLAUDE.md`. A regra e o critério da spec ficam para o `/spec --sync` (ver "Conformidade com a
spec").

Nenhuma decisão em aberto.

## Follow-ups para o BACKLOG

Quem registra no `specs/BACKLOG.md` é o `/spec --sync`.

1. O chunk compartilhado de 810 KB carregado pela home e pelas páginas públicas do painel traz `Collapse`,
   `Table`, `Select`, `Tree`, `Menu` e `Modal` do antd, que a home não usa. Falta descobrir qual import puxa o
   barrel do antd para esse chunk.
2. Arte OG de 1200x630 e dimensões reais declaradas no `og:image` (já fora do corte da spec).
3. `/_not-found` com duas meta robots conflitantes.

## Lint, typecheck e build

Rodados depois das correções do `manifest.ts` e da DS1, sem forçar o cache:

| Gate | Comando | Resultado |
|------|---------|-----------|
| Web lint | `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos antigos (`paginationTable/index.tsx:57`, `useQueryParams.ts:274`) |
| Web typecheck | `pnpm --filter @qinstante/web typecheck` | ok |
| Tudo | `pnpm check` | saída 0. Lint, typecheck e test em 6 de 6 tarefas (lint e typecheck da web executados de novo, o resto veio do cache); unit da API com 32 suítes e 170 testes; build em 3 de 3, com o build da web executado de novo |

## Plano de commits

Intercalado com o plano de 28 commits do trial. S1 a S9 são do SEO, e a posição de cada um é dada em relação
aos commits do trial. Valem as regras de lá: `git diff --cached --stat` vazio antes do primeiro commit,
`git show --stat --oneline HEAD` conferido depois de cada um, nada de `--no-verify`. O `pre-commit` roda
ESLint e Prettier nos arquivos preparados.

Ordem final: 1 a 23 (trial), S1 a S5, 24 (trial), S6, 25 (trial), S7 e S8, 26 a 28 (trial), S9.

A DS1 já está no working tree: entra no S1 (layout do evento e `metadata.ts`) e no S6 (`apps/web/CLAUDE.md`),
sem mudar a lista de arquivos nem os hunks desses commits.

### Depois do commit 23 do trial

Antes do S3, `git diff -- 'apps/web/src/app/(home)/components/Home.tsx'` tem de mostrar só dois trechos: a
troca `-import { Collapse } from 'antd'` / `+import Faq from './Faq'` e o bloco do FAQ que vira `<Faq />`
(`@@ -209,68 +222,7 @@` na árvore de hoje). Se aparecer outro trecho, pare.

S1. `fix(web): point og:url to each page instead of the home`
- `apps/web/src/shared/seo/metadata.ts`
- `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx`

S2. `feat(web): add canonical and descriptions to sign-in and sign-up, noindex the magic link`
- `apps/web/src/app/(painel)/(public)/entrar/layout.tsx`
- `apps/web/src/app/(painel)/(public)/cadastro/layout.tsx`
- `apps/web/src/app/(painel)/(public)/entrar/magic/layout.tsx` (novo)

S3. `feat(web): render the home faq with details from one source shared with the json-ld`
- `apps/web/src/app/(home)/components/Faq/faqItems.ts` (novo)
- `apps/web/src/app/(home)/components/Faq/index.tsx` (novo)
- `apps/web/src/shared/seo/structuredData.ts`
- `apps/web/src/app/(home)/components/Home.tsx` (arquivo inteiro; depois do 23 só restam os dois trechos do FAQ)
- `apps/web/src/app/(home)/page.tsx` com `git add -p`. O hunk único `@@ -1,20 +1,22 @@` precisa de `s`, que o
  divide em quatro. Entram o 1º (import de `buildFaqPageSchema` no lugar de `faqSchema`), o 2º
  (`import { faqItems }`) e o 4º (`<JsonLd>` com `buildFaqPageSchema(faqItems)`). Fica de fora o 3º, a
  `description`. Respostas: `s`, `y`, `y`, `n`, `y`.

S4. `feat(web): describe the home with the wedding, guest photo and qr code terms`
- `apps/web/src/app/(home)/page.tsx` (o que sobrou: a `description`)

S5. `feat(web): match the manifest theme color to the site and add a 192px icon`
- `apps/web/src/app/manifest.ts`
- `apps/web/public/images/shared/qinstante-192.png` (novo)

### Depois do commit 24 do trial

S6. `docs(web): document the indexing rules, seo building blocks and NEXT_PUBLIC_APP_URL`
- `apps/web/CLAUDE.md` (arquivo inteiro; depois do 24 só restam os hunks `@@ -12`, `@@ -29`, `@@ -42` e
  `@@ -98`, todos do SEO)
- `apps/web/.env.example`

### Depois do commit 25 do trial

S7. `docs(claude): align the analysis guide and review checklist with the indexing rules`
- `docs/feature-analysis-guide.md` (arquivo inteiro; depois do 25 só resta o item de SEO, `@@ -182,7 +182,9 @@`
  na árvore de hoje)
- `docs/review-checklist.md` (arquivo inteiro; depois do 25 só resta o item de SEO, `@@ -147,7 +147,9 @@` na
  árvore de hoje)

S8. `docs(repo): add the canonical domain and search console step to pre-production`
- `docs/PRE-PRODUCTION.md` (arquivo inteiro; depois do 25 só resta a seção "Indexação no Google e domínio
  canônico", item 7)

### Depois do commit 28 do trial (último)

S9. `docs(features): web-seo-baseline`
- `docs/features/web-seo-baseline/` (`STATE.md`, `analyze/plan.md`, `develop/handoff.md`, `review/review.md`)

A varredura de segredo em `docs/features/web-seo-baseline/` não achou senha, token, chave nem e-mail de
pessoa. O único e-mail é o de suporte do produto, que aparece no rodapé da home. A spec e a nota de pesquisa
do SEO já estão no commit 27 do trial.

PR: a mesma do trial, `feat(api): trial event with passwordless sign-up, magic link and web seo baseline`,
para a `main`, com o check `CI ok` verde como condição de merge. O push só acontece depois do último commit
aprovado e do "sim" do usuário.

## Commits realizados

Em 2026-10-29 o usuário aprovou o plano e pediu a execução em sequência, com conferência de cada commit (`git show --stat`) contra a lista do plano. Nenhum divergiu. A branch foi renomeada antes do primeiro commit para `api/feat/trial-event-and-passwordless-auth` (R5 aprovada). Na mesma rodada entraram também os 25 commits do trial, intercalados na ordem do plano.

| hash | mensagem |
|------|----------|
| `c7d9ee8` | `fix(web): point og:url to each page instead of the home` |
| `48041be` | `feat(web): add canonical and descriptions to sign-in and sign-up, noindex the magic link` |
| `da212f4` | `feat(web): render the home faq with details from one source shared with the json-ld` |
| `91fcbf6` | `feat(web): describe the home with the wedding, guest photo and qr code terms` |
| `5947042` | `feat(web): match the manifest theme color to the site and add a 192px icon` |
| `c656400` | `docs(web): document the indexing rules, seo building blocks and NEXT_PUBLIC_APP_URL` |
| `b46eb95` | `docs(claude): align the analysis guide and review checklist with the indexing rules` |
| `fa15e35` | `docs(repo): add the canonical domain and search console step to pre-production` |
| `dfb9e64` | `chore(claude): remove the per-app reviewer agents replaced by code-reviewer` |
| `931d4f5` | `docs(specs): add the trial and seo baseline specs and refresh the backlog` |

O commit `docs(features)` desta feature ficou para o fim do `/test`, por decisão do usuário, para levar os artefatos de teste junto. Os commits estão **só locais**: o push será perguntado depois desse último commit.

## Revisão da rodada de correção

- **Data:** 2026-10-29
- **Escopo:** o diff no working tree depois dos commits S1 a S8, feito pelo `/develop` para os achados 🟡 1 e
  🟡 2 do [`../test/report.md`](../test/report.md). São dois arquivos: `apps/web/next.config.ts` (cabeçalho
  `X-Robots-Tag` nas páginas de evento) e `apps/web/src/app/(home)/components/Home.tsx` (véu do hero no
  celular). O registro do `/develop` está na seção "Rodada de correção (pós-/test)" do
  [`../develop/handoff.md`](../develop/handoff.md).
- **Branch:** `api/feat/trial-event-and-passwordless-auth`; o regex dá `branch OK`.

### Achados

| Sev. | Arquivo:linha | Problema | Ação |
|------|---------------|----------|------|
| 🟢 | `apps/web/next.config.ts:34-36` | O comentário dizia que o Next só põe a metadata no `<head>` "para robôs de preview". A lista do Next 16 (`HTML_LIMITED_BOT_UA_RE`, em `next/dist/shared/lib/router/utils/html-bots.js:15`) também inclui robôs de busca, como Bingbot, DuckDuckBot e Yandex. Só o Googlebot, entre os que importam aqui, fica de fora | Corrigido |
| 🟢 | `apps/web/src/app/(home)/components/Home.tsx:109-110` | Os véus continuam com cor crua (`rgb(255 255 255)` e `rgb(28 28 28)`; o token `matte-black` é `#1C1B19`). Os valores vieram do `style` inline que já existia, e um degradê de quatro paradas não cabe nas utilidades `from`/`via`/`to` | Registrado. Trocar mexeria no desktop, que devia ficar igual |

Nenhum achado bloqueante.

### ✅ OK

- O cabeçalho não vaza para outras rotas. No `routes-manifest.json` do build, a regra `/evento/:path*` vira
  `^/evento(?:/((?:[^/]+?)(?:/(?:[^/]+?))*))?(?:/)?$`, que pega `/evento` e os caminhos abaixo dele e não pega
  `/`, `/entrar`, `/cadastro`, `/painel`, `/api` nem `/eventos-qualquer`. Isso bate com a tabela do smoke no
  handoff.
- Para os robôs de preview, o `<head>` do evento continua o mesmo, e o cabeçalho repete a diretiva que a meta
  tag já mandava. O preview com nome e capa não muda.
- O comentário do `next.config.ts` explica um comportamento do framework que não aparece no código e não cita
  o fluxo de agents. O do `Home.tsx` diz por que o véu vai mais longe no celular.
- No CSS do build (`.next/static/chunks/869ce43973f8ea83.css`), a regra de base tem as paradas novas (0,95 em
  35%, 0,85 em 70%, transparente em 82%). As regras `md:` ficam dentro de `@media (min-width:768px)`, depois
  das de base, com as mesmas paradas do `style` antigo (0,95 em 30%, 0,6 em 42%, transparente em 50%). A partir
  de 768 px, o hero renderiza o mesmo CSS de antes.
- Dark mode: o par `dark:hidden` / `hidden dark:block` continua igual, com um véu para cada tema.
- O `!important` das classes vem do `@import 'tailwindcss' important` do `globals.css`. Os dois `div` não têm
  outro `background`, então nada é sobrescrito.
- O diff de `Home.tsx` fica só nas linhas 107-110. O texto do hero, `handleCreateEvent` (`:37`), o botão
  "Criar meu evento" (`:123`) e o `<Faq />` (`:214`) não mudaram.

### Correções aplicadas

| Arquivo | Mudança |
|---------|---------|
| `apps/web/next.config.ts` | O comentário passa a citar a lista `htmlLimitedBots` ("preview de link, Bingbot") em vez de "robôs de preview", e diz que o cabeçalho chega antes do HTML para qualquer robô. Só comentário |

### Verificar no `/test`

Herdados do handoff desta rodada, com o veredito da leitura:

1. Hero no celular, a 320, 360, 375 e 414 px, nos dois temas: o parágrafo inteiro legível sobre o véu e sem
   faixa marcada onde o véu acaba. Repro: `agent-browser` no build de produção,
   `getBoundingClientRect()` do `#inicio` e do `<p>` do hero, e conferir que o parágrafo termina antes de 70%
   da altura do `#inicio`. A 375 px o `/test` mediu 65,5%; a 320 px ninguém mediu.
2. Quanto da foto aparece no celular. É a decisão condicional que o `/develop` deixou. Pela conta com as
   medidas do relatório, a 375 px o véu só cai abaixo de 0,5 a partir de uns 75% da altura do hero, e o cartão
   da demonstração (`-mt-28`) começa em uns 84%. Sobra uma faixa de uns 60 px de foto, atrás dos botões, mais
   as margens de 16 px nas laterais do cartão. É conta, não medida. Repro: nos mesmos tamanhos do item 1,
   medir a altura entre o ponto de 75% do `#inicio` e o topo do `#demonstracao`, tirar print nos dois temas e
   registrar o número. O usuário decide com o print na mão se a foto precisa aparecer mais (encurtar o
   parágrafo no celular ou trocar o véu por um fundo só atrás do texto).
3. Faixa de 768 a 1023 px (por exemplo 768, 820 e 1000 px), nos dois temas. Ela recebe o degradê antigo, que
   fica transparente em 50%. Pela minha conta, o bloco de texto tem a mesma largura de 768 px para cima
   (`max-w-2xl`, `Home.tsx:112`) e o hero tem 660 px de altura até 1536 px. Com o `h1` em `text-5xl` (3 linhas) e
   o parágrafo em 3 linhas, o texto termina perto de 46% da altura, onde o véu está em torno de 0,3. É
   estimativa, não medida. Repro: igual ao item 1, com o limite em 42% (onde o véu ainda é 0,6). Se o
   parágrafo passar disso sobre a foto, a correção na faixa é trocar `md:` por `lg:` nos dois véus.
4. Desktop, 1024, 1280 e 1440 px, nos dois temas. O CSS é o de antes, mas a geometria é a mesma do item 3, e o
   `/test` anterior não mediu a legibilidade do hero no desktop. Se reprovar, o problema existe desde o commit
   `5ff1af7`, que alongou o texto, e corrigir muda o desktop: decisão do usuário, não ajuste de revisão.
5. Cabeçalho com API e banco de pé: `curl -s -o /dev/null -D -` em `/evento/<slug>?t=<token>` e
   `/evento/<slug>/fotos?t=<token>` traz `X-Robots-Tag: noindex, nofollow`; com `facebookexternalhit/1.1` e
   `WhatsApp/2.23.20.0`, o `<head>` mantém nome e capa do evento. Sem o cabeçalho em `/`, `/entrar`, `/cadastro`
   e `/entrar/magic` (o smoke do `/develop` já cobriu isso sem API).

Só depois do deploy (🔒):

6. Inspeção de URL do Search Console num `/evento/<slug>` mostra a página excluída por `noindex`, e o Sharing
   Debugger do Facebook continua mostrando nome e capa.

### Lacunas de teste

| Lacuna | Veredito |
|--------|----------|
| Legibilidade do hero abaixo de 375 px e entre 768 e 1023 px (handoff) | Aberta: itens 1 e 3 acima |
| `noindex` do evento no índice do Google | Fora do alcance do `/test`: só a inspeção do Search Console depois do deploy (item 6) |
| Web sem suíte automatizada | Fora de escopo |

### Lint, typecheck e build

Rodados depois da correção do comentário, sem forçar o cache:

| Gate | Comando | Resultado |
|------|---------|-----------|
| Web lint | `pnpm --filter @qinstante/web lint` | 0 erros, os 2 avisos antigos. O `eslint src` não lê o `next.config.ts` |
| Web typecheck | `pnpm --filter @qinstante/web typecheck` | ok; o `tsconfig.json` cobre o `next.config.ts` |
| Prettier | `prettier --check` nos dois arquivos | ok |
| Tudo | `pnpm check` | saída 0. Lint, typecheck e test em 6 de 6 tarefas (lint e typecheck da web executados de novo); unit da API com 34 suítes e 190 testes; build em 3 de 3, com o build da web executado de novo |

### Plano de commits

Os dois commits vão depois dos que já estão na branch, um arquivo inteiro cada, e antes do
`docs(features): web-seo-baseline`. Valem as regras de antes: `git diff --cached --stat` vazio antes do
primeiro, `git show --stat --oneline HEAD` conferido depois de cada um, nada de `--no-verify`.

R1. `fix(web): send the X-Robots-Tag noindex header on event pages`
- `apps/web/next.config.ts`

R2. `fix(web): extend the hero veil on phones so the headline stays readable`
- `apps/web/src/app/(home)/components/Home.tsx`

R3. `docs(features): web-seo-baseline` (é o S9 do plano original, que ficou para depois do `/test`)
- `docs/features/web-seo-baseline/STATE.md`
- `docs/features/web-seo-baseline/analyze/plan.md`
- `docs/features/web-seo-baseline/develop/handoff.md`
- `docs/features/web-seo-baseline/review/review.md`
- `docs/features/web-seo-baseline/test/criterios-aceite.md`
- `docs/features/web-seo-baseline/test/report.md`

Os prints de `test/e2e/` ficam fora pelo `.gitignore` (`docs/features/**/test/e2e/`). A varredura de segredo
nos seis arquivos não achou senha, chave, JWT, UUID nem e-mail de pessoa; os links de evento aparecem com
`?t=<token>`. O único e-mail é o de suporte do produto. Se o `/test` refizer a passada por causa dos itens 1 a
4, o R3 espera o relatório novo. O commit `docs(features)` do trial não faz parte deste plano.

### Commits realizados nesta rodada

(preenchido pelo orquestrador do `/review`)

### Commits da rodada de correção

Em 2026-10-29 o usuário aprovou os dois commits da rodada, executados em sequência e conferidos com `git show --stat`. Nenhum divergiu.

| hash | mensagem |
|------|----------|
| `1fa0b57` | `fix(web): send the X-Robots-Tag noindex header on event pages` |
| `d3f7afc` | `fix(web): extend the hero veil on phones so the headline stays readable` |

Commits só locais. O `docs(features): web-seo-baseline` fica para depois do reteste.

## Revisão da segunda rodada

- **Data:** 2026-10-29
- **Escopo:** o diff no working tree depois de `1fa0b57` e `d3f7afc`, feito pelo `/develop` para o reteste que
  deixou `test = blocked` (seção "Reteste" do [`../test/report.md`](../test/report.md)). Só mudou
  `apps/web/src/app/(home)/components/Home.tsx`: o conteúdo do hero passa de `pb-20` para `pb-32 sm:pb-40`, e o
  véu de 768 px para cima passa a 0,95 em 30%, 0,85 em 55% e transparente em 68%. O registro do `/develop` está
  na seção "Segunda rodada de correção" do [`../develop/handoff.md`](../develop/handoff.md).
- **Branch:** `api/feat/trial-event-and-passwordless-auth`; o regex dá `branch OK`.

### Achados

Nenhum achado bloqueante e nenhum de atenção. A revisão não corrigiu nada nesta rodada.

### ✅ OK

- O diff fica em `Home.tsx:107-115`: o comentário do véu, a parte `md:` das duas classes de véu, um comentário
  novo e o `pb` do conteúdo do hero. O texto do hero, `handleCreateEvent` (`:37`), os botões "Criar meu evento"
  (`:123`) e "Ver como funciona" (`:132`), o `#demonstracao` (`:140-141`) e o `<Faq />` não mudaram.
- Dark mode: os véus claro e escuro mudaram juntos, com as mesmas paradas. O véu abaixo de 768 px é o mesmo do
  commit `d3f7afc`.
- CSS do build (`.next/static/chunks/81e871697a032ea0.css`): as regras de base dos véus continuam com 0,95 em
  35%, 0,85 em 70% e transparente em 82%; as `md:` ficam dentro de `@media (min-width:768px)`, depois das de
  base, com 0,95 em 30%, 0,85 em 55% e transparente em 68%. `pb-32` está na base e `sm:pb-40` em
  `@media (min-width:640px)`; `-mt-28` e `sm:-mt-36` não mudaram. Com `--spacing: .25rem`, o espaço abaixo dos
  botões é de 128 px e 160 px, e o cartão sobe 112 px e 144 px. O HTML pré-renderizado da home tem
  `pb-32 sm:pb-40`.
- A folga de 16 px entre o último botão e o cartão vale em qualquer largura. O `#inicio` é um bloco com
  `min-h`, e o `div` do conteúdo não estica até ele, então o cartão sempre cobre só os últimos 112 ou 144 px do
  `pb`. Quando o `min-h` passa da altura do conteúdo, a folga só aumenta.
- Pela conta com as medidas do reteste, de 768 a 1535 px o fim do parágrafo (50,9% da altura) fica sob véu de
  0,866, e o topo da última linha (44,7%), sob 0,891. Antes eram 0 e 0,27. Os números batem com os do handoff.
- Os dois comentários dizem por quê. O do `pb` registra uma dependência entre dois elementos que o código não
  mostra (o `pb` depende do quanto o `#demonstracao` sobe). Nenhum cita o fluxo de agents.
- As cores cruas dos véus seguem registradas na rodada anterior; o diff não acrescenta outras.

### Verificar no `/test`

Herdados do handoff desta rodada. A leitura confirma as classes e o CSS gerado, não a renderização. Medir no
build de produção, nos dois temas.

1. "Ver como funciona" tocável por inteiro a 320, 360, 375, 414, 640, 700, 767, 768, 1024 e 1440 px:
   `elementFromPoint` no centro e nos quatro cantos do botão devolve o próprio botão, e o topo do
   `#demonstracao` fica 16 px ou mais abaixo do fundo do botão. Previsto: 16 px no celular, de 52 a 150 px entre
   640 e 767 px e uns 82 px no desktop.
2. Altura do `#inicio`. Previsto: 828, 732, 732 e 692 px a 320, 360, 375 e 414 px; 660 px de 640 a 1535 px; 800 px
   a partir de 1536 px. Se o desktop sair com outra altura, o `sm:pb-40` está mexendo onde não devia.
3. Parágrafo legível de 768 px para cima, pelo mesmo método de canvas do reteste: véu de 0,85 ou mais no fim do
   `<p>` e a última linha acima de 4,5:1 no pior ponto, a 768, 1024 e 1440 px. Previsto: véu de 0,866 no fim do
   `<p>`. No reteste, a última linha chegava a 1,63:1.
4. Celular de 320 a 414 px: o parágrafo continua legível. O hero cresceu 48 px (32 px a 414 px), e o texto passa
   a terminar mais acima em porcentagem da altura.
5. Decisão condicional do `/develop`: foto entre 640 e 767 px. A conta diz que ali vale o véu do celular, que
   cai abaixo de 0,5 perto de 495 px e não chega a ficar transparente antes do cartão (516 px), então a foto só
   aparece nas margens de 16 px dos lados do cartão. Repro: a 640, 700 e 767 px, medir a faixa do ponto em que o
   véu cai abaixo de 0,5 até o topo do `#demonstracao`, e a largura de foto visível dos lados do cartão; tirar
   print nos dois temas. Se o usuário achar pouca foto, a saída é trocar `md:` por `sm:` nos dois véus.
6. Decisão condicional do `/develop`: véu sobre os rostos do casal no desktop. Com o texto atual, a última linha
   do parágrafo cai sobre os rostos de 768 a 1535 px, e o véu de 0,85 a 0,9 que deixa o texto legível também
   lava os rostos. Repro: prints do hero a 1024, 1440 e 1920 px nos dois temas; medir a faixa entre 68% da
   altura do `#inicio` e o topo do cartão (previsto: uns 67 px no centro, de 768 a 1535 px) e anotar em que
   altura, em porcentagem, ficam os rostos. O usuário decide entre aceitar os rostos lavados e encurtar o
   parágrafo no desktop, o que mexe na copy e é decisão de SEO.

### Lacunas de teste

| Lacuna | Veredito |
|--------|----------|
| Faixa de 640 a 767 px (reteste) | Aberta: itens 1 e 5 acima |
| Legibilidade de 768 a 1440 px (reteste) | Aberta até o `/test` medir: item 3 |
| `noindex` do evento no índice do Google | Continua para depois do deploy (Search Console) |

### Lint, typecheck e build

Rodados sobre o diff do `/develop`, sem forçar o cache:

| Gate | Comando | Resultado |
|------|---------|-----------|
| Web lint | `pnpm --filter @qinstante/web lint` | 0 erros, os 2 avisos antigos |
| Web typecheck | `pnpm --filter @qinstante/web typecheck` | ok |
| Prettier | `prettier --check` em `Home.tsx` | ok |
| Tudo | `pnpm check` | saída 0. A árvore é a mesma do `pnpm check` do `/develop`, então lint, typecheck e build da web vieram do cache do turbo; unit da API com 34 suítes e 190 testes |

### Plano de commits

Um commit, depois de `d3f7afc`. Antes dele, `git diff --cached --stat` tem de sair vazio; depois,
`git show --stat --oneline HEAD` tem de listar só o arquivo abaixo. Nada de `--no-verify`.

R4. `fix(web): clear the hero buttons from the demo card and stretch the desktop veil`
- `apps/web/src/app/(home)/components/Home.tsx` (arquivo inteiro)

O `docs(features): web-seo-baseline` continua por último, depois do próximo reteste, com os seis arquivos
listados no plano da rodada anterior.

### Commits realizados na segunda rodada

(preenchido pelo orquestrador do `/review`)

### Commit da segunda rodada

Em 2026-10-29 o usuário aprovou o commit, conferido com `git show --stat` (só `Home.tsx`).

| hash | mensagem |
|------|----------|
| `8edbcfa` | `fix(web): clear the hero buttons from the demo card and stretch the desktop veil` |

Commit só local.
