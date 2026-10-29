---
id: stripe-webhook-authentication
title: Autenticação do webhook de pagamento da Stripe
status: deferred
value: alto
effort: P
audience: interno
area: [apps/api, apps/web]
source: finding
depends_on: [trial-event-and-passwordless-auth]
contends_on: [apps/api/src/module/webhook/useCases/payment/processPayment/processPayment.controller.ts, apps/api/src/shared/guards/stripeWebhook.guard.ts, apps/web/src/app/api/v1/webhook/process-payment/route.ts]
feature: -
created: 2026-10-29
updated: 2026-10-29
---

# Autenticação do webhook de pagamento da Stripe

> **Adiada (`deferred`).** Adiada pelo usuário em 2026-10-29 na triagem do `/spec --sync`; a rota pública do
> webhook continua aceitando evento forjado até ela voltar à fila. A spec fica em `specs/` com o texto da
> proposta, para não ser reproposta do zero. O risco segue descrito em `docs/PRE-PRODUCTION.md` §2.

## Problema

O evento só é publicado quando a Stripe avisa, por webhook, que o pagamento foi aprovado. Hoje a rota que
recebe esse aviso aceita qualquer chamada. Quem mandar um `checkout.session.completed` com o id de uma
sessão de checkout publica o evento sem pagar, e o organizador conhece o id da própria sessão, porque ele
está na URL do checkout. Com o trial, o caminho fica ainda mais curto: o organizador cria o trial de graça,
clica em "Publicar evento", copia o id da sessão e forja a aprovação. O efeito é receita perdida, e um
evento pago que nunca foi pago.

## O que já existe no repo

Na `main` (`239008f`) e na branch da feature de trial, conferido em 2026-10-29:

- `apps/api/src/shared/guards/stripeWebhook.guard.ts:9-24` — compara o cabeçalho `x-api-secret` com
  `STRIPE_WEBHOOK_SECRET`, mas libera tudo quando o segredo está vazio (`:12-14`). Nenhuma rota usa o
  guard.
- `apps/api/src/module/webhook/useCases/payment/processPayment/processPayment.controller.ts:10-24` — a rota
  da API não tem `@UseGuards`; há um `@todo` sobre validar a assinatura (`:20`).
- `apps/web/src/app/api/v1/webhook/process-payment/route.ts:4-17` — a rota pública da Web lê o corpo como
  JSON, acrescenta `x-api-secret` e repassa à API, sem validar `stripe-signature` (comentário em `:5-7`).
- `docs/PRE-PRODUCTION.md` §2 — descreve o problema, os dois segredos que precisam ter o mesmo valor
  (`STRIPE_WEBHOOK_SECRET` na API, `NEXT_API_SECRET` na Vercel) e registra a decisão de não validar a
  assinatura "por enquanto".

Só na branch `api/feat/trial-event-and-passwordless-auth`, fora da `main`:

- `apps/api/src/module/webhook/useCases/payment/processPayment/processPayment.service.ts:59-67` — o webhook
  não reprocessa o mesmo status e não rebaixa pagamento aprovado; `:69-84` — trata o trial (volta a rascunho
  ou tira os limites). A conversão do trial depende desse webhook.
- **Lacuna:** o guard não está aplicado, aceita segredo vazio, e nada confere a assinatura da Stripe.

## Evidência

