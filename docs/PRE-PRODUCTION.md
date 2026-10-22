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

- [ ] Decisão tomada e aplicada

**Estado.** `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.controller.ts` não tem guard (há um `TODO(security)` no arquivo). A rota recebe uma lista de ids de memória e devolve o ZIP das fotos para quem chamar.

**O que decidir.** Quem pode baixar: só o organizador dono do evento (`JwtAuthGuard` + checagem de posse no service), também o convidado (`JwtEventAuthGuard`, limitado ao evento do token), ou as duas frentes com rotas separadas. A Web chama a rota pelo `memoryService.download`; confira de qual frente antes de escolher.

**O que acontece sem.** Quem obtiver ids de memória (eles aparecem nas respostas da galeria) baixa fotos de eventos alheios, inclusive memórias ocultadas pelo organizador. Também abre caminho para gerar ZIPs grandes repetidamente às custas da API e do S3.

**Como verificar.** `curl -s -o /dev/null -w '%{http_code}' -X POST https://<api>/v1/memory/download -H 'Content-Type: application/json' -d '{}'` sem token devolve **401**. Com o token do dono, o download funciona no painel.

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
