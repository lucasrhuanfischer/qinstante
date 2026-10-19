# Backend — Integração do funnel "Criar evento + Trial" (Qinstante)

> 📌 Movido de `apps/web/BACKEND_INTEGRATION.md` na migração para o monorepo. Hoje API e Web vivem no mesmo repo: implemente os dois lados no mesmo PR.

Este documento descreve **o que o backend (`:4000`) precisa implementar/expor** para suportar a nova
feature de CTA na home do `event-client`: o visitante cria um **evento trial** informando **apenas o
e-mail** (conta passwordless, acesso por **magic link**), testa a aplicação com limitações e depois
**converte em pago**.

> Passe este arquivo ao Claude Code no repositório do backend. O front já foi implementado contra
> este contrato — manter os **shapes** abaixo é essencial (o front consome `data`/`meta` exatamente
> como descrito).

## Shapes de referência (já usados pelo front)

```ts
// Token (igual ao retornado hoje por POST /auth/sign-in)
TokenDTO   = { accessToken: string; refreshToken?: string; expiresIn: number; expiresAt: number }
UserDTO    = { id, name, email, type, createdAt, updatedAt, deletedAt? }
// Envelope de sessão (igual ao SignInResponse atual)
SessionResponse = { data: UserDTO; meta: { tokens: TokenDTO } }
```

Erros devem manter o padrão atual com `error.code` estável e traduzível (ex.: `EMAIL_ALREADY_EXISTS`,
`TRIAL_MEMORY_LIMIT_REACHED`, `TRIAL_ACCESS_EXPIRED`, `DOWNLOAD_NOT_ALLOWED_ON_TRIAL`).

---

## 1. Auth passwordless + magic link

### 1.1 `POST /auth/sign-up-passwordless`

Cria a conta sem senha e **já devolve sessão** (para o usuário testar na hora, sem sair da home),
**e envia um magic link por e-mail** para ele voltar depois.

- **Request:** `{ "email": string }`
- **Comportamento:**
    - Se o e-mail **não existe**: cria o usuário sem senha. **Deriva um `name` padrão** a partir do
      e-mail (ex.: parte antes do `@`, capitalizada) — editável depois no painel/perfil.
    - Emite `TokenDTO` (mesma TTL do sign-in normal).
    - Gera um **magic-link token** single-use (TTL curto, ex.: 30 min) e **envia por e-mail** um link
      apontando para o front: `https://qinstante.com.br/entrar/magic?token=<token>`.
    - Se o e-mail **já existe**: responder **409** com `error.code = EMAIL_ALREADY_EXISTS` (o front
      redireciona o usuário para receber um magic link de login).
- **Response (200):** `SessionResponse` (`{ data: UserDTO, meta: { tokens } }`).

### 1.2 `POST /auth/magic-link`

Reenvia/gera um magic link para um usuário existente (re-entrada, "esqueci/quero entrar").

- **Request:** `{ "email": string }`
- **Response (200):** `{ "data": { "sent": true } }` (sempre 200, mesmo se o e-mail não existir, para
  não vazar existência de conta). Envia o e-mail só se a conta existir.

### 1.3 `POST /auth/magic-link/verify`

Troca o token do link por uma sessão.

- **Request:** `{ "token": string }`
- **Comportamento:** valida o token (single-use, não expirado), consome-o, retorna sessão.
- **Response (200):** `SessionResponse`. Token inválido/expirado → **400/401** com `error.code`
  `MAGIC_LINK_INVALID` ou `MAGIC_LINK_EXPIRED`.

> O front tem uma página `/entrar/magic` que lê `?token=`, chama 1.3 e estabelece a sessão.

---

## 2. Evento trial

### 2.1 `POST /event` aceitando `isTrial` de usuário comum

Hoje `POST /event` cria eventos que vão para `PENDING_PAYMENT`. Precisamos aceitar `isTrial: true`
**de qualquer usuário autenticado** (não só admin) e criar um evento **utilizável imediatamente**.

- **Request:** o mesmo `multipart/form-data` atual + campo `isTrial: boolean`. Para o fluxo do wizard,
  os campos enviados são: `name`, `slug`, `startAt`, `endAt`, `isTrial=true` e, **opcionalmente**, `image`
  (foto de capa — mesmo campo de upload do create normal). Sem `userId`.
- **Comportamento quando `isTrial=true`:**
    - **Criar em `DRAFT`** (NÃO `PENDING_PAYMENT`). O `DRAFT` é o estado de teste: o evento é **usável
      imediatamente dentro dos limites** — emitir os tokens de convidado normalmente (QR/links funcionam),
      sem `payment` pendente. O cliente explora o evento em DRAFT e só ao **publicar** (§3) é cobrado.
    - `isTrial = true` no registro.
    - **Duração máxima de 7 dias**: rejeitar com 4xx (`error.code = TRIAL_MAX_DURATION_EXCEEDED`) se `endAt - startAt > 7 dias`. O front já valida, mas o backend deve garantir.
    - `availableUntil = endAt + 7 dias` (janela de acesso após o término — não confundir com a duração acima).
    - **Dedupe de slug** no servidor (se colidir, anexar sufixo) e **retornar o slug final** no `EventDTO`.
    - Aplicar limite de memórias `trialMemoryLimit = 10` (ver §2.3).
