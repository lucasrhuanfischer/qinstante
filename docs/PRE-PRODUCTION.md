# Pendências de produção

Passos que **não são código** (ou que pedem uma decisão antes do código) e que nenhum teste, lint ou CI consegue cobrar. Cada um exige console de provedor, DNS, painel do GitHub ou uma escolha de produto.

> **Por que este arquivo existe.** O Qinstante já está em produção, os testes passam e a UI funciona com estes itens pendentes. É isso que os torna perigosos: a ausência não aparece em lugar nenhum até alguém ser prejudicado por ela. O `/cycle` e os agents escrevem aqui tudo que depende de ação externa, porque o relatório da conversa some e o arquivo não.

Formato de cada item: **o que fazer**, **o que acontece sem**, **como verificar**. Marque o que fizer. Nunca cole chave, token ou senha neste arquivo: ele é versionado.

---

## ⛔ Bloqueadores

Sem estes, o produto está inseguro ou uma cobrança pode ser burlada.

### 1. Rotacionar as credenciais expostas

- [ ] Chave secreta **live** da Stripe rotacionada
- [ ] Token da API da Hostinger rotacionado
- [ ] Token de acesso do Docker Hub rotacionado
- [ ] Secrets do environment `production` atualizados
- [ ] `apps/api/.env.production` local atualizado (é gitignored; confira que continua fora do git)

**O que fazer.** As três credenciais apareceram fora do cofre durante a migração para o monorepo. Gere novas e revogue as antigas, nesta ordem para não derrubar o deploy:

1. **Stripe**: Dashboard (modo live) → Developers → API keys → *Roll key* na secret key. Atualize `STRIPE_SECRET_KEY` dentro do secret `API_ENV_FILE` (Settings → Environments → `production`) e, se ainda usar, nas variáveis do Docker Manager da Hostinger.
2. **Hostinger**: hPanel → Perfil → API → crie um token novo, grave em `HOSTINGER_API_KEY` (sem espaço nem quebra de linha) e só então revogue o antigo.
3. **Docker Hub**: Account settings → Personal access tokens → crie um token com permissão de leitura e escrita no repositório da imagem, grave em `DOCKERHUB_TOKEN` e revogue o antigo.
4. Atualize o `apps/api/.env.production` local com a chave nova da Stripe.
5. Rode **Actions → Deploy API → Run workflow** para a API subir já com a chave nova.

**O que acontece sem.** Quem tiver a chave live da Stripe cria cobranças, reembolsos e lê dados de clientes em nome do Qinstante. Com o token da Hostinger, dá para substituir o container de produção por qualquer imagem. Com o do Docker Hub, dá para publicar uma imagem adulterada em `latest`, que o próximo deploy puxa.

**Como verificar.**
- O workflow Deploy API termina verde, com o smoke em `/health-check` respondendo 200.
- Um checkout de teste no painel gera `paymentUrl` (a chave nova funciona).
- No Dashboard da Stripe, a chave antiga aparece como expirada; na Hostinger e no Docker Hub, o token antigo some da lista.
- `git log --all -p -S 'sk_live_' | head` não traz nada no repositório novo. Se trouxer, a chave já está no histórico e a rotação é o único remédio (reescrever histórico não apaga cópias).

### 2. Webhook da Stripe: segredo e assinatura

- [ ] `STRIPE_WEBHOOK_SECRET` (API) e `NEXT_API_SECRET` (Vercel) definidos e iguais em produção
- [x] Decisão sobre validar a assinatura `stripe-signature`: fica sem validar por enquanto, por escolha. A rota da Web tem um comentário no ponto onde a validação entraria; o passo 2 abaixo vale quando o tema voltar.

**Como funciona hoje.** A Stripe chama `POST /api/v1/webhook/process-payment` na Web. A rota acrescenta `x-api-secret = NEXT_API_SECRET` e repassa à API (`POST /v1/webhook/payment/process-payment`), onde o `StripeWebhookGuard` compara esse header com `STRIPE_WEBHOOK_SECRET`. Apesar do nome, o valor **não** é o `whsec_...` do endpoint da Stripe: é um segredo compartilhado entre Vercel e API. E:

