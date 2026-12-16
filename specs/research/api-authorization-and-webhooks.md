---
topic: api-authorization-and-webhooks
question: O que o OWASP e a Stripe pedem para autorização por objeto numa API e para receber o webhook de pagamento, que o Qinstante hoje não aplica?
lens: interno
panel: []
collected: 2026-10-29
revalidate_after: 2027-04-29
confidence: alta
---

# Autorização por objeto e autenticação de webhook

## Resposta curta

O OWASP API Security Top 10 de 2023 põe "Broken Object Level Authorization" em primeiro lugar: a API fica
vulnerável quando aceita um id vindo do cliente sem conferir se o usuário logado pode agir sobre aquele
registro. A recomendação é fazer essa checagem em toda função que usa um id recebido do cliente. A Stripe
diz que, sem verificar a origem do webhook, um invasor pode mandar eventos falsos para executar pedidos ou
conceder acesso, e manda verificar sempre, de preferência pela assinatura do cabeçalho `Stripe-Signature`,
que exige o corpo bruto da requisição.

## Prevalência

Não se aplica. A pergunta é sobre norma e exigência de provedor, não sobre concorrentes. Nenhum painel foi
montado.

## O que as fontes dizem

### OWASP: autorização por objeto

- Título e posição: "API1:2023 Broken Object Level Authorization", o primeiro item da lista de 2023.
- Quando a API é vulnerável: "Attackers can exploit API endpoints that are vulnerable to broken
  object-level authorization by manipulating the ID of an object that is sent within the request."
- Prevenção: "Use the authorization mechanism to check if the logged-in user has access to perform the
  requested action on the record in every function that uses an input from the client to access a record."
- A página classifica a exploração como fácil e a ocorrência como comum, com efeito de leitura, alteração ou
  remoção de dados de outros usuários.

### Stripe: verificar a origem do webhook

- Sem verificação, um invasor pode enviar eventos de webhook falsos para executar pedidos, conceder acesso à
  conta ou modificar registros. A Stripe manda verificar sempre se o evento veio dela antes de agir.
- Duas proteções citadas: lista de IPs de origem da Stripe e verificação de assinatura pelo cabeçalho
  `Stripe-Signature`, com o segredo `whsec_...` do endpoint. A Stripe recomenda as bibliotecas oficiais.
- A verificação exige o corpo bruto da requisição; qualquer manipulação do corpo faz a verificação falhar.
- Cada endpoint tem um segredo próprio, diferente entre modo de teste e produção.
- As bibliotecas aceitam por padrão uma diferença de cinco minutos entre o carimbo de tempo assinado e a
  hora atual, para mitigar repetição.
- Em produção, a Stripe tenta reentregar um evento por até três dias, com atraso exponencial; o Dashboard
  permite reenviar um evento por até 15 dias.
- A Stripe não garante a ordem de entrega e pode entregar o mesmo evento mais de uma vez; recomenda guardar
  os ids de evento já processados.

## Como isso se aplica ao Qinstante

- `GET`/`PUT /event/:id`, `GET`/`PUT /memory/:id`, `PUT /memory/bulk`, `GET /memory` e
  `POST /memory/download` recebem ids do cliente sem a checagem que o OWASP descreve. Spec
  [`event-memory-ownership-checks`](../../docs/features/event-memory-ownership-checks/spec.md).
- O webhook de pagamento não verifica a origem nem na Web nem na API. O `StripeWebhookGuard` existente
  compara um segredo compartilhado entre Vercel e API, que não é a assinatura da Stripe. Spec
  [`stripe-webhook-authentication`](../stripe-webhook-authentication.md).

## Fontes

| nível | fonte | URL | consultada em |
|-------|-------|-----|---------------|
| 1 | OWASP API Security Top 10 2023, API1 | https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization | 2026-10-29 |
| 2 | Stripe Docs, webhooks (seção de verificação) | https://docs.stripe.com/webhooks#verify-events | 2026-10-29 |

A URL `owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/` redireciona (308)
para a de cima.