- **Achado de auditoria** (`source: finding`): decisão D5 do `/analyze` da feature de trial ("aplicar o
  guard e conferir os segredos vira tarefa própria"), registrada no `STATE.md` e no plano como follow-up 1.
- **Provedor**: a documentação de webhooks da Stripe diz que, sem verificação, um invasor pode enviar
  eventos falsos para executar pedidos ou conceder acesso, manda sempre verificar a origem antes de agir, e
  recomenda a verificação de assinatura pelo cabeçalho `Stripe-Signature`, que exige o corpo bruto da
  requisição. Nota [`research/api-authorization-and-webhooks.md`](research/api-authorization-and-webhooks.md).

## Proposta — corte de MVP

- [ ] A rota da API do webhook usa o `StripeWebhookGuard`: sem `x-api-secret` igual a
      `STRIPE_WEBHOOK_SECRET`, responde 403 e não muda nenhum evento.
- [ ] O guard recusa quando `STRIPE_WEBHOOK_SECRET` está vazio, em vez de liberar.
- [ ] Os dois segredos têm o mesmo valor em produção **antes** do deploy (passo de operação no
      `docs/PRE-PRODUCTION.md` §2, conferido por quem faz o deploy).
- [ ] Um pagamento real em produção continua publicando o evento depois do deploy.

Isso fecha a chamada direta à API e o caminho pelo proxy genérico da Web, que não acrescenta o segredo. A
rota pública da Web que a Stripe chama continua repassando qualquer corpo com o segredo, então um evento
forjado enviado a ela ainda passa. Fechar esse caminho exige validar a assinatura (pergunta em aberto).

### Regras de negócio

- Sem segredo configurado, a API recusa o webhook. É preferível um pagamento sem confirmar, visível no
  painel da Stripe e reenviável, a um evento publicado sem pagamento.
- Os quatro eventos tratados (`checkout.session.completed`, `async_payment_succeeded`, `expired` e
  `async_payment_failed`) continuam com o mesmo efeito.

### Fora do corte

- Validar a assinatura `stripe-signature` na rota da Web, salvo se a pergunta em aberto mudar a decisão do
  `docs/PRE-PRODUCTION.md` §2.
- Lista de IPs da Stripe no firewall.
- Registrar os ids de evento da Stripe já processados (a idempotência atual é por status do pagamento).

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | guard aplicado ao controller do webhook; guard recusando segredo vazio |
| `apps/web` | nenhum no corte; a rota do webhook muda só se a assinatura entrar |
| Contrato API ↔ Web | a rota da API passa a responder 403 sem o segredo; a Web já manda o cabeçalho |
| Infra/env | `STRIPE_WEBHOOK_SECRET` no `API_ENV_FILE` igual a `NEXT_API_SECRET` na Vercel; com a assinatura, também o `whsec_...` do endpoint live na Vercel |

## Riscos e trade-offs

- **Todo pagamento deixa de confirmar** se os segredos estiverem diferentes ou vazios no deploy. Merge é
  deploy: a conferência dos segredos tem de acontecer antes do merge, e o primeiro pagamento depois do
  deploy precisa ser acompanhado. A Stripe reenvia eventos que falharam por até três dias, e o Dashboard
  permite reenviar um evento.
- **Proteção parcial sem assinatura.** O guard não impede o evento forjado enviado à rota pública da Web.
- **Reaproveitar o nome.** `STRIPE_WEBHOOK_SECRET` não é o `whsec_...` da Stripe, é um segredo compartilhado
  entre Vercel e API. Confundir os dois no `API_ENV_FILE` derruba as confirmações.

## Sinais de pronto

- `curl` sem `x-api-secret` na rota da API do webhook recebe 403, e o evento não muda.
- Com `STRIPE_WEBHOOK_SECRET` vazio, a mesma chamada também recebe 403.
- Um evento reenviado pelo Dashboard da Stripe para a rota da Web continua publicando o evento. 🔒

## Perguntas em aberto

- Quando a spec voltar à fila: incluir a validação da assinatura `stripe-signature` na rota da Web neste corte? O
  `docs/PRE-PRODUCTION.md` §2 registra a decisão de não validar "por enquanto". — **recomendação:** incluir.
  Sem ela, o guard fecha só a chamada direta à API, e a rota que a Stripe chama continua aceitando evento
  forjado; o esforço passa de P para M (corpo bruto na rota da Web e o `whsec_...` do endpoint live na
  Vercel).
