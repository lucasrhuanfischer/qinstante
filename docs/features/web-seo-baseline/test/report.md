# Relatório de teste: SEO base da web

- Data: 2026-10-29
- Branch: `api/feat/trial-event-and-passwordless-auth` (a mesma do trial; não é protegida nem do Conductor)
- Escopo: o SEO commitado na branch (`5ff1af7`, `f5894aa`, `c7d9ee8`, `48041be`, `da212f4`, `91fcbf6`, `5947042`)
  contra `origin/main`. O working tree só tem `docs/features/` fora do índice; nenhum código mudou nesta rodada.
- Critérios: [`criterios-aceite.md`](criterios-aceite.md)

## Resumo

Os gates passam e 18 dos 20 critérios passaram. O FAQ funciona no toque, no teclado, sem JavaScript e nos dois
temas; o HTML da home tem as cinco respostas iguais ao `FAQPage`; os quatro blocos JSON-LD passam no Schema Markup
Validator com 0 erros e 0 avisos; e o Lighthouse SEO mobile da home deu 100. Os dois critérios abertos não são
falha medida: o Rich Results Test exige login numa conta Google, e o efeito do `noindex` do evento no Google só se
vê depois do deploy.

Há dois achados 🟡 fora dos critérios do plano. Para navegadores e para o Googlebot, o Next 16 põe a metadata da
página do evento no `<body>`, inclusive o `noindex`. E, a 375 px, o parágrafo do hero, que ficou mais longo no
commit de SEO, desce sobre a foto sem véu e fica difícil de ler. Nenhum dos dois bloqueia o merge; os dois estão em
"Achados" com a correção sugerida.

## Cobertura automatizada

| Gate | Comando | Resultado |
|------|---------|-----------|
| Tudo | `pnpm check` (sem `--force`) | saída 0 em 11,8 s. Tudo veio do cache do turbo, porque nenhum código mudou desde a revisão: lint, typecheck e test em 6 tarefas (5 do cache; `api:generate` roda sempre) e build em 3 tarefas (2 do cache). Unit da API: 34 suítes, 190 testes passando |
| Web lint | parte do `pnpm check` | 0 erros, 2 avisos antigos (`paginationTable/index.tsx:57`, `useQueryParams.ts:274`) |
| Web typecheck | parte do `pnpm check` | ok |
| Build da web | `pnpm --filter @qinstante/web build` | saída 0, compilou em 35,1 s, 15 páginas estáticas. Rodei de novo fora do turbo porque o build do `pnpm check` veio do cache e o `.env*` não entra no hash da tarefa |
| API e2e | não rodado | A feature não toca `apps/api`. A rodada do trial, na mesma branch, rodou 23 suítes e 45 testes em série, todos passando ([`../../trial-event-and-passwordless-auth/test/report.md`](../../trial-event-and-passwordless-auth/test/report.md)) |

O typecheck da web não rodou em paralelo com o build em nenhum momento.

## Decisões de custo de teste

A web não tem suíte e a feature não toca a API, então nenhum teste novo entrou no repositório. A prova de
comportamento é a medição abaixo: `curl` anônimo e scripts `node` avulsos sobre o build de produção local, o
`agent-browser` e o Lighthouse. Os scripts ficaram em `/tmp` e foram descartados.

## Verificar no `/test`: veredito por item

| # | Item do `review.md` | Veredito |
|---|---------------------|----------|
| 1 | FAQ a 375 px, claro e escuro, e desktop | Confirmado no Chrome for Testing 149 (o do `agent-browser`). Primeira pergunta aberta, as outras fechadas; a seta tem `rotate: 180deg` na aberta e `none` nas fechadas; abrir a 3ª fechou a 1ª; Shift+Tab a partir do link do rodapé passou por `summary` #5, #4 e #3 em sequência, com anel de 2 px `rgb(203, 161, 53)` no escuro e `rgb(168, 132, 50)` no claro; Enter abriu a pergunta focada e fechou a anterior. Safari e Firefox não foram testados |
| 2 | FAQ antes da hidratação | Confirmado. Numa sessão nova com `--blink-settings=scriptEnabled=false` (`window.__next_f` indefinido, nenhuma chave `__react` no `<details>`), tocar na 5ª pergunta abriu a resposta e fechou a 1ª |
| 3 | Console da home em `pnpm dev`, sem aviso de hidratação vindo do `<details>` | Derrubado em parte. Sem toque antes da hidratação, o console traz um aviso de hidratação, mas ele vem do `InstagramEmbed` (id aleatório no `className` e no `id`) e não cita o FAQ. Com a 3ª pergunta aberta antes da hidratação (script de página no `DOMContentLoaded`, com o React ainda sem hidratar), o mesmo aviso passa a listar `open={true}`/`open={null}` na 1ª e `open={false}`/`open=""` na 3ª. O DOM fica como o visitante deixou: depois da hidratação, a 3ª continua aberta e a 1ª fechada. É aviso só de desenvolvimento |
| 4 | Peso de JS da home | Confirmado o achado do `/review`. No build desta rodada, a home carrega 18 arquivos JS, 1.718.649 bytes sem compressão, e o chunk `dac85e9527e4f65b.js` (810.321 bytes) tem o código do `Collapse` (`destroyInactivePanel` e as classes `-collapse-`). O hash mudou porque o build é novo |
| 5 | Evento real, com API e Postgres | Confirmado para os robôs de preview, com uma ressalva nova para o Googlebot (achado 1). Com `facebookexternalhit/1.1` e `WhatsApp/2.23.20.0`, `/evento/casamento-qa-seo?t=<token>` traz no `<head>` o título "Casamento QA SEO \| Qinstante", a description com o nome, `noindex, nofollow`, nenhum canonical, nenhum `og:url` e `og:image`/`twitter:image` com a URL da capa. O evento sem capa traz o logo (`/_next/static/media/qinstante.ea158c9f.png`). `/fotos` herda tudo. Com a API desligada, `/evento/qualquer-slug?t=<token>` sai com "Evento \| Qinstante", "Envie e veja as fotos do evento em tempo real no Qinstante." e sem `og:url` |
| 6 | Magic link | Confirmado. Sem `token`, a página termina em `/entrar` ("Entrar \| Qinstante"). Com `?token=invalido`, mostra "Este link de acesso é inválido ou já foi usado. Cada link funciona uma vez." e "Pedir um novo link", com `href` `/entrar?acesso=link`; o `<head>` no navegador tem só `noindex, nofollow`, sem canonical nem `og:url` |
| 7 | Schema Markup Validator e Rich Results Test | Validator confirmado: 4 itens (`SoftwareApplication`, `Organization`, `WebSite`, `FAQPage`), 0 erros, 0 avisos. Rich Results Test 🔒: carregou o código e, ao testar, respondeu "Something went wrong. Log in and try again" |
| 8 | Lighthouse SEO mobile ≥ 95 | Confirmado: 100 (detalhes abaixo). A auditoria `canonical` passou com o canonical em `https://qinstante.com.br` e a página em `localhost`, então não precisei refazer o build com `NEXT_PUBLIC_APP_URL` |
| 9 | `curl` nos arquivos públicos | Confirmado. Os seis respondem 200 sem `Location` |
| 10 | Canonical de `/entrar?redirect=...` | Confirmado para `%2Fpainel` e `%2Fpainel%2Feventos`: canonical e `og:url` `https://qinstante.com.br/entrar` |
| 11 | Header, hero e CTA | Confirmado no que o plano pede, com o achado 2 sobre a legibilidade do hero |
| 12 | Post real no Facebook e Sharing Debugger | 🔒 depois do deploy |
| 13 | Search Console e domínio canônico | 🔒 depois do deploy (§7 do `docs/PRE-PRODUCTION.md`) |