- se `STRIPE_WEBHOOK_SECRET` estiver vazio, o guard **libera qualquer chamada**;
- ninguém valida a assinatura `stripe-signature` do evento (nem a Web nem a API usam `stripe.webhooks.constructEvent`). Quem chamar a rota pública da Web com um `checkout.session.completed` e o id de uma sessão de checkout publica o evento sem pagar. O organizador conhece o id da própria sessão: ele está na `paymentUrl`.

**O que fazer.**
1. Confira no painel da Vercel que `NEXT_API_SECRET` existe em Production e que o `API_ENV_FILE` tem `STRIPE_WEBHOOK_SECRET` com o mesmo valor. No Dashboard da Stripe (live) → Developers → Webhooks, confirme que o endpoint aponta para `https://qinstante.com.br/api/v1/webhook/process-payment` e escuta os quatro eventos de `checkout.session.*` tratados em `processPayment`.
2. Abra uma spec (ou tarefa direta no `/analyze`) para validar a assinatura: a rota da Web precisa do corpo **bruto** (`request.text()`, não `request.json()`) e do `whsec_...` do endpoint live para chamar `constructEvent`; o guard da API passa a recusar quando o segredo compartilhado está vazio.

**O que acontece sem.** Com o segredo vazio, qualquer pessoa marca qualquer evento como pago. Com o segredo certo mas sem assinatura, a rota pública da Web continua aceitando evento forjado.

**Como verificar.**
- `curl -s -o /dev/null -w '%{http_code}' -X POST https://<api>/v1/webhook/payment/process-payment -H 'Content-Type: application/json' -d '{}'` devolve **403** (sem `x-api-secret`). Se devolver 400/404/500, o guard deixou passar e o segredo está vazio.
- Depois da assinatura: o mesmo `curl` contra a rota da Web, sem `stripe-signature`, devolve 400; um evento real reenviado pelo Dashboard da Stripe (Webhooks → evento → *Resend*) continua publicando o evento.

### 3. `POST /memory/download` sem autenticação

- [x] Decisão tomada e aplicada no código. Falta a verificação abaixo depois do deploy da API.

**Estado.** Resolvido no código: a rota passou a usar o `JwtUserOrEventAuthGuard`, que aceita o organizador (`authorization`) ou o convidado (`event-token`) e responde 401 sem nenhum dos dois. O service confere a posse antes de ler o S3: o organizador só baixa memórias de eventos dele (admin baixa de qualquer um); o convidado só baixa memórias visíveis do evento do próprio token. Fora disso, 404 `Memória não encontrada`. O `GET /memory` usa o mesmo guard e as mesmas regras.

**Decisão.** A mesma rota atende as duas frentes. A Web já chama `memoryService.download` pelo client certo em cada frente (`useApi()`), então nada mudou lá.

**O que acontece sem.** Quem obtiver ids de memória (eles aparecem nas respostas da galeria) baixa fotos de eventos alheios, inclusive memórias ocultadas pelo organizador. Também abre caminho para gerar ZIPs grandes repetidamente às custas da API e do S3.

**Como verificar.** `curl -s -o /dev/null -w '%{http_code}' -X POST https://<api>/v1/memory/download -H 'Content-Type: application/json' -d '{}'` sem token devolve **401**. O mesmo vale para `curl -s -o /dev/null -w '%{http_code}' 'https://<api>/v1/memory?eventId=<id>'`. Com o token do dono, o download funciona no painel; na galeria do convidado, o botão de baixar do Polaroid continua funcionando.

---

## Antes do magic link ir para produção

### 4. E-mail transacional (Resend via SMTP)

- [ ] Domínio `qinstante.com.br` verificado no Resend (SPF e DKIM publicados no DNS)
- [ ] API key do Resend criada com permissão de envio
- [ ] Variáveis SMTP no `API_ENV_FILE`

**O que fazer.** A `main` ainda não envia e-mail; o login por link mágico (hoje só numa branch de feature) depende disso.

