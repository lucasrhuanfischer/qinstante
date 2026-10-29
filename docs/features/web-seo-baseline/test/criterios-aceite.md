# Critérios de Aceite (Checklist)

Critérios do §9 do plano, revistos pelo `/test` em 2026-10-29. O critério "O link do evento aponta para o evento,
sem o token" saiu: pela decisão DS1 do `/review`, a página do evento não emite `og:url`, e três critérios abaixo
ocupam o lugar dele (preview, API fora do ar e índice do Google). A rodada também separou o FAQ em toque, teclado
e hidratação, e o Rich Results Test do Schema Markup Validator. A caixa marcada indica que o critério passou nesta
rodada. O status de cada item, o meio usado e o que ficou de fora estão em [`report.md`](report.md).

O reteste da rodada de correção, no mesmo dia, marcou o critério do índice do Google (a página do evento passou a mandar
o cabeçalho `X-Robots-Tag`) e desmarcou o do hero: no celular, o cartão da demonstração cobria o botão "Ver como
funciona". O segundo reteste, depois do commit `8edbcfa`, marcou o critério do hero de novo, com os dois botões
tocáveis de 320 a 1440 px. Os detalhes estão nas seções dos retestes no fim do [`report.md`](report.md).

- [x] **As cinco respostas do FAQ estão no HTML inicial da home**
  Num `curl` anônimo em `/`, o HTML sem os `<script>` traz cinco `<details name="faq">`, cada um com a pergunta
  num `<span>` dentro do `<summary>` e a resposta inteira num `<p>`, inclusive as quatro que aparecem fechadas. Só
  o primeiro `<details>` tem `open`. Uma resposta que só aparece depois da hidratação ou de um clique reprova o
  critério, e o HTML não pode ter `ant-collapse`.

- [x] **O texto do FAQ é idêntico na tela e no JSON-LD**
  Cada `name` de `Question` e cada `acceptedAnswer.text` do `FAQPage` aparece igual, caractere por caractere, no
  HTML visível da home, depois de decodificar as entidades HTML. Os dois saem de `faqItems.ts`; mudar o texto de
  uma resposta muda a tela e o JSON-LD juntos.

- [x] **O FAQ funciona no celular, nos temas claro e escuro**
  Em 375 px, a primeira pergunta abre por padrão e as outras ficam fechadas. Tocar numa pergunta fechada abre a
  resposta, gira a seta 180 graus e, onde o navegador suporta `name` no `<details>` (Chrome 120+, Safari 17.2+,
  Firefox 130+), fecha a que estava aberta; tocar de novo na pergunta aberta fecha todas. No escuro, cartão,
  pergunta, resposta e seta usam os tokens do tema, com contraste de texto acima de 4,5:1, e a escolha de tema
  continua depois de recarregar a página.

- [x] **O FAQ funciona pelo teclado**
  No desktop, Tab e Shift+Tab chegam a cada `<summary>` e mostram um anel sólido de 2 px: `#A88432` no claro
  (3,49:1 sobre branco) e `#CBA135` no escuro (7,12:1 sobre `#1C1B19`). Enter abre e fecha a pergunta focada e,
  como no toque, abrir uma fecha a anterior.

- [x] **O FAQ responde ao toque antes da hidratação**
  Com JavaScript desligado no navegador, a home mostra as cinco perguntas, e tocar numa pergunta fechada abre a
  resposta e fecha a anterior, porque o `<details>` é nativo. É o caso do convidado que toca no FAQ enquanto o JS
  ainda carrega numa rede ruim.

- [x] **A escolha feita antes da hidratação continua depois dela**
  Se o visitante abre ou fecha uma pergunta antes de o React hidratar, a página hidratada mantém o estado que ele
  deixou: o React não reabre a primeira pergunta nem fecha a que ele abriu. Em `pnpm dev`, esse caso gera no
  console um aviso de hidratação que cita o atributo `open` do `<details>`. O aviso só existe em desenvolvimento e
  não muda o DOM; sem toque antes da hidratação, o FAQ não aparece no aviso.

- [x] **Os quatro blocos JSON-LD passam no Schema Markup Validator**
  Colando os dois `<script type="application/ld+json">` da home na opção de código do validator.schema.org,
  `Organization`, `WebSite`, `SoftwareApplication` e `FAQPage` aparecem com 0 erros e 0 avisos. Bloco a menos, tipo
  trocado ou campo obrigatório ausente reprova o critério.

- [ ] **O Rich Results Test lê os dados estruturados da home**
  Na opção de código do Rich Results Test, `Organization` passa e `SoftwareApplication` aparece como não elegível
  por falta de preço e avaliação, o que é esperado. O FAQ não aparece como rich result porque o Google não oferece
  mais esse resultado. A ferramenta exige login numa conta Google para rodar o teste.

- [x] **Cada página indexável tem canonical e `og:url` próprios**
  `/` sai com canonical e `og:url` `https://qinstante.com.br`; `/entrar` e `/cadastro` apontam para
  `https://qinstante.com.br/entrar` e `https://qinstante.com.br/cadastro`, os três com `index, follow`. Nenhuma
  página que não seja a home emite o `og:url` da home: `/entrar/magic` e a página do evento saem sem `og:url`.