## Lacunas herdadas

| Lacuna | Origem | Veredito |
|--------|--------|----------|
| Igualdade entre o FAQ da tela e o `FAQPage` | handoff, revisão | Fechada de novo no build desta rodada: 5 de 5 perguntas e 5 de 5 respostas iguais |
| Bundle da home sem `rc-collapse` | handoff | Derrubada, como a revisão já tinha visto (item 4). Fica no follow-up do chunk de 810 KB |
| Search Console, Sharing Debugger e preview no WhatsApp | handoff, revisão | Continua aberta, depende do deploy. Simulei os robôs localmente pelo user-agent (`facebookexternalhit`, `WhatsApp`): a metadata vem no `<head>` com nome e capa. O comportamento real das plataformas não foi medido |
| Acordeão exclusivo (`name`) no Safari e no Firefox | plano, §5.4 | Continua aberta. Só o Chrome foi testado |
| Web sem suíte automatizada | revisão | Fora de escopo |

## Critérios de aceite: status por item

| Critério | Status | Meio |
|----------|--------|------|
| As cinco respostas do FAQ estão no HTML inicial da home | PASS | `curl` + script `node` |
| O texto do FAQ é idêntico na tela e no JSON-LD | PASS (5/5) | `curl` + script `node` |
| O FAQ funciona no celular, nos temas claro e escuro | PASS | browser, 375 px |
| O FAQ funciona pelo teclado | PASS | browser, 1440 px |
| O FAQ responde ao toque antes da hidratação | PASS | browser sem JS |
| A escolha feita antes da hidratação continua depois dela | PASS, com aviso em dev | browser + `pnpm dev` |
| Os quatro blocos JSON-LD passam no Schema Markup Validator | PASS | validator.schema.org |
| O Rich Results Test lê os dados estruturados da home | 🔒 não coberto (exige login) | browser |
| Cada página indexável tem canonical e `og:url` próprios | PASS | `curl` |
| Variações de `/entrar` consolidam no canonical | PASS | `curl` (anônimo e com cookie de sessão local) |
| `/entrar` e `/cadastro` têm descrição própria | PASS | `curl` |
| O magic link fica fora do índice | PASS | `curl` + browser |
| O preview do link do evento mostra o evento | PASS | `curl` com user-agent de robô |
| A página do evento continua de pé com a API fora do ar | PASS | `curl` |
| A página do evento fica fora do índice do Google | 🔒 parcial: `noindex` no HTML, no `<body>` para o Googlebot | `curl` + browser |
| A description da home cita os termos de busca | PASS (152 caracteres) | `curl` |
| O manifest é coerente e instalável | PASS | `curl` + `file` |
| Arquivos públicos não redirecionam o visitante anônimo | PASS | `curl` |
| Lighthouse SEO de 95 ou mais na home, em mobile | PASS (100) | Lighthouse 13.6.0 |
| Header, hero e CTA continuam como a feature de trial deixou | PASS | browser |

## Achados

| Sev. | Onde | O que foi medido | Sugestão |
|------|------|------------------|----------|
| 🟡 1 | `apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx` (metadata dinâmica) e `apps/web/next.config.ts` | Com o user-agent de um navegador ou do Googlebot, o `curl` em `/evento/<slug>?t=<token>` devolve um `<head>` sem `<title>`, sem `robots` e sem `og:*`: tudo vem por streaming dentro do `<body>`. No navegador, depois da hidratação, `document.head` continua sem essas tags e o `<meta name="robots">` segue no `<body>`. É o comportamento padrão do Next 16 para rota dinâmica; o regex `HTML_LIMITED_BOT_UA_RE` do Next só manda a metadata no `<head>` para robôs como `facebookexternalhit`, `WhatsApp`, `Twitterbot` e `Bingbot`, e o Googlebot fica de fora porque executa JS. Na `main`, a página do evento sai com `index, follow`, então isso não é regressão; mas o objetivo da spec de manter o evento fora do índice depende de o Google respeitar um `noindex` no `<body>`, e isso não dá para medir localmente | Mandar também o cabeçalho `X-Robots-Tag: noindex, nofollow` para `/evento/:path*` no `headers()` do `next.config.ts`, que vale para qualquer robô e não depende do streaming. A alternativa é incluir o Googlebot em `htmlLimitedBots`, o que bloqueia a resposta até a busca do evento terminar. Depois do deploy, a inspeção de URL do Search Console confirma |
| 🟡 2 | `apps/web/src/app/(home)/components/Home.tsx:107-131` (hero, commit `5ff1af7`) | A 375 px, a seção do hero vai de y=64 a y=748. O véu branco cai de 0,95 em y=269 para 0,6 em y=351 e some em y=406. O `h1` ocupa 5 linhas (y=128 a 328) e o parágrafo, 6 linhas (y=340 a 512); as três últimas linhas do parágrafo ficam sobre a foto sem véu, com texto escuro em cima de rosto e terno. No print, "na TV da festa e em um álbum colaborativo online. Eternize cada momento do seu grande dia." fica difícil de ler. O commit de SEO deixou o `h1` (61 caracteres contra 48) e o parágrafo (158 contra 88) mais longos que na `main`. Pela proporção, estimo que na `main` só a última linha do parágrafo passava da faixa do véu; não medi a `main` | Esticar o degradê no celular (por exemplo, transparente só a partir de 60%) ou encurtar o parágrafo no mobile. Antes do merge, se o hero importa para a conversão da campanha |
| 🟢 3 | `apps/web/src/app/(home)/components/Faq/index.tsx:8-12` | Aviso de hidratação em `pnpm dev` quando o visitante abre ou fecha uma pergunta antes de o React hidratar (item 3). Não aparece em produção e não muda o DOM | Opcional: `suppressHydrationWarning` no `<details>` |
| 🟢 4 | `InstagramEmbed` na home | O componente gera um id aleatório no servidor e outro no cliente, e o `pnpm dev` acusa o mismatch em toda carga da home, com ou sem FAQ | Fora do escopo; anterior a esta feature |