1. Resend → Domains → *Add domain* `qinstante.com.br`. Publique no DNS os registros que ele mostrar (SPF/`TXT`, DKIM/`CNAME` ou `TXT`, e o `MX` de retorno se pedir). Um registro DMARC (`_dmarc`, `p=none` para começar) ajuda a entrega.
2. Resend → API Keys → crie uma chave com *Sending access* restrita ao domínio.
3. No `API_ENV_FILE`: `SMTP_HOST=smtp.resend.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER=resend`, `SMTP_PASS=<a API key>`. As variáveis já estão mapeadas em `apps/api/docker-compose.prod.yml`. O remetente precisa ser um endereço do domínio verificado.
4. Rode o Deploy API.

**O que acontece sem.** O e-mail do link mágico não sai (ou sai de domínio não verificado e cai em spam), e o organizador não consegue entrar.

**Como verificar.** O domínio aparece como *Verified* no Resend. Um pedido de link mágico em produção para um e-mail seu chega na caixa de entrada (não no spam) e aparece em Resend → Emails com status *Delivered*. Nos cabeçalhos da mensagem, `spf=pass` e `dkim=pass`.

---

## Limpeza

### 5. Arquivar os repositórios antigos

- [ ] `event-mvp` arquivado no GitHub
- [ ] `event-client` arquivado no GitHub

**O que fazer.** O histórico dos dois foi preservado no monorepo. Em cada repositório antigo: Settings → General → *Danger Zone* → *Archive this repository*. Antes, confira que não há workflow agendado ou deploy ligado a eles (Actions desativadas; projeto da Vercel reconectado ao monorepo; nenhum webhook da Stripe ou integração apontando para lá).

**O que acontece sem.** Alguém (pessoa ou agent) abre PR no repositório errado, um workflow antigo roda com secrets antigos, ou a Vercel volta a buildar a web a partir do repositório velho.

**Como verificar.** Os dois aparecem com o selo *Archived* e recusam push. O projeto da Vercel mostra o monorepo em Settings → Git.

---

## Indexação no Google e domínio canônico

### 7. Domínio canônico, `NEXT_PUBLIC_APP_URL` e Search Console

- [ ] Domínio canônico definido na Vercel: `qinstante.com.br` (sem www) como principal e `www.qinstante.com.br` redirecionando para ele
- [ ] `NEXT_PUBLIC_APP_URL=https://qinstante.com.br` em Production na Vercel, seguido de um redeploy
- [ ] Propriedade de domínio `qinstante.com.br` verificada no Google Search Console por registro DNS TXT
- [ ] Sitemap `https://qinstante.com.br/sitemap.xml` enviado no relatório Sitemaps

**O que fazer.**
1. Vercel → projeto da web → Settings → Domains: deixe `qinstante.com.br` como domínio de produção e configure `www.qinstante.com.br` para redirecionar a ele (308).
2. Vercel → Settings → Environment Variables → Production: `NEXT_PUBLIC_APP_URL=https://qinstante.com.br`, sem barra no fim. A variável é embutida no build, então o valor só passa a valer depois de um redeploy.
3. Google Search Console → Adicionar propriedade → Domínio → `qinstante.com.br`. Copie o registro TXT, publique no provedor de DNS do domínio e clique em Verificar.
4. Search Console → Sitemaps → envie `sitemap.xml`.

**O que acontece sem.** Se o domínio servido (com ou sem www) for diferente do que aparece no canonical, no sitemap e no `og:url`, o Google escolhe a URL canônica por conta própria e pode dividir os sinais entre os dois endereços. Sem `NEXT_PUBLIC_APP_URL`, a metadata usa `VERCEL_PROJECT_PRODUCTION_URL`, enquanto o sitemap, o robots e o JSON-LD usam `https://qinstante.com.br`; se os dois valores diferirem, o canonical aponta para um domínio e o sitemap para outro. Sem o Search Console, ninguém vê os erros de indexação, e os sinais de pronto da spec `web-seo-baseline` (home indexada, 1ª posição para "qinstante" em até 60 dias) ficam sem medição.