- [x] **Variações de `/entrar` consolidam no canonical**
  `/entrar?redirect=%2Fpainel` e `/entrar?redirect=%2Fpainel%2Feventos`, os endereços que o `proxy.ts` gera ao
  mandar o visitante anônimo para o login, saem com canonical e `og:url` `https://qinstante.com.br/entrar`, sem o
  parâmetro. Quem tem cookie de sessão continua indo de `/entrar` e `/cadastro` para `/painel` com 307.

- [x] **`/entrar` e `/cadastro` têm descrição própria**
  A meta description e a `og:description` de `/entrar` são "Acesse o painel do Qinstante para criar seu evento,
  baixar o QR code e ver as fotos que os convidados enviaram." (111 caracteres); as de `/cadastro`, "Crie sua conta
  no Qinstante e monte o álbum colaborativo do seu casamento ou evento, com as fotos dos convidados enviadas pelo
  QR code." (135 caracteres). Os títulos continuam "Entrar | Qinstante" e "Cadastrar | Qinstante".

- [x] **O magic link fica fora do índice**
  `/entrar/magic`, com ou sem `token`, sai com `noindex, nofollow`, sem canonical, sem `og:url` e com o título
  "Validando acesso | Qinstante". A troca do token por sessão continua igual: sem `token`, a página vai para
  `/entrar`; com token inválido, mostra "Este link de acesso é inválido ou já foi usado. Cada link funciona uma
  vez." e o link "Pedir um novo link", que abre `/entrar?acesso=link`.

- [x] **O preview do link do evento mostra o evento**
  Para os robôs de preview (Facebook, WhatsApp), `/evento/<slug>?t=<token>` traz no `<head>` o título
  "<nome do evento> | Qinstante", a description "Envie e veja as fotos do evento <nome do evento> em tempo real no
  Qinstante." e, em `og:image` e `twitter:image`, a URL da capa do evento. Evento sem capa usa o logo do Qinstante.
  A página não emite `og:url` nem canonical, então o Facebook fica com a URL compartilhada, com o `?t=`, como
  canônica. `/evento/<slug>/fotos` herda a mesma metadata.

- [x] **A página do evento continua de pé com a API fora do ar**
  Com a API desligada, `/evento/<slug>?t=<token>` responde 200 com o título "Evento | Qinstante", a description
  "Envie e veja as fotos do evento em tempo real no Qinstante." (sem espaço duplo), o logo como imagem,
  `noindex, nofollow` e sem `og:url`. A falha na busca do evento não derruba a metadata nem a página.

- [x] **A página do evento fica fora do índice do Google**
  Toda resposta de `/evento/*` (a página do evento e `/fotos`, com ou sem `?t=`) traz o cabeçalho
  `X-Robots-Tag: noindex, nofollow`, para qualquer user-agent, inclusive o Googlebot; `/`, `/entrar`, `/cadastro`,
  `/entrar/magic`, `/painel`, o sitemap e o robots.txt saem sem ele. O HTML também traz
  `<meta name="robots" content="noindex, nofollow">`: no `<head>` para os robôs de preview e para o Bingbot, e no
  `<body>`, por streaming, para navegadores e para o Googlebot. Depois do deploy, a inspeção de URL do Search Console
  confirma a exclusão.

- [x] **A description da home cita os termos de busca**
  A meta description e a `og:description` de `/` são "Álbum colaborativo para casamentos e eventos: os convidados
  enviam fotos pelo QR code, sem cadastro, e tudo aparece ao vivo no celular e na TV da festa." (152 caracteres),
  com "casamentos", "convidados enviam fotos" e "QR code". `/entrar`, `/cadastro`, `/entrar/magic` e o evento têm
  description própria e não herdam essa.

- [x] **O manifest é coerente e instalável**
  `/manifest.webmanifest` responde 200 com `theme_color` e `background_color` `#FAFAFA`, o mesmo valor do
  `theme-color` claro da página, e dois ícones PNG, `qinstante-192.png` e `qinstante.png`. Os dois respondem 200
  para visitante anônimo e medem de fato 192x192 e 512x512.

- [x] **Arquivos públicos não redirecionam o visitante anônimo**
  Sem cookie de sessão, `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/favicon.ico`,
  `/images/shared/qinstante.png` e `/images/shared/qinstante-192.png` respondem 200, sem `Location`. O sitemap tem
  só `/`, `/entrar` e `/cadastro`; o robots.txt bloqueia `/painel` e `/api` e aponta o sitemap. `/painel` anônimo
  continua com 307 para `/entrar?redirect=%2Fpainel`.

- [x] **Lighthouse SEO de 95 ou mais na home, em mobile**
  Medido num build de produção local, nunca no preview da Vercel, que manda `X-Robots-Tag: noindex`. Toda
  auditoria automática que falhar vira achado no relatório, com o nome da auditoria e o elemento.

- [x] **Header, hero e CTA continuam como a feature de trial deixou**
  O header tem o logo como botão "Qinstante — ir para o início", "Fazer login" e "Cadastre-se"; a página tem um
  `h1` só ("Fotos colaborativas para casamentos e eventos, em tempo real"); e "Criar meu evento" segue a regra do
  trial: com o cadastro sem senha desligado, leva a `/entrar`. O diff do FAQ em `Home.tsx` não toca nessas partes. De
  320 a 414 px, os dois botões do hero, "Criar meu evento" e "Ver como funciona", ficam inteiros visíveis e o toque
  no centro de cada um chega ao botão, sem o cartão da demonstração por cima.