## Fora do escopo (anterior à feature, para o BACKLOG)

- O `ThemeToggleButton` flutuante da home e do magic link aparece no snapshot de acessibilidade como `button`
  sem nome.
- `/entrar` tem dois headings de nível 1 no snapshot de acessibilidade ("Qinstante" e "Não tem conta?
  Cadastre-se"). Não conferi a `main`.

## Lighthouse

`CHROME_PATH` apontando para o Chrome for Testing 153.0.8010.12 do cache do Playwright, Node 22.13.0 (o npm avisou
que o Lighthouse 13.6 pede Node 22.19 ou mais; rodou mesmo assim), sobre o `next start` do build desta rodada, sem
`NEXT_PUBLIC_APP_URL`:

    npx --yes lighthouse@13 http://localhost:3000/ --only-categories=seo --form-factor=mobile \
      --chrome-flags="--headless=new" --output=json --output-path=/tmp/qseo-lh/home-A.json --quiet

Nota SEO: 100. As dez auditorias automáticas passaram: `is-crawlable`, `document-title`, `meta-description`,
`http-status-code`, `link-text`, `crawlable-anchors`, `robots-txt`, `image-alt`, `hreflang` e `canonical`.
`structured-data` é manual e ficou com o validator. Nenhum aviso de execução.

## Evidências

### HTML do build de produção (`curl` anônimo)

| Rota | `robots` | canonical | `og:url` | description |
|------|----------|-----------|----------|-------------|
| `/` | `index, follow` | `https://qinstante.com.br` | `https://qinstante.com.br` | a da home, 152 caracteres |
| `/entrar`, `?redirect=%2Fpainel`, `?redirect=%2Fpainel%2Feventos` | `index, follow` | `https://qinstante.com.br/entrar` | `https://qinstante.com.br/entrar` | 111 caracteres |
| `/cadastro` | `index, follow` | `https://qinstante.com.br/cadastro` | `https://qinstante.com.br/cadastro` | 135 caracteres |
| `/entrar/magic` e `?token=invalido` | `noindex, nofollow` | nenhum | nenhum | "Validando seu link de acesso ao Qinstante." |
| `/evento/<slug>?t=<token>` e `/fotos`, robô de preview | `noindex, nofollow` | nenhum | nenhum | com o nome do evento; sem a API, a genérica |

Outras medições do mesmo build:

- Home: título "Qinstante — Fotos colaborativas para casamentos e eventos"; `og:image` e `twitter:image` no logo;
  `theme-color` `#FAFAFA` e `#1C1B19`; um `h1`; nenhum `ant-collapse`. Os quatro blocos JSON-LD vêm em dois
  `<script type="application/ld+json">`: `Organization` e `WebSite` num, `SoftwareApplication` e `FAQPage` no outro.
- FAQ: cinco `<details name="faq">`, só o primeiro com `open`; 5 de 5 perguntas e 5 de 5 respostas iguais ao
  `FAQPage`.
- Manifest: `theme_color` e `background_color` `#FAFAFA`; ícones `qinstante-192.png` (`sizes` `192x192`, arquivo
  192 x 192) e `qinstante.png` (`512x512`, arquivo 512 x 512).
- robots.txt: `Allow: /`, `Disallow: /painel`, `Disallow: /api`, `Host` e `Sitemap` em `https://qinstante.com.br`.
  Sitemap: `/`, `/entrar` e `/cadastro`.
- Com um cookie `accessToken` local, sem assinatura e com `sub` fictício, `/entrar` e `/cadastro` respondem 307 para
  `/painel`; `/entrar?redirect=%2Fpainel%2Feventos` vai para `/painel?redirect=%2Fpainel%2Feventos`. `/` e
  `/entrar/magic` respondem 200. `/painel` anônimo responde 307 para `/entrar?redirect=%2Fpainel`.

### Navegador

Os prints ficam em `test/e2e/`, que o `.gitignore` descarta; o texto abaixo é a prova. Comandos do
`agent-browser` em sequência, Chrome for Testing 149, sobre o build de produção (exceto o item do console, em
`pnpm dev`).

| Print | O que mostra |
|-------|--------------|
| `01-faq-mobile-claro-inicial.png` | 375 px, claro. Primeira pergunta aberta com a seta para cima, quatro fechadas com a seta para baixo. Cartões de 328 px de largura, fundo branco, borda dourada clara; linha de toque do `summary` entre 56 e 104 px de altura |
| `02-faq-mobile-claro-terceira-aberta.png` | Tocar na 3ª pergunta abriu a resposta "Você recebe o QR code na hora, assim que o pagamento é confirmado..." e fechou a 1ª. Tocar de novo na 3ª fechou todas |
| `03-faq-mobile-escuro-segunda-aberta.png` | Escuro, 2ª pergunta aberta. Cartão `#1C1B19`, pergunta `#FAFAFA` (16,49:1), resposta em 80% de `#FAFAFA` (10,85:1), borda dourada a 30%. No claro, a pergunta `#1C1B19` dá 17,21:1 e a resposta, 9,02:1. Depois do reload, a classe `dark` e o `theme-store` no `localStorage` continuam, e a 1ª pergunta volta a abrir |
| `04-faq-desktop-escuro-foco-teclado.png` | 1440 px, escuro. Foco por teclado na 4ª pergunta, anel dourado de 2 px acompanhando o `rounded-xl`; Enter abriu a 4ª e fechou as outras |
| `05-faq-desktop-claro-foco-teclado.png` | 1440 px, claro. Anel `#A88432` na 3ª; Enter abriu a 3ª e fechou a 4ª |
| `06-magic-link-token-invalido-mobile-claro.png` | 375 px. Cartão branco com a mensagem de link inválido e "Pedir um novo link" sublinhado em dourado |
| `07-faq-mobile-sem-js-quinta-aberta.png` | JavaScript desligado. A 5ª pergunta aberta ("Você pode falar com o nosso suporte pelo e-mail ...") e a 1ª fechada pelo `name` nativo |
| `08-schema-validator-home.png` | validator.schema.org: "Detectado: 0 erros, 0 avisos, 4 itens" |

Sem print, de propósito: o hero e a página do evento mostram a foto de um casal (o hero do site, também usada como
capa do evento de QA). O que vi ali está descrito no achado 2 e no item 5.

Duas tentativas descartadas, para quem repetir: bloquear scripts por rota de rede não desliga o JS, porque os
chunks vieram do cache e a página hidratou; e cliques logo depois da carga erram o alvo enquanto o embed do
Instagram muda o layout. A sessão nova com `--blink-settings=scriptEnabled=false` e a rolagem até o FAQ antes de
clicar resolveram as duas.

## Ambiente

Todas as portas (3000, 4000, 5438, 8025, 1025, 5555) estavam livres no início. Não reutilizei nada do usuário.

| Serviço | Como subi | Como derrubei |
|---------|-----------|---------------|
| Postgres + Mailpit | `POSTGRES_VOLUME_PATH=/tmp/qinstante-seo-pgdata pnpm db:up`, depois de conferir `name: qinstante` no `docker compose config`; `pnpm db:migrate` (todas as migrations, até `20260615010715_trial_event_and_magic_link`) e `pnpm --filter @qinstante/api seed:run` | `pnpm db:down`; removi o volume anônimo `24673e10…` que o container criou e o diretório `/tmp/qinstante-seo-pgdata` |
| Dados de QA | SQL direto no container: dois eventos `in_progress` do usuário do seed ("Casamento QA SEO", com capa; "Aniversario QA sem capa"), uma linha em `file` apontando para `http://localhost:3000/images/home/couple-h.png`, dois `event_config` e um acesso de convidado | apagados com o volume |
| API | `NEW_RELIC_ENABLED=false pnpm --filter @qinstante/api dev` | `kill` nos PIDs da árvore (pnpm, nest, node) |
| Web, produção | `pnpm --filter @qinstante/web start`, duas vezes | `kill` nos PIDs da árvore |
| Web, desenvolvimento | `pnpm --filter @qinstante/web dev`, só para o item 3 | `kill` nos PIDs da árvore |

No fim, as seis portas estavam livres, nenhum container `events_mvp-*` existia e `comanda10-database`,
`comanda10-redis` e `comanda10-rabbitmq` continuavam de pé. As sessões do `agent-browser` foram fechadas.

## Estado de dev alterado

- Banco: nada sobrou; o volume foi apagado.
- `pnpm db:migrate` rodou `prisma generate` de novo (mesmo schema).
- `apps/web/.next` tem o build de produção desta rodada e `apps/web/.next/dev`, do `next dev`. Nenhum dos dois é
  versionado.
- S3 e Stripe: nada. A capa do evento de QA é só uma linha no banco apontando para uma imagem pública da própria
  web; não houve upload.
- Serviços externos: colei o JSON-LD público da home no validator.schema.org e no Rich Results Test.
- O Lighthouse ficou no cache do `npx` (`~/.npm/_npx`), fora do repositório.

## Follow-ups

Quem registra no `specs/BACKLOG.md` é o `/spec --sync`.

1. Cabeçalho `X-Robots-Tag: noindex, nofollow` em `/evento/:path*` (achado 1).
2. Legibilidade do parágrafo do hero a 375 px (achado 2).
3. `suppressHydrationWarning` no `<details>` do FAQ, opcional (achado 3).
4. Id aleatório do `InstagramEmbed` gerando mismatch de hidratação (achado 4).
5. Já listados pela revisão: o chunk de 810 KB com o barrel do antd na home, a arte OG de 1200x630 e as duas meta
   robots de `/_not-found`.
6. Para o `/spec --sync`: trocar o critério, a regra e o sinal de pronto do `og:url` do evento pela decisão DS1, como
   o `review.md` descreve.

## Reteste (rodada de correção, 2026-10-29)

- **Escopo:** os dois commits da rodada de correção, `1fa0b57` (`X-Robots-Tag` em `/evento/:path*`) e `d3f7afc` (véu do hero
  no celular), e a lista "Verificar no `/test`" da seção "Revisão da rodada de correção" do
  [`../review/review.md`](../review/review.md), itens 1 a 6. Rodei na mesma sessão de ambiente e navegador do reteste do
  trial.
- **Branch:** `api/feat/trial-event-and-passwordless-auth`. Não criei commit nem branch, e nenhum arquivo de código mudou
  nesta etapa.
- **Veredito:** os dois achados 🟡 da primeira rodada estão resolvidos. O cabeçalho chega em toda página de evento e só
  nela, e o parágrafo do hero ficou legível de 320 a 414 px. A medição achou um problema novo, causado pelo texto mais
  longo do hero (`5ff1af7`): no celular, o cartão da demonstração cobre o botão "Ver como funciona" e o toque no centro
  dele cai no cartão. Isso reprova o critério "Header, hero e CTA continuam como a feature de trial deixou", e o
  `STATE.md` passa a `test = blocked`. Entre 768 e 1440 px, o fim do parágrafo fica sobre a foto quase sem véu; ficou
  registrado como achado, sem correção, como a revisão pediu.

### Gates

Os mesmos do reteste do trial ([`../../trial-event-and-passwordless-auth/test/report.md`](../../trial-event-and-passwordless-auth/test/report.md)):
`pnpm check` saiu 0 (lint da web com 0 erros e os 2 avisos antigos, typecheck ok, 190 testes unit da API), e o build de
produção da web, rodado de novo fora do turbo antes do `next start`, saiu 0 com 15 páginas estáticas. O typecheck da web
não rodou em paralelo com o build.

### Verificar no `/test` da rodada: veredito por item

| # | Item | Veredito | O que medi |
|---|------|----------|------------|
| 1 | Parágrafo do hero a 320, 360, 375 e 414 px, claro e escuro | Confirmado | O `<p>` termina a 69,7%, 65,5%, 65,5% e 61,8% da altura do `#inicio`, abaixo dos 70% pedidos; a 320 px a folga é de 0,3 ponto, uns 2 px. O véu ali vale 0,85 ou mais. O contraste do texto sobre o véu e a foto ficou acima de 10:1 em toda linha do parágrafo, nos dois temas (tabela abaixo). Nos prints não aparece faixa marcada: o véu termina atrás dos botões |
| 2 | Quanto da foto aparece no celular | Medido, decisão do usuário | Tabela abaixo. A 375 px, a foto aparece com véu abaixo de 0,5 numa faixa de 59 px, atrás de "Criar meu evento", e sem véu nenhum em 11 px antes do cartão, mais as margens de 16 px dos lados do cartão. Atrás do texto, a foto fica com 5% a 15% de intensidade |
| 3 | Faixa de 768 a 1023 px | Achado 🟡 | A 768, 820 e 1000 px, o hero tem 660 px, o `h1` ocupa 3 linhas e o `<p>`, 4 linhas, de 33,3% a 50,9% da altura. O `<p>` passa dos 42% e termina depois dos 50%, onde o véu já é transparente. A última linha ("do seu grande dia.") fica sobre véu de 0,27 e chega a 2,27:1 no claro e 2,51:1 no escuro a 768 px |
| 4 | Desktop, 1024, 1280 e 1440 px | Achado 🟡, decisão do usuário | Mesma geometria do item 3 nas três larguras. A última linha cai a 1,99:1 (1024 px, claro) e 1,63:1 (1440 px, claro). Nos prints de 1440 px, "do seu grande dia." fica em cima da testa do noivo e do cabelo da noiva. O problema vem do `5ff1af7`, que alongou o texto |
| 5 | Cabeçalho com API e banco de pé | Confirmado | Tabelas abaixo |
| 6 | Search Console e Sharing Debugger | 🔒 depois do deploy | |

**Hero no celular, build de produção.** Mantive a barra de rolagem fora da conta (`scrollbar-width: none`), como num
celular. "Faixa com véu < 0,5" vai do ponto em que o véu cai abaixo de 0,5 até o topo do cartão da demonstração; "faixa
sem véu" vai do fim do véu (82%) até o mesmo topo.

| Largura | Hero | `h1` | `<p>` (fim) | Véu no fim do `<p>` | Faixa com véu < 0,5 | Faixa sem véu | "Ver como funciona" coberto pelo cartão |
|---------|------|------|-------------|---------------------|---------------------|---------------|------------------------------------------|
| 320 px | 780 px | 6 linhas | 544 px (69,7%) | 0,85 | 83 px | 28 px | 32 de 42 px |
| 360 px | 684 px | 5 linhas | 448 px (65,5%) | 0,86 | 59 px | 11 px | 32 de 42 px |
| 375 px | 684 px | 5 linhas | 448 px (65,5%) | 0,86 | 59 px | 11 px | 32 de 42 px |
| 414 px | 660 px | 4 linhas | 408 px (61,8%) | 0,87 | 53 px | 7 px | 16 de 42 px |

**Contraste do parágrafo sobre o véu e a foto.** O navegador não entrega o pixel da tela, então compus a conta num
canvas: desenhei a imagem carregada pelo `<img>` do hero com o mesmo `object-cover` e `object-position` (50% 5%),
apliquei o véu de cada linha conforme a altura e o texto com 90% de opacidade por cima, e calculei a razão da WCAG em
pontos a cada 3 px ao longo de cada linha. A tabela mostra o pior ponto, o percentil 10 e a mediana da linha mais fraca.
É conta sobre a imagem real, não leitura da tela.

| Largura | Tema | Pior linha (topo, em % do hero) | Mínimo | P10 | Mediana |
|---------|------|---------------------------------|--------|-----|---------|
| 320 px | claro / escuro | 64,5% / 60,9% | 10.09 / 10.87 | 10.14 / 11.07 | 10.54 / 13.09 |
| 375 px | claro / escuro | 59,5% / 59,5% | 10.23 / 10.69 | 10.30 / 11.16 | 10.60 / 13.04 |
| 414 px | claro / escuro | 55,6% / 51,4% | 10.45 / 11.00 | 10.53 / 11.42 | 11.13 / 12.21 |
| 768 px | claro / escuro | 44,7% (última linha) | 2.27 / 2.51 | 3.26 / 2.81 | 5.91 / 4.66 |
| 1024 px | claro / escuro | 44,7% (última linha) | 1.99 / 2.47 | 3.61 / 2.78 | 6.01 / 4.61 |
| 1440 px | claro / escuro | 44,7% (última linha) | 1.63 / 2.31 | 3.04 / 3.09 | 4.36 / 6.69 |

Entre 768 e 1440 px, a penúltima linha (topo a 40,5%, véu 0,59) também tem pontos abaixo de 4.5:1: mínimo entre 3.56 e
4.42. A primeira linha fica entre 6.53 e 7.05 no pior ponto.

**Cabeçalho.** Build de produção com a API e o banco de pé, `curl -s -o /dev/null -D -` (GET):

| Rota | User-agent | Status | `X-Robots-Tag` |
|------|------------|--------|----------------|
| `/evento/retest-rede-2?t=<token>` e `/evento/retest-rede-2/fotos?t=<token>` (com capa) | anônimo, Googlebot, `facebookexternalhit/1.1`, `WhatsApp/2.23.20.0` | 200 | `noindex, nofollow` |
| `/evento/retest-ana-e-joao?t=<token>` (sem capa) | anônimo, `facebookexternalhit/1.1`, `WhatsApp/2.23.20.0` | 200 | `noindex, nofollow` |
| `/`, `/entrar`, `/cadastro`, `/entrar/magic` | anônimo | 200 | nenhum |
| `/painel/eventos` | anônimo | 307 para `/entrar?redirect=%2Fpainel%2Feventos` | nenhum |
| `/eventos-qualquer` | anônimo | 404 | nenhum |
| `/sitemap.xml`, `/robots.txt` | anônimo | 200 | nenhum |

`<head>` com `facebookexternalhit/1.1` e com `WhatsApp/2.23.20.0` (os dois iguais):

| Página | `<title>` | `robots` | description | `og:image` e `twitter:image` | `og:url` e canonical |
|--------|-----------|----------|-------------|------------------------------|----------------------|
| evento com capa e `/fotos` | "Retest Rede \| Qinstante" | `noindex, nofollow` | "Envie e veja as fotos do evento Retest Rede em tempo real no Qinstante." | a URL da capa | nenhum |
| evento sem capa | "Retest Ana & João \| Qinstante" | `noindex, nofollow` | "Envie e veja as fotos do evento Retest Ana & João em tempo real no Qinstante." | o logo, `https://qinstante.com.br/_next/static/media/qinstante.ea158c9f.png` | nenhum |

A capa do evento de QA é uma linha em `file` apontando para uma imagem pública da própria web; não houve upload.

**Lighthouse.** `npx --yes lighthouse@13 http://localhost:3000/ --only-categories=seo --form-factor=mobile
--chrome-flags="--headless=new"`, com `CHROME_PATH` no Chrome for Testing 153 do cache do Playwright (`chromium-1243`) e
Node 22.13.0 (o npm repetiu o aviso de que o Lighthouse 13.6 pede 22.19). Nota SEO: 100. As dez auditorias automáticas
passaram; `structured-data` é manual. Nenhum aviso de execução.

### Achados

| Sev. | Onde | O que medi | Sugestão |
|------|------|------------|----------|
| 🟡 | `apps/web/src/app/(home)/components/Home.tsx:111` (hero, `pt-8 pb-20`) e `:139` (`#demonstracao`, `-mt-28 sm:-mt-36`), texto do `5ff1af7` | Com o texto atual, o título, o parágrafo e os botões ocupam o hero inteiro no celular (o hero cresce para 684 px a 360 e 375 px e para 780 px a 320 px), e o cartão da demonstração, que sobe 112 px, cobre 32 dos 42 px de "Ver como funciona" a 320, 360 e 375 px e 16 px a 414 px. A 320, 360 e 375 px, `elementFromPoint` no centro do botão devolve o cartão: o toque não chega ao botão. Troquei o `h1` e o parágrafo pelo texto da `main` no próprio DOM e medi de novo: o botão fica inteiro visível nas quatro larguras, com o hero em 660 px | Aumentar o espaço abaixo dos botões no celular para pelo menos 128 px (`pb-32` abaixo de `sm`) ou subir menos o cartão no celular. Conferir também de 640 a 767 px, onde o cartão sobe 144 px (`sm:-mt-36`) e eu não medi |
| 🟡 | `Home.tsx:109-110` (véus, faixa `md:`) | De 768 a 1023 px, o fim do parágrafo fica sobre véu de 0,27, com pontos a 2,27:1 | Trocar `md:` por `lg:` nos dois véus, como a revisão sugeriu: com o véu do celular, o fim do parágrafo (50,9%) fica sob véu de 0,85 ou mais |
| 🟡 | `Home.tsx:109-110`, a partir de 1024 px | Mesma geometria: a última linha chega a 1,63:1 a 1440 px no claro | Decisão do usuário, porque mexe no desktop. Esticar o véu `lg:` até uns 55% ou encurtar o parágrafo no desktop |
| 🟢 | cabeçalho da home a 320 px | O logo termina em x=103 e "Fazer login" começa em x=103: os dois encostam, sem sobrepor e sem rolagem horizontal. Não conferi a `main` | Opcional |

### Critérios de aceite: o que mudou

| Critério | Antes | Agora | Meio |
|----------|-------|-------|------|
| A página do evento fica fora do índice do Google | 🔒 parcial | PASS local: `X-Robots-Tag: noindex, nofollow` em todo `/evento/*`, para qualquer user-agent. A inspeção do Search Console continua para depois do deploy | `curl` com API e banco |
| Header, hero e CTA continuam como a feature de trial deixou | PASS | FALHOU no celular: "Ver como funciona" coberto pelo cartão de 320 a 414 px | browser, `elementFromPoint`, comparação com o texto da `main` |
| O preview do link do evento mostra o evento | PASS | PASS de novo, agora com o cabeçalho junto | `curl` com user-agent de robô |
| Lighthouse SEO de 95 ou mais na home, em mobile | PASS (100) | PASS (100) | Lighthouse 13.6.0 |

Os outros critérios não foram medidos de novo: os dois commits da rodada não tocam FAQ, JSON-LD, canonical, manifest nem
arquivos públicos.

### Lacunas da rodada

| Lacuna | Veredito |
|--------|----------|
| Hero abaixo de 375 px e entre 768 e 1023 px (revisão) | Fechada com medição: abaixo de 375 px passa; de 768 a 1023 px virou achado |
| Nome e capa de evento real no `<head>` com o cabeçalho (handoff) | Fechada |
| `noindex` do evento no índice do Google | Continua para depois do deploy (Search Console) |
| Faixa de 640 a 767 px | Aberta: não medi; entra no repro do achado do botão coberto |

### Evidências do navegador

Os prints ficam em `test/e2e/`, que o `.gitignore` descarta; o texto acima é a prova. Desta vez tirei print do hero,
como a revisão pediu para a decisão sobre a foto. O hero usa a foto de banco de imagens do próprio site, com um casal
que não é usuário nem convidado.

| Print | O que mostra |
|-------|--------------|
| `r1-01-hero-375-claro.png` | 375 px, claro. Parágrafo inteiro legível sobre o véu branco, foto quase sumida atrás do texto e aparecendo atrás de "Criar meu evento". De "Ver como funciona" só se vê a borda de cima, encostada no cartão da demonstração |
| `r1-02-hero-320-claro.png` | 320 px, claro. `h1` em 6 linhas e parágrafo em 7, legíveis; "Criar meu evento" visível; "Ver como funciona" coberto pelo cartão |
| `r1-03-hero-320-escuro.png` | 320 px, escuro. Texto branco legível sobre o véu escuro; mesma cobertura do segundo botão |
| `r1-04-hero-375-escuro.png` | 375 px, escuro. Igual ao claro, com a foto um pouco mais visível em volta de "Criar meu evento" |
| `r1-05-hero-768-claro.png` | 768 px, claro. "TV da festa e em um álbum colaborativo online. Eternize cada momento" e "do seu grande dia." sobre o cabelo e o rosto do casal, com o véu já fraco |
| `r1-06-hero-1024-claro.png` | 1024 px, claro. Mesma posição do texto que a 768 px |
| `r1-07-hero-1440-claro.png` | 1440 px, claro. "do seu grande dia." em cima da testa do noivo, a parte mais difícil de ler |
| `r1-08-hero-768-escuro.png` | 768 px, escuro. Texto branco sobre os rostos; a última linha perde contraste onde a pele é clara |
| `r1-09-hero-1024-escuro.png` | 1024 px, escuro. Igual a 768 px |
| `r1-10-hero-1440-escuro.png` | 1440 px, escuro. A última linha sobre a testa do noivo |

### Ambiente e estado de dev

O mesmo do reteste do trial: Postgres e Mailpit num volume temporário, API com a flag do trial ligada, `next dev` para os
fluxos do trial e depois `next start` sobre o build de produção para esta rodada, nunca os dois na 3000 ao mesmo tempo.
Tudo foi derrubado pelo PID no fim, o volume anônimo e o diretório temporário foram apagados, as portas 3000, 4000,
5438, 8025, 1025 e 5555 ficaram livres e `comanda10-database`, `comanda10-redis` e `comanda10-rabbitmq` continuaram de
pé. Sem upload ao S3 e sem sessão na Stripe. O Lighthouse ficou no cache do `npx`, e o `apps/web/.next` ficou com o build
de produção desta rodada; nenhum dos dois é versionado.

### Follow-ups

1. Botão "Ver como funciona" coberto pelo cartão da demonstração no celular (achado 🟡, reprova o critério do hero).
2. Véu do hero de 768 a 1023 px: trocar `md:` por `lg:` (achado 🟡).
3. Legibilidade do fim do parágrafo do hero a partir de 1024 px, decisão do usuário (achado 🟡).
4. Inspeção de URL do Search Console e Sharing Debugger depois do deploy.

## Reteste 2 (hero, 2026-10-29)

- **Escopo:** o commit `8edbcfa` (`fix(web): clear the hero buttons from the demo card and stretch the desktop veil`),
  que mudou só `Home.tsx`: o conteúdo do hero passou a `pb-32 sm:pb-40`, e o véu a partir de 768 px passou a 0,95
  em 30%, 0,85 em 55% e transparente em 68%. Medi os itens 1 a 6 da seção "Revisão da segunda rodada" do
  [`../review/review.md`](../review/review.md).
- **Branch:** `api/feat/trial-event-and-passwordless-auth`. Não criei commit nem branch, e nenhum código mudou nesta
  etapa.
- **Veredito:** os três achados 🟡 do reteste anterior estão resolvidos. "Ver como funciona" fica inteiro tocável de
  320 a 1440 px, e o parágrafo do hero passa de 10:1 no pior ponto em todas as larguras medidas, de 320 a 1920 px. O
  critério "Header, hero e CTA continuam como a feature de trial deixou" volta a passar, e o `STATE.md` passa a
  `test = done`. Ficam duas decisões visuais para o usuário (A e B, abaixo), que não reprovam nenhum critério.

### Gates

Só o build de produção da web, `pnpm --filter @qinstante/web build`: saída 0, compilado em 65 s, 15 páginas
estáticas. O HTML pré-renderizado da home tem `pb-32 sm:pb-40`. Não rodei o `pnpm check`: o `/review` rodou sobre a
mesma árvore, e o commit não mudou nada fora de `Home.tsx`. Não precisei de API nem de banco.

### Verificar no `/test`: veredito por item

| # | Item | Veredito | O que medi |
|---|------|----------|------------|
| 1 | "Ver como funciona" tocável e folga até o cartão | Confirmado | Tabela abaixo. Nas dez larguras e nos dois temas, `elementFromPoint` no centro e nos quatro cantos devolve o próprio botão; "Criar meu evento" também. Folga de 16 px no celular, 106 px de 640 a 767 px e 82 px de 768 a 1440 px |
| 2 | Altura do `#inicio` | Confirmado | 828, 732, 732 e 692 px a 320, 360, 375 e 414 px; 660 px de 640 a 1440 px; 800 px a 1920 px. Tudo igual ao previsto |
| 3 | Parágrafo de 768 px para cima | Confirmado | Véu de 0,866 no fim do `<p>` (50,9% da altura) de 768 a 1440 px e 0,902 a 1920 px (42%). Pior ponto da última linha entre 10.43 e 10.79:1 (antes chegava a 1.63:1) |
| 4 | Parágrafo no celular | Confirmado | O `<p>` termina a 65,7%, 61,2%, 61,2% e 59% da altura a 320, 360, 375 e 414 px, sob véu de 0,86 a 0,88. Pior ponto entre 10.32 e 11.22:1 |
| 5 | Decisão A: foto de 640 a 767 px | Medido, decisão do usuário | Abaixo |
| 6 | Decisão B: véu sobre os rostos no desktop | Medido, decisão do usuário | Abaixo |

**Botões e cartão.** Barra de rolagem fora da conta abaixo de 768 px, como num celular ou tablet; de 768 px para cima,
a barra clássica do Chrome headless (15 px) fica. Antes de medir, centralizei o botão na tela. Os cantos são testados a
5 px da borda: o botão tem raio de 8 px, e um ponto a 2 px do canto cai fora da curva, no `div` dos botões. Com 2 px,
dois cantos "falhavam" por isso, sem nenhum elemento por cima.

| Largura | `#inicio` (previsto) | "Ver como funciona" (topo e fundo no hero) | Centro + 4 cantos | Topo do cartão | Folga |
|---------|----------------------|--------------------------------------------|-------------------|----------------|-------|
| 320 px | 828 px (828) | 658 a 700 px | 5 de 5 | 716 px | 16 px |
| 360 px | 732 px (732) | 562 a 604 px | 5 de 5 | 620 px | 16 px |
| 375 px | 732 px (732) | 562 a 604 px | 5 de 5 | 620 px | 16 px |
| 414 px | 692 px (692) | 522 a 564 px | 5 de 5 | 580 px | 16 px |
| 640, 700 e 767 px | 660 px (660) | 368 a 410 px, ao lado de "Criar meu evento" | 5 de 5 | 516 px | 106 px |
| 768, 1024 e 1440 px | 660 px (660) | 392 a 434 px | 5 de 5 | 516 px | 82 px |
| 1920 px | 800 px (800) | 392 a 434 px | não pedido | 656 px | 222 px |

Os números são os mesmos no claro e no escuro.

**Contraste do parágrafo.** Mesmo método do reteste anterior: a imagem que o `<img>` carregou, desenhada num canvas com o
mesmo `object-cover` e `object-position`, o véu de cada altura e o texto com 90% de opacidade por cima, com a razão da
WCAG em pontos a cada 3 px por linha. É conta sobre a imagem real, não leitura da tela.

| Largura | Linhas | Pior linha (topo, véu) | Mínimo claro / escuro | Mediana claro / escuro |
|---------|--------|------------------------|-----------------------|------------------------|
| 320 px | 7 | 60,7%, 0,87 (claro); 50,6%, 0,90 (escuro) | 10.32 / 11.18 | 10.81 / 13.08 |
| 360 e 375 px | 5 | 55,6%, 0,89 (claro); 51,8%, 0,90 (escuro) | 10.44 / 11.04 | 10.61 / 12.81 |
| 414 px | 5 | 53%, 0,89 | 10.67 / 11.22 | 10.91 / 13.17 |
| 640, 700 e 767 px | 3 | 41,1%, 0,93 | 11.32 / 11.71 | 11.92 / 12.44 |
| 768 px | 3 | última linha, 44,7%, 0,88 | 10.63 / 10.79 | 11.57 / 11.70 |
| 1024 px | 3 | última linha, 44,7%, 0,88 | 10.59 / 10.76 | 11.59 / 11.70 |
| 1440 px | 3 | última linha, 44,7%, 0,88 | 10.43 / 10.57 | 11.21 / 12.28 |
| 1920 px | 3 | última linha, 36,9%, 0,92 | 11.08 / 11.33 | 11.61 / 12.68 |

### Decisão A: quanto de foto aparece de 640 a 767 px

Abaixo de 768 px vale o véu do celular. A 640, 700 e 767 px o hero tem 660 px e o cartão começa a 516 px (78,2%),
onde o véu ainda é 0,27: a foto nunca aparece sem véu. O véu cai abaixo de 0,5 a 495 px, o que deixa 21 px de foto
mais visível logo acima do cartão, e dos lados do cartão sobram duas faixas de 16 px de foto até o fim do hero
(144 px de altura). Atrás do texto, a foto fica com 1% a 9% de intensidade.

Nos prints (`r2-01` a `r2-06`), o casal aparece como uma silhueta clara atrás do título e do parágrafo, no claro, e
como uma silhueta escura no escuro. Os rostos ficam na altura do parágrafo e quase não se distinguem. A foto ganha
nitidez só abaixo dos botões: a renda do vestido, o paletó e o lenço do bolso do noivo, numa faixa curta antes do
cartão, e as velas desfocadas nas margens laterais. Quem achar pouca foto tem a saída que a revisão já registrou:
trocar `md:` por `sm:` nos dois véus.

### Decisão B: véu sobre os rostos no desktop

Calculei a altura dos rostos a partir de pontos que marquei na imagem original (1536 x 1024 px: topo das cabeças a
150 px, olhos a 360, bocas a 435, queixos a 495), levados ao hero pelo mesmo `object-cover`. A marcação dos pontos é
estimativa minha olhando a foto.

| Largura | Hero | Olhos (véu) | Bocas (véu) | Queixos (véu) | Foto sem véu acima do cartão |
|---------|------|-------------|-------------|---------------|------------------------------|
| 1024 px | 660 px | 35,7% (0,93) | 43,2% (0,90) | 49,2% (0,87) | 67 px, mais 16 px dos lados do cartão |
| 1440 px | 660 px | 48,4% (0,88) | 58,9% (0,59) | 67,4% (0,04) | 67 px, mais 201 px dos lados do cartão |
| 1920 px | 800 px | 52,9% (0,86) | 64,5% (0,23) | 73,8% (0) | 112 px, mais 441 px dos lados do cartão |

O que os prints mostram (`r2-07` a `r2-12`):

- **1024 px:** o rosto inteiro fica atrás do véu. No claro, o casal vira uma silhueta lavada de branco atrás do
  texto; no escuro, uma silhueta apagada. A foto só aparece com cor abaixo dos botões: vestido, camisa, gravata
  borboleta e o lenço do bolso.
- **1440 px:** testa e olhos ficam lavados, os sorrisos aparecem pela metade logo acima dos botões, e queixos,
  pescoço e ombros aparecem nítidos entre os botões e o cartão, junto com as luzes desfocadas dos lados. No claro dá
  para ver uma linha horizontal na altura de 55% do hero, nas laterais, onde o véu passa a cair mais rápido; no
  escuro ela quase não aparece.
- **1920 px:** é a largura em que a foto mais aparece. Os olhos continuam sob o véu, mas os sorrisos e o resto do rosto
  aparecem nítidos abaixo dos botões, e o cartão começa na altura dos ombros.

A escolha que a revisão deixou para o usuário continua: aceitar os rostos lavados, sobretudo de 1024 a 1279 px, ou
encurtar o parágrafo no desktop, o que mexe na copy e é decisão de SEO.

### Critérios de aceite: o que mudou

| Critério | Antes | Agora | Meio |
|----------|-------|-------|------|
| Header, hero e CTA continuam como a feature de trial deixou | FALHOU no celular | PASS: os dois botões tocáveis por inteiro de 320 a 1440 px, com o cartão a 16 px ou mais | browser, `elementFromPoint` no centro e nos cantos |

### Achados

| Sev. | Onde | O que medi | Sugestão |
|------|------|------------|----------|
| 🟢 | `Home.tsx:109-110`, véu `md:` no claro | Linha horizontal visível nas laterais, na altura de 55% do hero, onde o degradê muda de inclinação (de 0,85 para transparente em 13% da altura). Reparei a 1024, 1440 e 1920 px no claro; no escuro ela quase não aparece | Opcional: mais uma parada intermediária para suavizar a curva |

### Evidências do navegador

Os prints ficam em `test/e2e/`, que o `.gitignore` descarta; o texto acima é a prova. Eles mostram a foto de banco de
imagens do hero do site, não usuário nem convidado.

| Print | O que mostra |
|-------|--------------|
| `r2-01-hero-640-claro.png` | 640 px. Título em 3 linhas e parágrafo em 3, legíveis; os dois botões lado a lado; foto lavada atrás do texto e um pouco mais visível entre os botões e o cartão |
| `r2-02-hero-700-claro.png` | 700 px. Igual ao de 640 px |
| `r2-03-hero-767-claro.png` | 767 px. Igual, com o título mais largo |
| `r2-04-hero-640-escuro.png` | 640 px, escuro. Texto branco legível, casal como silhueta escura |
| `r2-05-hero-700-escuro.png` | 700 px, escuro. Igual ao de 640 px |
| `r2-06-hero-767-escuro.png` | 767 px, escuro. Paletó e lenço do bolso aparecem logo acima do cartão |
| `r2-07-hero-1024-claro.png` | 1024 px. Rostos lavados de branco atrás do texto; vestido e paletó com cor abaixo dos botões |
| `r2-08-hero-1440-claro.png` | 1440 px. Sorrisos pela metade acima dos botões, queixos e ombros nítidos abaixo; linha do véu visível nas laterais a 55% |
| `r2-09-hero-1920-claro.png` | 1920 px (janela de 1080 px de altura). Hero de 800 px; sorrisos nítidos abaixo dos botões; a linha do véu a 55% atravessa a foto logo abaixo dos botões |
| `r2-10-hero-1024-escuro.png` | 1024 px, escuro. Rostos apagados atrás do texto |
| `r2-11-hero-1440-escuro.png` | 1440 px, escuro. Testa e olhos escurecidos, sorrisos visíveis acima dos botões |
| `r2-12-hero-1920-escuro.png` | 1920 px, escuro. Metade de baixo dos rostos nítida, cartão na altura dos ombros |

### Ambiente

As portas 3000, 4000, 5438, 8025 e 5555 estavam livres. Subi só a web: `pnpm --filter @qinstante/web build` e depois
`pnpm --filter @qinstante/web start` na 3000, sem API nem banco. No fim, matei a árvore do `pnpm start` pelo PID (o
`next-server` precisou de `kill -9`), fechei a sessão do `agent-browser` e conferi a 3000 livre, nenhum processo do
workspace de pé e `comanda10-database`, `comanda10-redis` e `comanda10-rabbitmq` rodando. Nada de S3, Stripe ou banco.
O `apps/web/.next` ficou com o build desta rodada, que não é versionado.