- **Diferença para `isForTesting`:** `isForTesting` é o flag **admin** existente ("criar sem cobrança").
  **Não reutilizar** — `isTrial` é um conceito distinto, disponível para usuário comum, com limites.

### 2.2 `isTrial` e `trialMemoryLimit` no `EventDTO`

Incluir em **todas as leituras** de evento (`findById`, `findBySlug`, leitura de convidado, listagem):

- `isTrial: boolean`
- `trialMemoryLimit?: number` (default 10) — limite de memórias do trial (usado para validação/informação).

### 2.3 Limite de 10 memórias (server-side)

Na criação de memória (`POST /memory`) para um evento com `isTrial=true`:

- Se o evento já atingiu `trialMemoryLimit`, **rejeitar** com **4xx** e `error.code =
TRIAL_MEMORY_LIMIT_REACHED` (o front mostra a mensagem via toast).

### 2.4 Janela de acesso de 7 dias (server-side)

Para eventos trial, negar acesso de convidado após `availableUntil`:

- `POST /auth/sign-in-by-token` e a leitura de convidado devem retornar erro
  (`error.code = TRIAL_ACCESS_EXPIRED`) quando `now > availableUntil`.

### 2.5 Download bloqueado no trial (server-side)

O endpoint de download de memórias deve **rejeitar** para eventos trial
(`error.code = DOWNLOAD_NOT_ALLOWED_ON_TRIAL`). O front já esconde os botões, mas o backend deve
garantir defesa em profundidade.

---

## 3. Conversão trial → pago

### `POST /event/{id}/convert-to-paid`

Aciona o pagamento de um evento trial em `DRAFT` (reutiliza o fluxo Stripe atual). O front chama este
endpoint quando o cliente clica em **"Publicar evento"** na tela de pagamento.

- **Auth:** dono do evento.
- **Pré-condição:** evento `isTrial=true` em `DRAFT`.
- **Comportamento:**
    - Cria a sessão de pagamento Stripe (one-time), define `status = PENDING_PAYMENT` e popula
      `payment.paymentUrl` (mesmo shape de hoje) no `EventDTO`.
    - **Idempotente:** se já houver pagamento pendente válido, retornar o mesmo `paymentUrl`.
- **Response (200):** `{ data: EventDTO }` com `payment.paymentUrl` (o front redireciona ao Stripe).
- **No webhook de pagamento aprovado** (`/webhook/payment/process-payment`, já existente):
  **`status = PUBLISHED`** e **remover as limitações do trial** — `isTrial = false`, remover o cap de
  10 memórias e **recalcular `availableUntil`** conforme a política do plano pago (`plan.accessDays`).
  O front faz polling e, ao ver `PUBLISHED`, leva o usuário para `/acessos`.

> **Preview de preço (opcional, recomendado):** expor o valor da conversão no `EventDTO` do trial
> (ex.: `payment.amount` + `currency`, **sem** `paymentUrl`) para o front exibir o valor antes de publicar.
>
> Alternativa aceitável: não criar endpoint novo e deixar o front chamar diretamente o fluxo de
> criação de pagamento existente passando o `eventId`. O importante é o efeito acima.

---

## 4. Resumo dos `error.code` novos

| code                                        | quando                                               |
| ------------------------------------------- | ---------------------------------------------------- |
| `EMAIL_ALREADY_EXISTS`                      | sign-up passwordless com e-mail já cadastrado (409)  |
| `MAGIC_LINK_INVALID` / `MAGIC_LINK_EXPIRED` | verify de magic link inválido/expirado               |
| `TRIAL_MAX_DURATION_EXCEEDED`               | criação de evento trial com duração maior que 7 dias |
| `TRIAL_MEMORY_LIMIT_REACHED`                | upload além de 10 memórias em evento trial           |
| `TRIAL_ACCESS_EXPIRED`                      | acesso de convidado após `availableUntil` em trial   |
| `DOWNLOAD_NOT_ALLOWED_ON_TRIAL`             | tentativa de download em evento trial                |

## 5. Checklist de aceite

- [ ] `sign-up-passwordless` cria conta sem senha, retorna sessão e envia magic link.
- [ ] `magic-link` (reenvio) e `magic-link/verify` funcionando (single-use, TTL).
- [ ] `POST /event` aceita `isTrial` de usuário comum; cria em **`DRAFT`**, usável dentro dos limites, `availableUntil = fim+7d`, duração ≤ 7 dias, slug deduplicado, aceita `image` opcional.
- [ ] `EventDTO` expõe `isTrial` e `trialMemoryLimit` em todas as leituras.
- [ ] Cap de 10 memórias, janela de 7 dias e bloqueio de download aplicados no servidor.
- [ ] `convert-to-paid` (a partir de `DRAFT`) gera `payment.paymentUrl` → `PENDING_PAYMENT`; webhook aprovado → `PUBLISHED` + `isTrial=false` + remove limites.