**Como verificar.**
- `curl -sI https://www.qinstante.com.br/ | grep -i '^location'` aponta para `https://qinstante.com.br/`.
- `curl -s https://qinstante.com.br/ | grep -o '<link rel="canonical"[^>]*>'` mostra `href="https://qinstante.com.br"`.
- `curl -s https://qinstante.com.br/robots.txt` traz `Sitemap: https://qinstante.com.br/sitemap.xml`, e o `sitemap.xml` lista as três URLs com o mesmo domínio.
- No Search Console, a propriedade aparece verificada, o sitemap aparece como processado sem erro e a inspeção de URL diz que a home está no Google.
- No Sharing Debugger do Facebook, um link real de evento mostra o nome e a capa do evento, e não a home.

---

## Antes de ligar a identificação do convidado

### 8. Política de privacidade do site

- [ ] Página de política de privacidade publicada, com link no formulário de identificação (aberto por "Participar" e, com as curtidas, por "Entre para curtir") e no rodapé
- [ ] Controlador do dado do convidado definido com advogado (o Qinstante, o organizador do evento ou os dois)

**O que fazer.** A identificação do convidado coleta nome e telefone com aceite explícito, guarda a data do aceite e apaga o telefone quando o acesso ao evento acaba. A LGPD (art. 9º) pede que o titular tenha acesso fácil a como o dado é tratado: finalidade, por quanto tempo fica guardado, quem vê e como pedir exclusão. Escreva a política com essas respostas e leve ao advogado a pergunta sobre quem é o controlador. Hoje o organizador vê o telefone de quem fica entre os três primeiros do ranking, o que pesa nessa resposta.

**O que acontece sem.** O formulário funciona e o aceite é válido para o MVP, mas a base legal fica mais frágil: o convidado não tem onde ler as regras completas nem um canal para pedir a exclusão do telefone antes do fim do evento.

O mesmo formulário abre também quando um convidado não identificado toca no coração de uma foto, com o título "Entre para curtir". A política precisa citar a curtida como uma das finalidades da identificação, e o link tem de aparecer nos dois casos. O texto do aceite passou a ser "Concordo que meu nome e telefone sejam usados para me identificar nesta festa e para contato pela plataforma.", que vale para os dois usos.

**Como verificar.** A página abre a partir do formulário de identificação, tanto pelo "Participar" da tela de envio de fotos quanto pelo coração da galeria, e responde: que dado é coletado, para quê, por quanto tempo, quem vê e como pedir exclusão.

### 9. Chaves estrangeiras em `memory` no deploy das migrations `event_guest_table` e `challenges`

- [ ] Tamanho da tabela `memory` conferido no Supabase antes do merge

**O que fazer.** A migration `event_guest_table` cria a tabela `event_guest` e adiciona `memory.guest_id` com chave estrangeira. O `ADD CONSTRAINT ... FOREIGN KEY` toma lock `SHARE ROW EXCLUSIVE` em `memory` e percorre a tabela para validar, o que bloqueia escrita (envio de foto) durante a varredura. Com milhares de linhas isso leva de milissegundos a poucos segundos. No SQL editor do Supabase, rode `SELECT count(*) FROM memory;`. Se passar de algumas centenas de milhares de linhas, troque a migration, antes do merge, por `ADD CONSTRAINT ... NOT VALID` seguido de `VALIDATE CONSTRAINT` (a validação não bloqueia escrita). Em qualquer caso, faça o merge fora do horário de festas.

A migration `challenges`, que sai na mesma branch logo depois, faz o mesmo em `memory` com `memory.challenge_id` (`memory_challenge_id_fkey`, para a tabela nova `challenge`). São duas varreduras seguidas da mesma tabela. O plano B vale para as duas: se a contagem pedir `NOT VALID`, troque as duas constraints antes do merge.

**O que acontece sem.** Num deploy durante um evento ao vivo com `memory` grande, os envios de foto ficam presos até a validação terminar e podem estourar o tempo limite no celular do convidado.

**Como verificar.** Depois do deploy, `SELECT conname, convalidated FROM pg_constraint WHERE conname IN ('memory_guest_id_fkey', 'memory_challenge_id_fkey');` devolve duas linhas com `convalidated = true`, e o log do container mostra a migration aplicada sem erro.
