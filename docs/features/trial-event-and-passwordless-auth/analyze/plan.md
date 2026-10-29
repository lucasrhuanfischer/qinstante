# Plano: evento trial grátis pela home, com conta sem senha e acesso por magic link

- **Spec:** [`specs/trial-event-and-passwordless-auth.md`](../../../../specs/trial-event-and-passwordless-auth.md) (`approved`)
- **Contrato de origem:** [`docs/contrato-trial-funnel.md`](../../../contrato-trial-funnel.md)
- **Branch de trabalho:** `guilhermebittelbrunn/ai-workflow-feature-rework` (o nome final é decisão do `/review`)
- **Data:** 2026-10-22

## Como ler este plano

A análise é retroativa. O caminho feliz da feature já está na branch, fora da `main`, nos commits `5db25ed`
(API), `7c02660` (API, "wip") e `cc00b36` (Web, "wip"). `git diff origin/main...HEAD -- apps/` mostra tudo. O
plano descreve a feature inteira como se começasse agora e marca cada item com uma de duas etiquetas:

- **Na branch**: já existe, com `arquivo:linha`. O `/develop` só confere contra o plano.
- **Delta**: falta implementar. É o que o `/develop` faz.

Os itens de delta usam as letras do corte da spec, de (a) a (m). A análise achou um defeito no código da
branch que quebra o próprio caminho feliz e não estava na spec; ele entra como (n). Pequenas adições que
fecham um item da spec sem mudar a regra de produto aparecem dentro do item, com a justificativa.

O problema, a evidência e o corte de MVP são decisão de produto da spec. Este plano trata do como. As
decisões que o usuário tomou sobre o plano estão em [Decisões](#decisões-2026-10-22), no fim, e o texto
abaixo já está ajustado a elas.

---

# Etapa 1: análise

## 1. Contexto

### 1.1 Resumo e objetivos

O visitante clica em "Criar meu evento" na home, informa o e-mail, o nome do evento, o período e uma capa
opcional, e sai com um evento de teste funcionando (QR code e galeria), sem senha e sem pagar. O evento tem
limites: 10 envios de foto, galeria até o fim do dia de `endAt + 7 dias` (ou menos, se o plano pago der
menos; decisão D4), sem download. Quando o organizador
decide publicar, vê o preço, paga pelo checkout da Stripe e os limites somem.

Objetivos do delta:

1. Fechar as regras de negócio decididas na entrevista que o código ainda não aplica: (a), (b), (e), (f).
2. Tirar as pontas soltas do fluxo: pedido de link em `/entrar` (c), preço antes de publicar (g), slug de
   nomes em pt-BR (h), "Tentar novamente" sem 409 (i).
3. Fechar riscos de segurança e operação: CTA atrelado ao e-mail ativo (d), log sem token (j), download sem
   brecha (k).
4. Provar com testes (l) e corrigir a documentação que ficou falsa (m).
5. Corrigir o defeito (n): editar um evento trial apaga a marca de trial.

### 1.2 Corte de MVP: o que existe e o que falta

| # | Item | Situação | Evidência |
|---|------|----------|-----------|
| 1 | Cadastro sem senha devolve sessão e envia magic link de 30 min | Na branch | `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.service.ts:25-52`; `createMagicLink/createMagicLink.service.ts:29-48`; `apps/api/src/shared/utils/consts.ts:18` |
| 2 | Pedido de link responde sempre `{ sent: true }` | Na branch | `requestMagicLink/requestMagicLink.service.ts:15-25` |
| 3 | Troca do token por sessão, uso único | Na branch | `verifyMagicLink/verifyMagicLink.service.ts:21-48`; `apps/web/src/app/(painel)/(public)/entrar/magic/page.tsx:15-70` |
| 4 | Trial nasce `DRAFT`, `availableUntil = fim do dia de endAt + 7`, duração até 7 dias, sufixo em slug repetido | Na branch | `createEvent/createEvent.service.ts:75-78,93-103,118-121,135-139,147-158` |
| 5 | Convidado entra em trial `DRAFT` | Na branch | `validateEventAccess.service.ts:44-52` |
| 6 | `isTrial` e `trialMemoryLimit` em toda leitura | Na branch | `apps/api/src/module/event/mappers/event.mapper.ts:46,74,94-95` |
| 7 | Teto de 10 memórias, `TRIAL_ACCESS_EXPIRED`, `DOWNLOAD_NOT_ALLOWED_ON_TRIAL` | Na branch, com falhas em (f) e (k) | `createMemory.service.ts:30-37`; `signInByToken.service.ts:32-37`; `findEventByIdForGuest.service.ts:23-26`; `downloadMemories.service.ts:69-74` |
| 8 | `POST /event/:id/convert-to-paid` e webhook que tira os limites | Na branch, com falhas em (a) e (b) | `convertToPaid.service.ts:27-63`; `processPayment.service.ts:73-87` |
| 9 | `code` no envelope de erro | Na branch | `apps/api/src/shared/exceptions/httpException.filter.ts:27-33,65`; `apps/api/src/shared/core/logic/genericAppError.ts:8-19` |
| 10 | E-mail por SMTP, Mailpit em dev, stub sem SMTP | Na branch, com falha em (j) | `apps/api/src/shared/services/mail/implementations/nodemailer/nodemailer.service.ts:13-42`; `apps/api/src/shared/config/configuration.ts:43-54` |
| 11 | Wizard na home, banner no painel, aviso para o convidado | Na branch, com falhas em (c), (h), (i) | `apps/web/src/app/(home)/components/Home.tsx:32-39,361`; `TrialWizard/useTrialOnboarding.ts:27-60`; `shared/components/common/TrialBanner/index.tsx:11-27`; `(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx:106-113,139` |
| (a) | Conversão só aceita trial ainda não publicado | Delta | `convertToPaid.service.ts:34-58` não confere `isTrial` nem status |
| (b) | Checkout abandonado não derruba o trial | Delta | `processPayment.service.ts:42-44` cancela o evento; `validateEventAccess.service.ts:45` barra `PENDING_PAYMENT`; o painel tira o organizador de `/acessos` e `/detalhes` (`(painel)/.../eventos/(pages)/[id]/layout.tsx:12,45-57`) |
| (c) | Pedir link em `/entrar`; texto da tela de sucesso | Delta | `entrar/page.tsx:133-153` só tem senha; `SuccessStep.tsx:28-31` diz "para voltar quando quiser" |
| (d) | CTA de trial só com e-mail ativo | Delta | `Home.tsx:32-39` abre o wizard sempre |
| (e) | 1 trial por conta por semana | Delta | nada em `createEvent.service.ts:105-145` |
| (f) | 10 envios no total, apagadas e ocultas contam | Delta | `memory.repository.ts:84-86` conta pelo `manager()`, que filtra `deletedAt: null` (`base.repository.ts:17-34`) |
| (g) | Preço antes de "Publicar evento" | Delta | `confirmar-pagamento/page.tsx:34,141-150` só mostra `payment.amount` |
| (h) | Slug válido para nome pt-BR | Delta | `useTrialOnboarding.ts:37` só troca espaço por hífen; `EventSlug` exige `^[a-zA-Z0-9][a-zA-Z0-9_-]*[a-zA-Z0-9]$` e 3 a 50 caracteres (`eventSlug.ts:29,34-36`); o sufixo pode passar de 50 (`createEvent.service.ts:149`) |
| (i) | "Tentar novamente" sem 409 | Delta | `useTrialOnboarding.ts:34` refaz o cadastro a cada tentativa |
| (j) | Stub de e-mail sem link nem token | Delta | `nodemailer.service.ts:32` loga `text ?? html`, que contém o link |
| (k) | Download confere todas as memórias | Delta | `downloadMemories.service.ts:70` olha só `memories[0]` |
| (l) | Testes que faltam | Delta | §7 |
| (m) | Documentação | Delta | `docs/GLOSSARY.md:37-38` e `docs/ARCHITECTURE.md:75` dizem que `code` não existe; §10.4 |
| (n) | Editar um trial preserva `isTrial` | Delta (achado) | `updateEvent.service.ts:88-100` recria o `Event` sem `isTrial`; o getter devolve `false` (`event.ts:110-112`) e o `toPersistence` grava `false` (`event.mapper.ts:74`) |
| D4 | Janela do convidado no trial limitada pelo plano: fim do dia de `endAt + min(7, plan.accessDays)` | Delta (decisão D4) | `createEvent.service.ts:75-78` usa `TRIAL_ACCESS_DAYS` fixo e sobrescreve o valor do plano calculado em `:60-63` |

### 1.3 Fora do escopo

O que a spec já tirou do corte continua fora: e-mail pela Resend em produção
([`transactional-email-resend`](../../../../specs/transactional-email-resend.md)), limite de envio nos
endpoints públicos ([`magic-link-rate-limit`](../../../../specs/magic-link-rate-limit.md)), senha opcional,
e-mails de ciclo de vida, limpeza de trials e magic links, contador "X de 10", selo na listagem, autenticação
na rota de download (`docs/PRE-PRODUCTION.md` §3).

Ficam fora também, registrados em §6 como achados e listados em [Follow-ups](#follow-ups-para-o-backlog):

- `StripeWebhookGuard` não está aplicado em nenhuma rota (`processPayment.controller.ts:10-25`; o único
  arquivo com o nome é a própria classe, `stripeWebhook.guard.ts`). Já é assim na `main`. Decisão D5: tarefa
  própria; aqui só se corrige o texto do `PRE-PRODUCTION.md` §2.
- Métrica "percentual de trials convertidos em pago" (decisão D3). Sem migration neste delta, o sinal de
  pronto correspondente da spec fica sem instrumento (§10.8).
- `GET /event/:id` e `PUT /event/:id` não conferem o dono (`findEventById.service.ts:13-21`,
  `updateEvent.service.ts:30-53`). Já é assim na `main`, e `/cadastro` já cria conta na hora.
- Gerar o slug no `EventForm` do painel com o mesmo helper do (h) (`EventForm/index.tsx:39` tem o mesmo
  problema).

### 1.4 Público e frentes

| Público | Frente | O que muda |
|---------|--------|------------|
| Visitante | `(home)` `/` | CTA abre o wizard só com o cadastro sem senha ligado (d); wizard com slug pt-BR, capa comprimida, erro por `code` e texto do link (c, h, i) |
| Organizador | `(painel)` público `/entrar`, `/entrar/magic` | Pedido de link (c); troca do token sem chamada dupla em dev |
| Organizador | `(painel)` privado `/painel/eventos/[id]/*` | Preço antes de publicar (g); trial com checkout aberto continua acessível em `/acessos` e `/detalhes` (b); editar não apaga o trial (n) |
| Convidado | `(event)` `/evento/[slug]` | Trial com checkout aberto continua aceitando convidados (b, só API); a 11ª foto é recusada mesmo com fotos apagadas (f); mensagem do teto em linguagem de convidado |
| Webhook | Stripe → `/v1/webhook/payment/process-payment` | Checkout expirado ou recusado devolve o trial a `DRAFT` (b) |
| Admin | `(painel)` | Isento do limite semanal (e); continua podendo converter evento de outro dono |

Receita e conversão: a feature mexe no caminho até o primeiro evento pago. O trial é gratuito e a cobrança
só acontece na conversão, pelo mesmo checkout de hoje.

Estado do evento: o trial vale em `DRAFT` e, depois deste delta, também em `PENDING_PAYMENT` enquanto o
checkout está aberto. Depois de `availableUntil` o convidado recebe `TRIAL_ACCESS_EXPIRED`. Depois de `endAt`
o `EventEndAtGuard` continua barrando envio de foto, como em qualquer evento.

### 1.5 Dependências externas, ambiente e custo

- **E-mail:** SMTP por `nodemailer`. Sem `SMTP_HOST` o serviço não envia nada e só registra no log.
- **Stripe:** só na conversão, pelo `CreatePaymentService` existente. A sessão expira em cerca de 24 horas
  (`apps/api/src/shared/infra/paymentGateway/implementations/stripe/stripe.ts:10,53`), e é esse
  `checkout.session.expired` que o (b) passa a tratar.
- **Variável nova:** `TRIAL_SIGNUP_ENABLED` na API (§10.5). Nada novo na Vercel.
- **Custo:** cada trial guarda até 10 fotos e uma capa no S3, sem limpeza (fora do corte). Cada cadastro e
  cada pedido de link gasta um e-mail. A capa passa a ser comprimida no navegador (i), o que reduz upload e
  armazenamento.

### 1.6 Fontes

- Spec e contrato, lidos por inteiro.
- Plano da feature irmã [`web-seo-baseline`](../../web-seo-baseline/analyze/plan.md), que divide `Home.tsx`,
  `/entrar` e o FAQ com esta (§10.10 daquele plano). O FAQ fica com ela (decisão D6 aqui, P1 lá).
- Não há card do ClickUp, Figma ou print. Nenhuma referência ficou sem ler.

### 1.7 Carona da branch e pré-requisitos técnicos

A branch carrega mudanças que não são desta feature. Ficam como contexto; o `/review` registra:

- `2990c49` (hardening da API): idempotência do webhook (`processPayment.service.ts:52-68`), soft delete em
  `memory`, `eventConfig` e `eventAccess`, redação de senha e token no log de requisição
  (`logRequest.interceptor.ts:15-41`), anti-enumeração no `signIn`, `SALT_ROUNDS` 12, entre outras.
- `b371bb2` (ajustes de mobile e classes Tailwind quebradas).
- `5ff1af7` e `f5894aa` (SEO e marca), que pertencem à `web-seo-baseline`.

Dois pontos do `2990c49` são pré-requisito desta feature. O webhook idempotente impede que um evento
reentregue ou fora de ordem rebaixe um pagamento aprovado, e o (b) depende disso para devolver o trial a
`DRAFT` sem desfazer uma aprovação. O soft delete de `memory` (`memory.repository.ts:22`; na `main` a
exclusão é física) é o que deixa a contagem do (f) enxergar as fotos apagadas.

## 2. Dados (Prisma e Postgres)

### 2.1 O que já existe (na branch)

| Model | Campo | Tipo | Observação |
|-------|-------|------|------------|
| `EventModel` | `isTrial` (`is_trial`) | `Boolean @default(false)` | `apps/api/prisma/schema/event.prisma:13` |
| `MagicLinkModel` (`magic_link`) | `id`, `userId`, `token` (único), `expiresAt`, `consumedAt?`, `createdAt`, `updatedAt`, `deletedAt?` | | `apps/api/prisma/schema/user.prisma:18-34`. Sem `usesSoftDelete` no repositório; o `deletedAt` existe porque o `manager()` injeta `deletedAt: null` em toda leitura |

### 2.2 Consultas novas (delta)

O `manager()` acrescenta `deletedAt: null` em `findMany`, `findFirst`, `findUnique`, `count`, `aggregate` e
`groupBy`, independentemente de `usesSoftDelete` (`base.repository.ts:17-34`). Duas regras do delta precisam
contar linhas apagadas, então a contagem não pode passar por esse filtro. O caminho que segue a regra "Prisma
sempre via `this.manager()`" é contar pela relação a partir do registro pai: o filtro do proxy vale para o
`where` do pai, e o `_count` da relação conta todos os filhos.

| Método | Repositório | Consulta | Índice usado |
|--------|-------------|----------|--------------|
| `countUploadsByEventId(eventId)` (substitui `countByEventId`) | `IMemoryRepository` | `this.manager('eventModel').findUnique({ where: { id }, select: { _count: { select: { memories: true } } } })` | `memory_event_id_idx` |
| `countTrialsByUserIdSince(userId, since)` | `IEventRepository` | `this.manager('userModel').findUnique({ where: { id }, select: { _count: { select: { events: { where: { isTrial: true, createdAt: { gte: since } } } } } } })` | `event_user_id_idx` |

O filtro de relação no `_count` existe no Prisma 6.9 da API (`apps/api/package.json:53,110`). As duas
implementações levam um comentário curto dizendo que a contagem inclui registros apagados de propósito: é
regra de negócio não óbvia, o caso que `.claude/rules/code-comments.md` permite. O e2e (§7) prova o
comportamento contra o Postgres.

`countByEventId` só tem um consumidor (`createMemory.service.ts:32`). O rename evita que alguém o reuse
achando que conta só as visíveis.

### 2.3 Migration

**`20260615010715_trial_event_and_magic_link` (na branch, fora da `main`, nunca aplicada em produção):**

```sql
ALTER TABLE "event" ADD COLUMN "is_trial" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "magic_link" (...);
CREATE UNIQUE INDEX "magic_link_token_key" ON "magic_link"("token");
CREATE INDEX "magic_link_user_id_idx" ON "magic_link"("user_id");
ALTER TABLE "magic_link" ADD CONSTRAINT "magic_link_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
```

O que acontece no deploy: o `prisma migrate deploy` roda no start do container. A coluna com default
constante é alteração só de catálogo no Postgres 11 ou mais novo (o Supabase está acima disso), sem reescrever
a tabela `event`; o lock é curto. Todo evento existente fica com `is_trial = false` e se comporta como hoje.
A tabela `magic_link` nasce vazia. Durante a troca de container, a API antiga não conhece a coluna: o Prisma
dela ignora o campo na leitura e o default cobre o `INSERT`. A migration é aditiva e não precisa de backfill.
Reverter o código deixa a coluna e a tabela no banco sem efeito.

Ponto de atenção registrado em §6: a FK com `ON DELETE RESTRICT` impede a exclusão física de um usuário que
tenha magic link, e a exclusão de usuário é física (`user.repository.ts:15-21` não declara
`usesSoftDelete`). Na `main` a FK de `event.user_id` já tem o mesmo efeito para quem tem evento.

Não edite essa migration. Ela não está na `main`, mas já foi aplicada em bancos locais, e mudar o arquivo
causa divergência de checksum no `migrate dev`.

**Delta:** sem migration nova. O (e) e o (f) usam `is_trial`, `created_at` e `deleted_at`, que já
existem. O (b) só muda transição de status, e a D4 só muda um cálculo.

**Conversão sem registro (decisão D3):** o webhook grava `is_trial = false` na aprovação, e o evento
convertido fica igual a um evento pago comum. O "percentual de trials convertidos em pago" dos sinais de
pronto não tem como sair do banco depois deste delta. A solução recomendada (coluna anulável
`trial_converted_at`, preenchida pelo `endTrial`) virou follow-up.

### 2.4 Origem de cada dado exigido

| Dado na tela ou na regra | Origem | Precisa de algo novo? |
|--------------------------|--------|------------------------|
| Preço antes de publicar (g) | `plan.price` do plano `event_basic` habilitado (`plan.repository.ts:23-29`), o mesmo valor que o `CreatePaymentService` cobra (`createPayment.service.ts:23-29`) | Endpoint de leitura (`GET /v1/plan/current`) e hook na Web |
| "E-mail ativo" (d) | Decisão de quem opera, em `TRIAL_SIGNUP_ENABLED` | Config, endpoint de status e hook |
| Trials da conta na semana (e) | `event.is_trial`, `event.created_at`, inclusive apagados | Método de repositório |
| Envios do trial (f) | `memory` do evento, inclusive apagadas e ocultas | Troca do método de contagem |
| Janela do convidado no trial (D4) | `plan.accessDays` do `event_basic`, já lido em `createEvent.service.ts:58` | Só o cálculo |
| Trial convertido (métrica) | Nada | Fora do delta (D3, follow-up) |

## 3. Contrato API ↔ Web

O erro sai do filtro como `{ message, statusCode, code? }`, com `code` no nível de cima do corpo
(`httpException.filter.ts:65`). O nome `error.code` do contrato é só o caminho no objeto de erro do axios
(`error.response.data.code`).

### 3.1 Rotas

| Método e rota (`/v1`) | Guard | Situação | Entrada | Saída (`data`) |
|-----------------------|-------|----------|---------|----------------|
| `POST /auth/sign-up-passwordless` | nenhum (público) | Na branch; delta: 403 com a flag desligada | `{ email }` | `UserDTO`, `meta.tokens` |
| `GET /auth/sign-up-passwordless/status` | nenhum (público, sem custo) | Delta (d) | | `{ enabled: boolean }` |
| `POST /auth/magic-link` | nenhum | Na branch | `{ email }` | `{ sent: true }` |
| `POST /auth/magic-link/verify` | nenhum | Na branch | `{ token }` | `UserDTO`, `meta.tokens` |
| `POST /event` com `isTrial` | `JwtAuthGuard` | Na branch; delta: 403 do limite semanal | multipart atual + `isTrial` | `EventDTO` |
| `POST /event/:id/convert-to-paid` | `JwtAuthGuard` | Na branch; delta: 400 e 404 novos | | `EventDTO` com `payment.paymentUrl` |
| `GET /plan/current` | `JwtAuthGuard` | Delta (g) | | `PlanDTO` |
| `POST /memory` | `JwtEventAuthGuard` + `EventEndAtGuard` | Na branch; delta: contagem e mensagem | | `MemoryDTO` |
| `POST /memory/download` | nenhum (pendência §3 do PRE-PRODUCTION) | Na branch; delta: checagem de todas | `{ memoryIds }` | arquivo |
| `POST /webhook/payment/process-payment` | nenhum aplicado (§6) | Na branch; delta: trial volta a `DRAFT` | evento Stripe | vazio |

Exemplos:

```http
GET /v1/auth/sign-up-passwordless/status
200 { "data": { "enabled": true } }

GET /v1/plan/current
Authorization: Bearer <accessToken>
200 { "data": { "id": "…", "type": "event_basic", "description": "…", "price": 14990, "enabled": true, "accessDays": 30, "createdAt": "…", "updatedAt": "…" } }

POST /v1/event/3f1c…/convert-to-paid   (evento já publicado)
400 { "message": "Este evento já foi publicado ou não é um evento de teste.", "statusCode": 400, "code": "EVENT_NOT_CONVERTIBLE" }

POST /v1/event   (multipart, isTrial=true, segundo trial em 7 dias)
403 { "message": "Você já criou um evento de teste nos últimos 7 dias.", "statusCode": 403, "code": "TRIAL_WEEKLY_LIMIT_REACHED" }
```

Os valores de `price` e `accessDays` acima são ilustrativos.

### 3.2 Erros

| Classe | Base | HTTP | `code` | Mensagem pt-BR | Situação |
|--------|------|------|--------|----------------|----------|
| `SignUpPasswordlessErrors.EmailAlreadyExists` | `Conflict` | 409 | `EMAIL_ALREADY_EXISTS` | Este e-mail já está cadastrado | Na branch |
| `SignUpPasswordlessErrors.SignUpDisabled` | `NotCreated` | 403 | `PASSWORDLESS_SIGNUP_DISABLED` | O cadastro só com e-mail não está disponível no momento. | Delta (d) |
| `VerifyMagicLinkErrors.MagicLinkInvalid` / `MagicLinkExpired` | `NotAuthorized` | 401 | `MAGIC_LINK_INVALID` / `MAGIC_LINK_EXPIRED` | Link de acesso inválido / expirado | Na branch |
| `CreateEventErrors.TrialMaxDurationExceeded` | `InvalidParam` | 400 | `TRIAL_MAX_DURATION_EXCEEDED` | O evento trial deve ter no máximo 7 dias de duração | Na branch |
| `CreateEventErrors.TrialWeeklyLimitReached` | `NotCreated` | 403 | `TRIAL_WEEKLY_LIMIT_REACHED` | Você já criou um evento de teste nos últimos 7 dias. | Delta (e) |
| `ConvertToPaidErrors.EventNotFound` | `NotFound` | 404 | | Evento não encontrado | Na branch; delta: também para evento de outro dono |
| `ConvertToPaidErrors.NotEventOwner` | `NotAuthorized` | 401 | | | Delta: **removida** (a) |
| `ConvertToPaidErrors.EventNotConvertible` | `InvalidParam` | 400 | `EVENT_NOT_CONVERTIBLE` | Este evento já foi publicado ou não é um evento de teste. | Delta (a) |
| `ConvertToPaidErrors.PlanNotFound` | `NotFound` | 404 | | Plano não encontrado | Na branch |
| `FindCurrentPlanErrors.PlanNotFound` | `NotFound` | 404 | | Nenhum plano disponível no momento | Delta (g) |
| `CreateMemoryErrors.TrialMemoryLimitReached` | `NotCreated` | 403 | `TRIAL_MEMORY_LIMIT_REACHED` | Este evento de teste já recebeu o limite de 10 fotos. | Na branch; delta: mensagem para o convidado |
| `SignInByTokenErrors.TrialAccessExpired`, `FindEventByIdForGuestErrors.TrialAccessExpired` | `NotAuthorized` | 401 | `TRIAL_ACCESS_EXPIRED` | O período de acesso do evento trial expirou | Na branch |
| `DownloadMemoriesErrors.DownloadNotAllowedOnTrial` | `NotCreated` | 403 | `DOWNLOAD_NOT_ALLOWED_ON_TRIAL` | Download não disponível em eventos trial | Na branch |

Por que `NotEventOwner` sai: um 401 para o `client` autenticado limpa os cookies e desloga o organizador
(`apps/web/src/lib/clients/client.ts:80-85`; `docs/ARCHITECTURE.md:111`), e o checklist pede 404 para
recurso alheio (`docs/review-checklist.md` §4).

Por que 400 em `EventNotConvertible`: a tabela de `apps/api/CLAUDE.md` manda "regra inválida" para
`InvalidParam`. A Web não reage a esse erro além de mostrar a mensagem.

### 3.3 Quem consome na Web

| Mudança | Consumidor | Ação |
|---------|------------|------|
| `code` no erro | `FormattedError` descarta tudo menos `message` e `status` (`formattedError.ts:3-11`); `useAuth.signUpPasswordless` troca o erro por `new Error(message)` (`useAuth.ts:143`) | `FormattedError.code`; o store relança o erro original |
| 401 → 404 na conversão | `confirmar-pagamento/page.tsx:37-45` | nenhuma (mostra a mensagem) |
| `EVENT_NOT_CONVERTIBLE` | mesma tela | nenhuma; o polling já atualiza o status |
| `TRIAL_WEEKLY_LIMIT_REACHED`, `EMAIL_ALREADY_EXISTS`, `PASSWORDLESS_SIGNUP_DISABLED` | wizard (`TrialWizard/index.tsx:80-95`) | estado de erro por `code` (i) |
| `GET /plan/current` | `confirmar-pagamento` | service, tipo e hook novos (g) |
| `GET /auth/sign-up-passwordless/status` | `Home.tsx` | service, tipo e hook novos (d) |
| `MAGIC_LINK_*` | `/entrar/magic` | texto e link para pedir outro (c) |

Ordem de deploy: a API sobe no merge e a Vercel publica a Web logo depois. Nada é removido do contrato que
a Web publicada usa, então não há período de convivência a planejar. Na janela entre os dois deploys, a Web
antiga não chama os endpoints novos e continua funcionando.

## 4. API (`apps/api`)

### 4.1 Rotas e guards

Os quatro endpoints de auth sem senha são públicos de propósito (cadastro e login). O status do cadastro sem
senha é público e não gera custo. `GET /plan/current` usa `JwtAuthGuard`, porque só o organizador logado
precisa do preço. A conversão continua com `JwtAuthGuard` e checagem de dono no service (admin isento).

`GET /plan/current` convive com `GET /plan/:id` (`findPlanById.controller.ts:11-17`, `ParseUUIDPipe`). No
roteador do Fastify, segmento estático tem prioridade sobre parâmetro, então `current` não cai no `:id`. Um
e2e curto prova (§7).

### 4.2 Domínio e persistência

- Método novo na entidade `Event`: `endTrial(accessDays?: number | null)`. Desliga `isTrial` e, com
  `accessDays > 0`, recalcula `availableUntil = endOfDay(addDays(endAt, accessDays))`. É regra pura, sem
  infra. Usado pelo webhook na aprovação e pela conversão quando o plano é gratuito, que hoje publica sem
  tirar os limites (`convertToPaid.service.ts:51-53`). Não grava data de conversão (D3).
- `validateEventAccess` é um dos legados que injetam infra (`apps/api/CLAUDE.md`). O delta só troca a
  condição de status, sem ampliar a dependência.
- Repositórios: os dois métodos da §2.2, com fake atualizado.
- Transação: conversão, webhook e cadastro sem senha já rodam em `transactionManager.run`
  (`convertToPaid.controller.ts:32-34`, `processPayment.controller.ts:22`, `signUpPasswordless.controller.ts:26`).

### 4.3 Regras novas, uma por item

- **(a)** Converte só `isTrial && status ∈ {DRAFT, PENDING_PAYMENT}`. Em `PENDING_PAYMENT` com pagamento
  `PENDING` e `paymentUrl`, devolve o mesmo evento (idempotência). Qualquer outro caso lança
  `EventNotConvertible` antes de chamar a Stripe.
- **(b)** No webhook, para evento trial, `expired` e `async_payment_failed` levam o evento a `DRAFT` (o
  pagamento vai a `EXPIRED` ou `REJECTED`, como hoje). Evento que não é trial mantém o comportamento atual
  (`CANCELLED` e `PENDING_PAYMENT`). `validateEventAccess` aceita trial em `DRAFT` e em `PENDING_PAYMENT`.
  Teto de fotos, download bloqueado e janela de acesso não mudam até a aprovação.
- **(e)** Decisão D2. Na criação com `isTrial` por usuário que não é admin, conta os trials da conta
  criados nos últimos 7 dias (janela móvel a partir da criação), inclusive apagados. Com 1 ou mais, lança
  `TrialWeeklyLimitReached`. Constantes `TRIAL_CREATION_WINDOW_DAYS = 7` e `MAX_TRIALS_PER_WINDOW = 1` em
  `consts.ts`. Trial já convertido em pago não conta: a consulta filtra `isTrial: true`, e o `endTrial`
  desliga a marca na aprovação.
- **D4** No `createEvent`, a janela do convidado no trial passa a ser
  `endOfDay(addDays(endAt, min(TRIAL_ACCESS_DAYS, plan.accessDays)))`. Sem plano, ou com `accessDays` nulo
  ou menor que 1, vale `TRIAL_ACCESS_DAYS` (7), que é a regra da spec. O trial nunca dá mais tempo de galeria
  que o plano pago.
- **(f)** O teto usa `countUploadsByEventId`. A contagem não filtra `hidden` nem `deletedAt`.
- **(h)** `resolveUniqueSlug` corta a base para caber o sufixo nos 50 caracteres e tira hífen ou underscore
  do fim antes de anexar.
- **(j)** O stub do e-mail registra só o assunto e o aviso de que não enviou. A falha de envio também deixa
  de registrar o destinatário (e-mail é dado pessoal; `docs/review-checklist.md` §4).
- **(k)** Junta os `eventId` distintos das memórias pedidas, busca com `findByIds` e bloqueia se qualquer
  um for trial. Se faltar algum evento (apagado), responde `MemoriesNotFound`, para não liberar por omissão.
- **(n)** `updateEvent` passa `isTrial: currentEvent.isTrial` ao recriar o `Event`.
- **(d)** `SignUpPasswordlessService` recusa com `SignUpDisabled` quando a flag está desligada. O use case
  de status lê a mesma flag.

### 4.4 Concorrência

- Duas conversões simultâneas do mesmo trial criam duas sessões; a última grava `paymentId`. Se o
  organizador pagar a sessão perdida, o webhook não acha o evento e a cobrança não publica. A tela bloqueia
  o duplo clique com `isPending` (`confirmar-pagamento/page.tsx:178`); o risco fica com duas abas abertas.
- Contar e depois inserir deixa passar alguns envios além de 10 com convidados enviando no mesmo instante.
  Aceitável para um evento de teste.
- Duas criações de trial simultâneas da mesma conta passam pelo (e). O wizard cria uma por vez.

## 5. Front-end (`apps/web`)

### 5.1 Rotas

Nenhuma rota nova. Mudam `/` (Home e wizard), `/entrar`, `/entrar/magic`,
`/painel/eventos/[id]/{layout,confirmar-pagamento,acessos,detalhes}` e o `EventCard` da listagem. O
`proxy.ts` já trata `/entrar/magic` como público (`proxy.ts:11-18`).

### 5.2 Dados

| Peça | Arquivo | Situação |
|------|---------|----------|
| `AuthService.getSignUpPasswordlessStatus()` | `src/lib/services/auth/service.ts` | Delta (d) |
| `PlanService.findCurrent()` | `src/lib/services/plan/service.ts` | Delta (g) |
| `useSignUpPasswordlessStatus()` (`SIGN_UP_PASSWORDLESS_STATUS`) | `src/shared/hooks/` | Delta (d) |
| `useFindCurrentPlan({ enabled })` (`FIND_CURRENT_PLAN`) | `src/shared/hooks/` | Delta (g) |
| `useRequestMagicLink()` (mutation) | `src/shared/hooks/` | Delta (c) |
| `FormattedError.code` | `src/shared/utils/helpers/formattedError.ts` | Delta (i) |
| `API_ERROR_CODES` | `src/shared/consts/apiErrorCodes.ts` | Delta (i) |
| `slugify()` | `src/shared/utils/helpers/slugify.ts` | Delta (h) |

O wizard continua chamando `client.eventService.create` direto, como já faz (`useTrialOnboarding.ts:14-17`
explica: a mutation do `useEventCrud` força um redirect).

### 5.3 Formulários

| Formulário | Campos | Componente | Schema Yup |
|------------|--------|------------|------------|
| Pedido de link em `/entrar` (c) | `email` | `HookFormInput type="email"` | `requestMagicLinkSchema` em `src/lib/services/auth/schema.ts`: `email().required()`, mensagens "E-mail inválido" e "E-mail é obrigatório" |
| Wizard, passo do evento | sem mudança de campos | | `eventStepSchema` sem mudança |

Estados: botão com `loading`/`isPending` em todo envio; confirmação depois do pedido de link; erro pelo
`useAlert()` com `handleClientError`, exceto no wizard, que mostra o erro no próprio passo.

### 5.4 Tema, idioma e mobile

Superfícies novas ou alteradas para o QA conferir em light e dark, a 375 px:

- formulário de pedido de link e a confirmação em `/entrar`;
- erro e link "Pedir um novo link" em `/entrar/magic`;
- estados de erro do wizard (conta existente, limite semanal, cadastro desligado, erro genérico);
- bloco de preço e aviso de checkout pendente em `confirmar-pagamento`;
- rótulo do botão do `TrialBanner` com checkout pendente.

Toda cor sai dos tokens (`soft-gold`, `matte-black`, `snow-white`, escalas `gray`) com variante `dark:`,
seguindo `TrialBanner/index.tsx:13-17`.

### 5.5 Performance

- Home: um `GET` pequeno ao montar (status do cadastro sem senha). O botão "Criar meu evento" não muda de
  lugar nem de texto, então não há deslocamento de layout e o LCP continua sendo a imagem do hero. O wizard
  segue em `dynamic(..., { ssr: false })` (`Home.tsx:20-21`).
- Wizard: comprimir a capa usa `useMemory.compressImage` (`src/shared/store/useMemory.ts:160`), que já
  existe. O store entra no chunk do wizard, que só carrega no clique.
- Frente do convidado: nenhum JS novo. A única mudança é a mensagem da API no 11º envio.

## 6. Autorização e segurança

| Regra | Camada |
|-------|--------|
| Conversão só pelo dono (ou admin); evento alheio responde 404 | `ConvertToPaidService` |
| Conversão só de trial não publicado; nada de cobrança nova em evento pago | `ConvertToPaidService` |
| Trial com checkout aberto aceita convidado | `validateEventAccess` (via `jwtEvent.strategy.ts:24` e `signInByToken`) |
| Teto de envios inclui apagadas e ocultas | `CreateMemoryService` |
| Download bloqueado se qualquer memória pedida for de trial | `DownloadMemoriesService` |
| Cadastro sem senha recusado com a flag desligada | `SignUpPasswordlessService` |
| Log do e-mail sem link, token nem destinatário | `NodemailerService` |
| Esconder o CTA na home | só UX; a API repete a regra acima |

O convidado de um trial não alcança outro evento: o `event-token` carrega o id do evento, e o delta não muda
isso.

LGPD: fotos de trial ficam no S3 sem prazo de limpeza (fora do corte, já na spec). O cadastro sem senha
continua aceitando o e-mail de outra pessoa (risco da spec); a flag do (d) e o limite de envio da spec
`magic-link-rate-limit` reduzem a exposição.

Achados fora do corte (vão para o `review.md` e, os de operação, para o `PRE-PRODUCTION.md`):

1. `StripeWebhookGuard` não está aplicado em `ProcessPaymentController` (`processPayment.controller.ts:10-25`).
   A rota da API aceita qualquer chamada, com ou sem `x-api-secret`. O `PRE-PRODUCTION.md` §2 descreve o guard
   como se estivesse ativo. A conversão do trial depende desse webhook. Decisão D5: fora do delta; o
   `/develop` corrige o texto do §2 e a correção do guard vira follow-up.
2. `GET /event/:id` e `PUT /event/:id` não conferem o dono. Qualquer conta logada lê ou edita evento alheio
   se souber o id (UUID). Pré-existente; o `/cadastro` já cria conta na hora, então o trial não muda a
   exposição. Recomendo uma spec própria.
3. A FK `magic_link_user_id_fkey` com `RESTRICT` faz o `deleteUser` (exclusão física) falhar para conta com
   magic link, o que inclui toda conta sem senha. Pré-existente para conta com evento.
4. O magic link vale para conta de admin (risco já na spec).

## 7. Testes

Nível mais barato que prova o comportamento. O unitário com fakes cobre regra, cada `throw` e dono do
recurso; o e2e entra quando o objeto do teste é HTTP, guard, filtro ou consulta Prisma real.

| Arquivo | Nível | Casos | O que o e2e prova que o unitário não prova |
|---------|-------|-------|---------------------------------------------|
| `createEvent.service.spec.ts` | unit | `availableUntil` do trial = fim do dia de `endAt + 7` com plano de 30 dias; = fim do dia de `endAt + 3` com plano de 3 dias; = `endAt + 7` sem plano ou com `accessDays` nulo (D4); slug repetido vira `<base>-2`; base de 50 caracteres com sufixo fica com no máximo 50; `TrialWeeklyLimitReached` com contagem 1; admin não consulta a contagem; evento comum não consulta | |
| `convertToPaid.service.spec.ts` | unit | `EventNotConvertible` para não trial, trial `PUBLISHED`, trial `CANCELLED`; evento de outro dono lança `EventNotFound`; trial `PENDING_PAYMENT` com pagamento pendente é idempotente; trial `PENDING_PAYMENT` com pagamento expirado cria cobrança nova; trial `DRAFT` cria cobrança; plano gratuito publica e chama `endTrial`. O teste atual em `:79-95` usa trial `PUBLISHED` e passa a esperar erro | |
| `processPayment.service.spec.ts` (novo) | unit | `completed` em trial: `PUBLISHED`, `isTrial` falso, `availableUntil` pelo `plan.accessDays`, `paidAt`; `expired` em trial: `DRAFT` e pagamento `EXPIRED`; `expired` em evento comum: `CANCELLED`; `async_payment_failed` em trial: `DRAFT`; mesmo status reentregue não atualiza; `expired` depois de aprovado é ignorado; evento não encontrado lança `NotFound` | |
| `validateEventAccess.service.spec.ts` | unit | trial `PENDING_PAYMENT` passa; evento comum `PENDING_PAYMENT` não passa; trial `CANCELLED` não passa | |
| `createMemory.service.spec.ts` | unit | troca `countByEventId` por `countUploadsByEventId` (`:126`) | |
| `downloadMemories.service.spec.ts` | unit | memórias de dois eventos, o segundo trial, lança `DownloadNotAllowedOnTrial`; evento ausente lança `MemoriesNotFound`; nenhum evento trial baixa | |
| `updateEvent.service.spec.ts` | unit | atualizar um trial mantém `isTrial` verdadeiro no `update` | |
| `signUpPasswordless.service.spec.ts` | unit | flag desligada lança `SignUpDisabled` e não cria usuário | |
| `getSignUpPasswordlessStatus.service.spec.ts` (novo) | unit | devolve `enabled` conforme a flag | |
| `findCurrentPlan.service.spec.ts` (novo) | unit | plano encontrado; `PlanNotFound` | |
| `nodemailer.service.spec.ts` (novo) | unit | sem `mail.host`, o `warn` não contém o token, o link nem o destinatário | |
| `signUpPasswordless.controller.e2e-spec.ts` (novo) | e2e | 200 com `data` e `meta.tokens`, usuário e `magic_link` gravados; 409 com `code: EMAIL_ALREADY_EXISTS` no corpo; 400 com e-mail inválido | rota pública montada, `ValidationPipe`, `code` saindo do `HttpExceptionFilter`, transação gravando as duas tabelas |
| `requestMagicLink.controller.e2e-spec.ts` (novo) | e2e | e-mail existente e e-mail desconhecido recebem o mesmo 200 e o mesmo corpo; só o existente ganha linha em `magic_link` | anti-enumeração no nível HTTP |
| `verifyMagicLink.controller.e2e-spec.ts` (novo) | e2e | 200 com sessão; o mesmo token de novo dá 401 `MAGIC_LINK_INVALID`; token vencido dá 401 `MAGIC_LINK_EXPIRED` | `findByToken` real pelo `manager()` (a coluna `deleted_at` de `magic_link` existe por causa dele) e consumo persistido |
| `convertToPaid.controller.e2e-spec.ts` (novo) | e2e | sem token, 401; evento de outro dono, 404; evento publicado, 400 `EVENT_NOT_CONVERTIBLE` sem linha nova em `payment`; trial `DRAFT` com Stripe mockado, 200, `pending_payment` e `payment` gravados; segunda chamada devolve a mesma `paymentUrl` sem `payment` novo | guard, status HTTP, contagem real de `payment` |
| `createEvent.controller.e2e-spec.ts` (caso novo) | e2e | conta com um trial apagado (`deleted_at` preenchido) nos últimos 7 dias recebe 403 `TRIAL_WEEKLY_LIMIT_REACHED` | `_count` da relação contando linha apagada, contra o Postgres |
| `createMemory.controller.e2e-spec.ts` (caso novo) | e2e | trial com 10 memórias, parte apagada, recusa o 11º envio com 403 `TRIAL_MEMORY_LIMIT_REACHED` | mesma coisa para `memory` |
| `findCurrentPlan.controller.e2e-spec.ts` (novo) | e2e | `GET /v1/plan/current` com token devolve o plano; sem token, 401 | `current` não cai no `ParseUUIDPipe` de `/plan/:id` |

Notas para quem escrever os e2e:

- O e2e de `POST /memory` está comentado hoje (`createMemory.controller.e2e-spec.ts:45-60`, "fix this test
  when auth and guard are finalized"). Se o guard do convidado continuar impedindo o teste HTTP, o caso do
  (f) vira um e2e de repositório (`memory.repository.e2e-spec.ts`) chamando `countUploadsByEventId` contra o
  Postgres, e o motivo fica no `test/report.md`.
- O e2e do cadastro sem senha precisa da flag ligada. O jeito determinístico é definir
  `process.env.TRIAL_SIGNUP_ENABLED ??= 'true'` em `apps/api/jest.globalSetup-e2e.ts`, como o
  `setupPostgresSchema` já faz com `POSTGRES_URL`. Os workers do Jest herdam o ambiente.
- `getAuthenticatedUser` reaproveita o mesmo usuário no arquivo inteiro. O caso do limite semanal deve usar
  um usuário próprio, para não depender da ordem dos testes.

Web: sem testes automatizados. Os critérios de §9 e a passada de §8 cobrem.

## 8. O que o `/test` vai percorrer

Mobile 375 px primeiro, depois desktop; light e dark em cada tela com superfície nova (§5.4).

### 8.1 Como produzir cada estado

| Estado | Como |
|--------|------|
| Cadastro sem senha ligado ou desligado | `TRIAL_SIGNUP_ENABLED=true` ou ausente no `.env` da API; reiniciar a API |
| E-mail chegando | Mailpit (`pnpm db:up`), inbox em `http://localhost:8025`, `SMTP_HOST=localhost`, `SMTP_PORT=1025` |
| Sem SMTP | `SMTP_HOST` vazio; olhar o log da API |
| Plano com preço | `pnpm --filter @qinstante/api seed` (o seed cria `event_basic` com `accessDays: 30`, `prisma/seeding/plan.ts:8`) |
| Conversão sem Stripe | Plano com `price = 0`: a conversão publica direto e exercita o `endTrial` |
| Checkout real | Chave de teste da Stripe em `STRIPE_SECRET_KEY`; sem ela, o redirecionamento fica 🔒 |
| Checkout expirado ou recusado | `POST http://localhost:4000/v1/webhook/payment/process-payment` com `{ "type": "checkout.session.expired", "data": { "object": { "id": "<integratorId do payment>" } } }` (a rota não tem guard aplicado, §6) |
| Pagamento aprovado | o mesmo `POST` com `checkout.session.completed` |
| Trial vencido | `UPDATE event SET available_until = now() - interval '1 day' WHERE id = '<id>'` |
| Fotos apagadas no trial | apagar pelo painel (`/detalhes`) depois de enviar |
| Falha na criação do evento depois da conta criada | anexar como capa um arquivo que o `FileValidatorInterceptor` recusa (tipo fora de `image/jpeg`, `image/png`, `image/webp`), porque a compressão do (i) já resolve o caso de capa grande |

### 8.2 Fluxos

1. Visitante, cadastro ligado: home → "Criar meu evento" → e-mail → "Casamento Ana & João" com período de um
   dia e capa → sucesso com o texto do link de 30 minutos → "Acessar meu evento" → `/acessos` com banner e QR
   code. O link do QR não tem acento nem `&`.
2. Mesmo e-mail de novo, deslogado: estado "Já existe uma conta" → "Receber link de acesso por e-mail" → a
   mensagem chega no Mailpit.
3. Falha depois da conta criada (§8.1) → "Tentar novamente" sem a capa → evento criado, sem 409. O botão
   "Voltar" do passo do evento não aparece depois que a conta existe.
4. `/entrar` → "Receber link de acesso por e-mail" → confirmação genérica → link do Mailpit → `/painel`.
   Abrir o mesmo link de novo → mensagem de link usado e "Pedir um novo link".
5. Convidado no celular: abrir o QR do trial → enviar até 10 fotos → organizador apaga uma → 11ª recusada
   com a mensagem do teto. Galeria com o aviso de demonstração e sem download.
6. Conversão: `confirmar-pagamento` do trial mostra o preço antes do clique → "Publicar evento" → voltar sem
   pagar → `/acessos` e `/detalhes` continuam abrindo, banner com "Concluir pagamento", convidado continua
   entrando → simular `expired` → evento em `DRAFT`, "Publicar evento" cria sessão nova → simular
   `completed` → publicado, download liberado, sem teto.
7. `POST /v1/event/<id de evento pago>/convert-to-paid` → 400 `EVENT_NOT_CONVERTIBLE`, nenhuma linha nova em
   `payment`.
8. Cadastro desligado: "Criar meu evento" leva a `/entrar`; `POST /v1/auth/sign-up-passwordless` → 403.
9. Segundo trial pela API na mesma conta, inclusive depois de apagar o primeiro → 403
   `TRIAL_WEEKLY_LIMIT_REACHED`.
10. Editar o nome de um trial no painel → o banner continua e o convidado continua entrando.
11. `POST /v1/memory/download` com ids de um evento pago e de um trial → 403.
12. Sem SMTP: pedir link → o log da API não tem token, link nem e-mail.
13. Trial vencido no celular: a mensagem aparece antes do redirecionamento para a home.

### 8.3 A medir no `/test` (não fecha por leitura)

- `/entrar/magic` em `pnpm dev`: o React Strict Mode roda o efeito duas vezes, e hoje a segunda chamada
  consome um token já usado (`magic/page.tsx:21-56`). O (c) corrige; o `/test` confere em dev.
- Evento de um dia: o `CreateEventDTO` exige `endAt > startAt` (`createEvent.dto.ts:21-35`), e o resultado
  depende do horário que o `RangePicker` envia.
- Rótulo do erro do `TRIAL_ACCESS_EXPIRED` no celular antes do redirect do `eventClient`
  (`src/lib/clients/event.ts:69-74`).

### 8.4 O que fica 🔒 sem infra externa

Entrega real de e-mail pela Resend, checkout real da Stripe sem chave de teste e o webhook chegando pela
Stripe (o `/test` simula com `POST` direto).

## 9. Critérios de aceite

# Critérios de Aceite (Checklist)

- [ ] **Visitante cria conta e evento de teste pela home**
  Com o cadastro sem senha ligado, o visitante deslogado clica em "Criar meu evento", informa e-mail, nome,
  período de até 7 dias e capa opcional, e chega à tela de sucesso. O evento nasce em `draft`, com
  `is_trial = true`, `available_until` no fim do dia de `endAt + min(7, accessDays do plano)` (com o seed de
  30 dias, `endAt + 7`), e o QR code em `/acessos` abre a página do convidado.

- [ ] **Nome de evento pt-BR gera link válido**
  "Casamento Ana & João", "Festa da Lúcia", "Jô" e um nome com 120 caracteres geram slug só com `a-z`, `0-9`
  e hífen, entre 3 e 50 caracteres, sem hífen nas pontas. Um nome só com emoji ou símbolos gera um slug de
  reserva válido em vez de erro 400.

- [ ] **Slug repetido ganha sufixo dentro do limite**
  Dois trials com o mesmo nome geram `<base>` e `<base>-2`. Com uma base de 50 caracteres, o slug final
  continua com no máximo 50 caracteres e sem hífen antes do sufixo.

- [ ] **Capa grande do celular não derruba a criação**
  Uma foto de câmera acima de 5 MB é comprimida no navegador antes do envio e o evento é criado com a capa.
  Sem capa, o evento é criado normalmente.

- [ ] **"Tentar novamente" não repete o cadastro**
  Se a conta foi criada e o evento falhou, "Tentar novamente" cria só o evento e não aparece o 409 de e-mail
  existente. Depois que a conta existe, o passo do evento não mostra "Voltar", para o e-mail não mudar no
  meio do fluxo.

- [ ] **E-mail já cadastrado leva ao pedido de link**
  O wizard com um e-mail que já tem conta mostra "Já existe uma conta com este e-mail" e o botão "Receber link
  de acesso por e-mail", decidido pelo `code` `EMAIL_ALREADY_EXISTS` e não pelo texto. Clicar envia o link e
  mostra a confirmação; o botão fica bloqueado enquanto envia.

- [ ] **Tela de sucesso explica o link**
  A tela de sucesso diz que o link enviado vale por 30 minutos e funciona uma vez, e indica onde pedir outro.
  A frase "para voltar quando quiser" não aparece mais.

- [ ] **Pedido de link em /entrar**
  Em `/entrar`, "Receber link de acesso por e-mail" mostra um formulário só com e-mail. E-mail vazio ou
  inválido mostra a mensagem do Yup sem chamar a API. E-mail válido, com ou sem conta, mostra a mesma
  confirmação genérica e a API responde 200 `{ "data": { "sent": true } }` nos dois casos. Duplo clique não
  envia duas vezes.

- [ ] **Magic link entra uma vez**
  O link do e-mail abre `/entrar/magic`, troca o token por sessão e leva ao `/painel`, inclusive em
  `pnpm dev`. O mesmo link de novo mostra que o link expirou ou já foi usado (401 `MAGIC_LINK_INVALID`) e
  oferece "Pedir um novo link", que abre `/entrar` no formulário de link. Link com mais de 30 minutos dá 401
  `MAGIC_LINK_EXPIRED` com a mesma saída. Sem `token`, a página volta para `/entrar`.

- [ ] **CTA de trial segue o cadastro sem senha**
  Com `TRIAL_SIGNUP_ENABLED` diferente de `true`, `GET /v1/auth/sign-up-passwordless/status` responde
  `{ "enabled": false }`, "Criar meu evento" leva o visitante a `/entrar` como na `main`, e
  `POST /v1/auth/sign-up-passwordless` responde 403 `PASSWORDLESS_SIGNUP_DISABLED`. Com a API fora do ar, a
  home trata o cadastro como desligado. Logado, o botão leva a `/painel/eventos/cadastrar` nos dois casos.

- [ ] **Um trial por conta a cada 7 dias**
  Uma conta comum que criou um trial há menos de 7 dias recebe 403 `TRIAL_WEEKLY_LIMIT_REACHED` ao criar
  outro pela API, mesmo que o primeiro tenha sido apagado. Com o último trial criado há mais de 7 dias, a
  criação passa. Admin não tem limite. Evento que não é trial não é afetado.

- [ ] **Teto de 10 envios conta apagadas e ocultas**
  O convidado envia 10 fotos ao trial; com uma ocultada e outra apagada pelo organizador, o 11º envio
  responde 403 `TRIAL_MEMORY_LIMIT_REACHED` com a mensagem "Este evento de teste já recebeu o limite de 10
  fotos.", e o celular mostra essa mensagem. Evento pago não tem teto.

- [ ] **Preço aparece antes de publicar**
  Em `confirmar-pagamento` de um trial em `draft`, o valor do plano aparece formatado em reais antes do
  clique em "Publicar evento", e é o mesmo valor da sessão criada na Stripe. Enquanto o preço carrega, o
  botão fica bloqueado; se `GET /v1/plan/current` falhar, a tela diz que não conseguiu carregar o valor e o
  botão continua bloqueado.

- [ ] **Conversão só de trial não publicado**
  `POST /v1/event/:id/convert-to-paid` em evento que não é trial, ou em trial `published`, `in_progress`,
  `completed` ou `cancelled`, responde 400 `EVENT_NOT_CONVERTIBLE` e não cria linha em `payment` nem sessão
  na Stripe. Evento de outro dono responde 404 "Evento não encontrado" e não desloga quem chamou. Duas chamadas
  seguidas num trial com checkout aberto devolvem a mesma `paymentUrl`.

- [ ] **Checkout aberto não derruba o trial**
  Com o trial em `pending_payment`, o convidado continua entrando e enviando fotos dentro do teto, e o
  organizador continua abrindo `/acessos` e `/detalhes` sem ser mandado para `confirmar-pagamento`. O
  `EventCard` leva aos detalhes, e o banner mostra "Concluir pagamento". Evento pago comum em
  `pending_payment` continua sendo levado a `confirmar-pagamento`, como hoje.

- [ ] **Checkout expirado ou recusado devolve o trial**
  `checkout.session.expired` ou `checkout.session.async_payment_failed` para um trial deixam o evento em
  `draft` com o pagamento `expired` ou `rejected`, e "Publicar evento" volta a criar uma sessão nova. Para
  evento que não é trial, `expired` continua levando a `cancelled`. Um `expired` que chega depois de um
  `completed` não muda nada.

- [ ] **Pagamento aprovado tira os limites**
  `checkout.session.completed` para um trial deixa o evento `published`, com `is_trial = false`, `paid_at`
  preenchido e `available_until` no fim do dia de `endAt + plan.accessDays`. Depois disso o download funciona
  no painel e na galeria, o 11º envio é aceito, o banner some e a tela de pagamento leva a `/acessos`.

- [ ] **Editar o trial não tira o trial**
  Renomear ou trocar a capa de um trial pelo painel mantém `is_trial = true`: o banner continua, o convidado
  continua entrando e o teto continua valendo.

- [ ] **Download do trial bloqueado para qualquer combinação**
  `POST /v1/memory/download` com uma memória de trial, ou com memórias de um evento pago e de um trial
  misturadas em qualquer ordem, responde 403 `DOWNLOAD_NOT_ALLOWED_ON_TRIAL`. Com memória de evento apagado,
  responde 400. Só memórias de eventos pagos baixam.

- [ ] **Log sem credencial**
  Com `SMTP_HOST` vazio, cadastro sem senha e pedido de link registram só o assunto e o aviso de que o e-mail
  não foi enviado. O log da API não contém o token, o link `/entrar/magic?token=` nem o endereço de e-mail.

- [ ] **Convidado de trial vencido entende o que houve**
  Depois de `available_until`, abrir o link do trial responde 401 `TRIAL_ACCESS_EXPIRED`, e o celular mostra
  a mensagem antes de mandar para a home.

- [ ] **Telas novas nos dois temas e no celular**
  Formulário e confirmação de link em `/entrar`, erro de `/entrar/magic`, estados de erro do wizard, bloco de
  preço e aviso de checkout pendente funcionam a 375 px sem rolagem horizontal, com contraste legível em
  light e dark e foco visível nos botões.

---

# Etapa 2: blueprint técnico

## 10.1 Árvore de arquivos

```
apps/api/
├── .env.example                                                    Δ (d) TRIAL_SIGNUP_ENABLED
├── docker-compose.prod.yml                                         Δ (d) mapeia TRIAL_SIGNUP_ENABLED
├── jest.globalSetup-e2e.ts                                         Δ (l) liga a flag no e2e
├── prisma/
│   ├── schema/event.prisma                                         ✓ is_trial (sem mudança, D3)
│   ├── schema/user.prisma                                          ✓ MagicLinkModel
│   └── migrations/20260615010715_trial_event_and_magic_link/       ✓ não editar
└── src/
    ├── shared/config/configuration.ts                              ✓ mail/app · Δ (d) trial.signupEnabled
    ├── shared/utils/consts.ts                                      ✓ · Δ (e) janela e máximo
    ├── shared/services/mail/implementations/nodemailer/
    │   ├── nodemailer.service.ts                                   Δ (j)
    │   └── nodemailer.service.spec.ts                              Δ (l) novo
    ├── module/auth/useCases/
    │   ├── signUpPasswordless/                                     ✓ · Δ (d) erro e flag
    │   ├── getSignUpPasswordlessStatus/                            Δ (d) novo use case
    │   ├── createMagicLink/ requestMagicLink/ verifyMagicLink/     ✓ · Δ (l) e2e
    │   └── auth.module.ts                                          Δ registra o use case novo
    ├── module/billing/useCases/plan/
    │   ├── findCurrentPlan/                                        Δ (g) novo use case
    │   └── plan.module.ts                                          Δ registra
    ├── module/event/
    │   ├── domain/event/event.ts                                   ✓ isTrial · Δ endTrial()
    │   ├── domain/event/services/validateEventAccess/              Δ (b)
    │   ├── repositories/event.repository.interface.ts              Δ (e) countTrialsByUserIdSince
    │   ├── repositories/implementations/event.repository.ts        Δ (e)
    │   ├── repositories/memory.repository.interface.ts             Δ (f) countUploadsByEventId
    │   ├── repositories/implementations/memory.repository.ts       Δ (f)
    │   ├── repositories/tests/repositories/fake*.repository.ts     Δ fakes
    │   └── useCases/
    │       ├── event/createEvent/                                  ✓ · Δ (e) (h)
    │       ├── event/convertToPaid/                                ✓ · Δ (a)
    │       ├── event/updateEvent/updateEvent.service.ts            Δ (n)
    │       ├── memory/createMemory/                                ✓ · Δ (f)
    │       └── memory/downloadMemories/                            ✓ · Δ (k)
    └── module/webhook/useCases/payment/processPayment/
        ├── processPayment.service.ts                               ✓ · Δ (b)
        └── processPayment.service.spec.ts                          Δ (l) novo

apps/web/src/
├── app/(home)/components/
│   ├── Home.tsx                                                    ✓ · Δ (d)
│   └── TrialWizard/
│       ├── index.tsx                                               ✓ · Δ (i)
│       ├── useTrialOnboarding.ts                                   ✓ · Δ (h) (i)
│       └── steps/{EventStep,SuccessStep}.tsx                       ✓ · Δ (i) (c)
├── app/(painel)/(public)/entrar/
│   ├── page.tsx                                                    Δ (c)
│   ├── (components)/MagicLinkRequestForm/index.tsx                 Δ (c) novo
│   └── magic/page.tsx                                              ✓ · Δ (c)
├── app/(painel)/(private)/painel/(pages)/eventos/
│   ├── (components)/EventCard/index.tsx                            Δ (b)
│   └── (pages)/[id]/
│       ├── layout.tsx                                              Δ (b)
│       └── confirmar-pagamento/page.tsx                            ✓ · Δ (b) (g)
├── lib/services/auth/{service,types,schema}.ts                     ✓ · Δ (c) (d)
├── lib/services/plan/{service,types}.ts                            Δ (g)
├── shared/consts/apiErrorCodes.ts                                  Δ (i) novo
├── shared/hooks/
│   ├── useSignUpPasswordlessStatus.ts                              Δ (d) novo
│   ├── useFindCurrentPlan.ts                                       Δ (g) novo
│   └── useRequestMagicLink.ts                                      Δ (c) novo
├── shared/components/common/TrialBanner/index.tsx                  ✓ · Δ (b)
├── shared/components/common/TrialLimitsNotice/index.tsx            ✓ · Δ (f) texto
├── shared/store/useAuth.ts                                         ✓ · Δ (i) relança o erro
└── shared/utils/helpers/{formattedError,slugify,index}.ts          Δ (h) (i)
```

## 10.2 API, item a item

### Domínio: `Event.endTrial` (usado por (a) e (b))

```diff
 // apps/api/src/module/event/domain/event/event.ts
+import { addDays, endOfDay } from 'date-fns';
 ...
+  public endTrial(accessDays?: number | null): void {
+    if (!this.isTrial) {
+      return;
+    }
+
+    this.props.isTrial = false;
+
+    if (accessDays > 0) {
+      this.props.availableUntil = endOfDay(addDays(this.endAt, accessDays));
+    }
+  }
```

Sem data de conversão (D3). Quando o follow-up da métrica entrar, é aqui que `trialConvertedAt` passa a
ser gravado.

### D4: janela do convidado no `createEvent.service.ts`

```diff
-    // Evento trial: usável de imediato (sem pagamento), com janela de acesso estendida.
     if (event.isTrial) {
-      event.availableUntil = endOfDay(addDays(event.endAt, TRIAL_ACCESS_DAYS));
+      event.availableUntil = endOfDay(addDays(event.endAt, this.resolveTrialAccessDays(plan)));
     }
 ...
+  private resolveTrialAccessDays(plan?: Plan | null): number {
+    if (!plan?.accessDays || plan.accessDays < 1) {
+      return TRIAL_ACCESS_DAYS;
+    }
+
+    return Math.min(TRIAL_ACCESS_DAYS, plan.accessDays);
+  }
```

O comentário fica com a regra: o trial nunca dá mais tempo de galeria que o plano pago.

### (a) `convertToPaid.service.ts`

```diff
   async execute(dto: ConvertToPaidDTO) {
     const event = await this.eventRepo.findCompleteById(dto.eventId);

-    if (!event) {
+    if (!event || (!dto.isAdmin && event.userId.toValue() !== dto.userId)) {
       throw new ConvertToPaidErrors.EventNotFound();
     }

-    if (!dto.isAdmin && event.userId.toValue() !== dto.userId) {
-      throw new ConvertToPaidErrors.NotEventOwner();
-    }
+    const convertibleStatuses = [EventStatusEnum.DRAFT, EventStatusEnum.PENDING_PAYMENT];
+
+    if (!event.isTrial || !convertibleStatuses.includes(event.status.value)) {
+      throw new ConvertToPaidErrors.EventNotConvertible();
+    }

-    if (event.status.value === EventStatusEnum.PENDING_PAYMENT && event.payment?.paymentUrl) {
+    const hasOpenCheckout =
+      event.status.value === EventStatusEnum.PENDING_PAYMENT &&
+      event.payment?.status.value === PaymentStatusEnum.PENDING &&
+      !!event.payment?.paymentUrl;
+
+    if (hasOpenCheckout) {
       return event;
     }
     ...
     if (!payment) {
       event.status = EventStatus.create(EventStatusEnum.PUBLISHED);
+      event.endTrial(plan.accessDays);
     } else {
```

`convertToPaid.error.ts`: remove `NotEventOwner`, acrescenta:

```ts
export class EventNotConvertible extends GenericErrors.InvalidParam {
  constructor() {
    super('Este evento já foi publicado ou não é um evento de teste.', 'EVENT_NOT_CONVERTIBLE');
  }
}
```

### (b) `processPayment.service.ts` e `validateEventAccess.service.ts`

```diff
     // depois do switch e das guardas de idempotência (linhas 52-68)
+    if (event.isTrial && newPaymentStatus !== PaymentStatusEnum.APPROVED) {
+      newEventStatus = EventStatusEnum.DRAFT;
+    }
+
     event.status = EventStatus.create(newEventStatus);
     event.payment.status = PaymentStatus.create(newPaymentStatus);

     if (newPaymentStatus === PaymentStatusEnum.APPROVED) {
       event.payment.paidAt = new Date();

-      if (event.isTrial) {
-        event.isTrial = false;
-        const plan = await this.planRepo.findById(event.payment.planId.toValue());
-        if (plan?.accessDays > 0) {
-          event.availableUntil = endOfDay(addDays(event.endAt, plan.accessDays));
-        }
-      }
+      if (event.isTrial) {
+        const plan = await this.planRepo.findById(event.payment.planId.toValue());
+        event.endTrial(plan?.accessDays);
+      }
     }
```

A regra do trial fica antes da atribuição, e as guardas de idempotência (`:59-68`) continuam valendo. Um
comentário de uma linha explica que o trial volta a rascunho para o organizador poder publicar de novo.

```diff
-    const isUsableTrialDraft = event.isTrial && event.status.value === EventStatusEnum.DRAFT;
+    const isUsableTrial =
+      event.isTrial && [EventStatusEnum.DRAFT, EventStatusEnum.PENDING_PAYMENT].includes(event.status.value);
```

### (e) `createEvent.service.ts`, repositório e erro

```diff
   private async validatePayload(dto: CreateEventDTO) {
     ...
+    if (dto.isTrial && !isAdmin) {
+      const since = subDays(new Date(), TRIAL_CREATION_WINDOW_DAYS);
+      const recentTrials = await this.eventRepo.countTrialsByUserIdSince(userId, since);
+
+      if (recentTrials >= MAX_TRIALS_PER_WINDOW) {
+        throw new CreateEventErrors.TrialWeeklyLimitReached(TRIAL_CREATION_WINDOW_DAYS);
+      }
+    }
```

```ts
// event.repository.ts
async countTrialsByUserIdSince(userId: GenericId, since: Date): Promise<number> {
  // Conta também trials apagados: apagar e recriar não pode furar o limite.
  const user = await this.manager('userModel').findUnique({
    where: { id: UniqueEntityID.raw(userId) },
    select: { _count: { select: { events: { where: { isTrial: true, createdAt: { gte: since } } } } } },
  });

  return user?._count.events ?? 0;
}
```

```ts
// createEvent.error.ts
export class TrialWeeklyLimitReached extends GenericErrors.NotCreated {
  constructor(days: number) {
    super(`Você já criou um evento de teste nos últimos ${days} dias.`, 'TRIAL_WEEKLY_LIMIT_REACHED');
  }
}
```

`consts.ts`: `TRIAL_CREATION_WINDOW_DAYS = 7` e `MAX_TRIALS_PER_WINDOW = 1`. Fake:
`countTrialsByUserIdSince = jest.fn()` em `FakeEventRepository`.

### (f) `createMemory.service.ts`, repositório e mensagem

```diff
-      const totalMemories = await this.memoryRepo.countByEventId(dto.eventId);
+      const totalUploads = await this.memoryRepo.countUploadsByEventId(dto.eventId);
```

```ts
// memory.repository.ts (substitui countByEventId)
async countUploadsByEventId(eventId: GenericId): Promise<number> {
  // Conta memórias apagadas e ocultas: o teto do trial é de envios, não de fotos visíveis.
  const event = await this.manager('eventModel').findUnique({
    where: { id: UniqueEntityID.raw(eventId) },
    select: { _count: { select: { memories: true } } },
  });

  return event?._count.memories ?? 0;
}
```

`createMemory.error.ts`: mensagem `Este evento de teste já recebeu o limite de ${limit} fotos.` (o
convidado não conhece a palavra "trial"). Interface e fake renomeados.

### (h) `createEvent.service.ts`

```diff
   private async resolveUniqueSlug(base: EventSlug): Promise<EventSlug> {
     for (let suffix = 2; suffix <= 20; suffix++) {
-      const candidate = EventSlug.create(`${base.value}-${suffix}`);
+      const candidate = EventSlug.create(this.withSuffix(base.value, String(suffix)));
       ...
     }
-    return EventSlug.create(`${base.value}-${Math.random().toString(36).slice(2, 6)}`);
+    return EventSlug.create(this.withSuffix(base.value, Math.random().toString(36).slice(2, 6)));
   }
+
+  private withSuffix(base: string, suffix: string): string {
+    const maxBaseLength = EVENT_SLUG_MAX_LENGTH - suffix.length - 1;
+    return `${base.slice(0, maxBaseLength).replace(/[-_]+$/, '')}-${suffix}`;
+  }
```

`EVENT_SLUG_MAX_LENGTH = 50` exportado de `eventSlug.ts`, que passa a usá-lo em `isValidLength` (`:34-36`).

### (j) `nodemailer.service.ts`

```diff
     if (!this.transporter) {
-      this.logger.warn(`[MAIL:STUB] to=${to} subject="${subject}" (SMTP não configurado) :: ${text ?? html}`);
+      this.logger.warn(`[MAIL:STUB] subject="${subject}" (SMTP não configurado; e-mail não enviado)`);
       return;
     }
     ...
-      this.logger.error(`Falha ao enviar e-mail para ${to}: ${error?.message ?? error}`);
+      this.logger.error(`Falha ao enviar e-mail "${subject}": ${error?.message ?? error}`);
```

Em dev o link continua acessível pelo Mailpit, que o `.env.example` já configura (`:32-37`).

### (k) `downloadMemories.service.ts`

```diff
-    const event = await this.eventRepo.findById(memories[0].eventId.toValue());
-
-    if (event?.isTrial) {
+    const eventIds = [...new Set(memories.map((memory) => memory.eventId.toValue()))];
+    const events = await this.eventRepo.findByIds(eventIds);
+
+    if (events.length !== eventIds.length) {
+      throw new DownloadMemoriesErrors.MemoriesNotFound();
+    }
+
+    if (events.some((event) => event.isTrial)) {
       throw new DownloadMemoriesErrors.DownloadNotAllowedOnTrial();
     }
```

### (n) `updateEvent.service.ts`

```diff
     const event = Event.create(
       {
         userId: ...,
         ...
         availableUntil: endOfDay(availableUntil),
+        isTrial: currentEvent.isTrial,
         config: currentEvent.config,
         accesses: currentEvent.accesses,
       },
```

### (d) flag, status e recusa no cadastro

```diff
 // configuration.ts
+  trial: {
+    /** Liga o cadastro só com e-mail (e o CTA de trial da home). Só ligar com o envio de e-mail verificado. */
+    signupEnabled: process.env.TRIAL_SIGNUP_ENABLED === 'true',
+  },
```

Use case `module/auth/useCases/getSignUpPasswordlessStatus/`:

| Arquivo | Conteúdo |
|---------|----------|
| `getSignUpPasswordlessStatus.controller.ts` | `@Controller('/auth/sign-up-passwordless')`, `@ApiTags('auth')`, `@Get('/status')`, sem guard; devolve `{ enabled }` |
| `getSignUpPasswordlessStatus.service.ts` | `execute(): { enabled: boolean }` lendo `this.config.get<boolean>('trial.signupEnabled') === true` |
| `getSignUpPasswordlessStatus.module.ts` | controller + service |
| `getSignUpPasswordlessStatus.service.spec.ts` | flag ligada e desligada com `ConfigService` falso |

Registro em `apps/api/src/module/auth/useCases/auth.module.ts`.

```diff
 // signUpPasswordless.service.ts
   async execute(dto: SignUpPasswordlessDTO) {
+    if (!this.config.get<boolean>('trial.signupEnabled')) {
+      throw new SignUpPasswordlessErrors.SignUpDisabled();
+    }
+
     const existingUser = await this.userRepo.findByEmail(dto.email);
```

```ts
// signUpPasswordless.error.ts
export class SignUpDisabled extends GenericErrors.NotCreated {
  constructor() {
    super('O cadastro só com e-mail não está disponível no momento.', 'PASSWORDLESS_SIGNUP_DISABLED');
  }
}
```

O `ConfigModule` é global (`app.module.ts:48-52`), então o módulo não precisa importar nada novo.

### (g) `findCurrentPlan`

| Arquivo | Conteúdo |
|---------|----------|
| `findCurrentPlan.controller.ts` | `@Controller('/plan')`, `@ApiTags('plan')`, `@UseGuards(JwtAuthGuard)`, `@Get('/current')`, devolve `PlanMapper.toDTO(result)` |
| `findCurrentPlan.service.ts` | `planRepo.findByType(PlanTypeEnum.EVENT_BASIC)`; nulo lança `FindCurrentPlanErrors.PlanNotFound` |
| `findCurrentPlan.error.ts` | `PlanNotFound extends GenericErrors.NotFound` "Nenhum plano disponível no momento" |
| `findCurrentPlan.module.ts` | `{ provide: IPlanRepositorySymbol, useClass: PlanRepository }` |
| `findCurrentPlan.service.spec.ts` / `findCurrentPlan.controller.e2e-spec.ts` | §7 |

Registro em `plan.module.ts:7-9`. O nome do use case diz a regra de negócio: o plano cobrado por evento é o
`event_basic` habilitado, o mesmo que `createEvent` e `convertToPaid` usam.

## 10.3 Web, item a item

### Base: `code` no erro (i)

```diff
 // src/shared/utils/helpers/formattedError.ts
 export default class FormattedError {
     public message: string;
     public status: number;
+    public code?: string;

     constructor(error: unknown) {
         this.message = this.formatMessage(error);
         this.status = this.formatStatus(error);
+        this.code = axios.isAxiosError(error) ? error.response?.data?.code : undefined;
     }
```

No ramo de blob de `create` (`:16-22`), também `formattedError.code = errorData.code`.

```ts
// src/shared/consts/apiErrorCodes.ts
export const API_ERROR_CODES = {
    EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
    PASSWORDLESS_SIGNUP_DISABLED: 'PASSWORDLESS_SIGNUP_DISABLED',
    TRIAL_WEEKLY_LIMIT_REACHED: 'TRIAL_WEEKLY_LIMIT_REACHED',
    MAGIC_LINK_INVALID: 'MAGIC_LINK_INVALID',
    MAGIC_LINK_EXPIRED: 'MAGIC_LINK_EXPIRED',
} as const;
```

```diff
 // src/shared/store/useAuth.ts, signUpPasswordless (:135-144)
                 } catch (error) {
                     const errorMessage = handleClientError(error);
                     set(state => { state.isSigningUp = false; state.error = errorMessage; });
-                    throw new Error(errorMessage);
+                    throw error;
                 }
```

Só o wizard chama `signUpPasswordless`; `handleClientError` já trata `FormattedError` (`handleClientError.ts:5-7`).

### (h) `slugify`

```ts
// src/shared/utils/helpers/slugify.ts
const SLUG_MAX_LENGTH = 40; // deixa espaço para o sufixo que a API anexa (limite de 50)
const SLUG_FALLBACK = 'evento';

export function slugify(value: string): string {
    const slug = value
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/&/g, ' e ')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, SLUG_MAX_LENGTH)
        .replace(/-+$/g, '');

    if (slug.length >= 3) return slug;
    return slug ? `${slug}-${SLUG_FALLBACK}` : SLUG_FALLBACK;
}
```

Exportar em `helpers/index.ts`. Em `useTrialOnboarding.ts:37`: `const slug = slugify(payload.eventName);`.

### (i) wizard

`useTrialOnboarding.ts`:

```diff
     const start = useCallback(async (payload: TrialPayload) => {
         ...
         try {
-            await signUpPasswordless({ email: payload.email });
+            if (!useAuth.getState().isAuthenticated) {
+                await signUpPasswordless({ email: payload.email });
+            }
+
+            const image = payload.image ? await useMemory.getState().compressImage(payload.image) : undefined;
             const { data: event } = await client.eventService.create({
                 ...,
-                ...(payload.image ? { image: payload.image } : {}),
+                ...(image ? { image } : {}),
             });
         } catch (err) {
             setError(handleClientError(err) || GENERIC_ERROR);
+            setErrorCode((err as FormattedError)?.code ?? null);
             ...
```

O hook devolve `error`, `errorCode` e `isAccountCreated` (de `useAuth`).

`TrialWizard/index.tsx`, passo de erro (`:80-95`) decidido pelo `errorCode`:

| `errorCode` | Texto | Ação principal | Ação secundária |
|-------------|-------|----------------|-----------------|
| `EMAIL_ALREADY_EXISTS` | Já existe uma conta com este e-mail. Peça um link de acesso para entrar. | "Receber link de acesso por e-mail" (mostra a confirmação depois de enviar) | "Usar outro e-mail" (volta ao passo do e-mail) |
| `TRIAL_WEEKLY_LIMIT_REACHED` | Você já tem um evento de teste criado nesta semana. | "Ir para o painel" (`/painel/eventos`) | |
| `PASSWORDLESS_SIGNUP_DISABLED` | O teste grátis está indisponível agora. | "Entrar" (`/entrar`) | |
| outro | `error` (mensagem da API ou `GENERIC_ERROR`) | "Tentar novamente" (volta ao passo do evento) | "Receber link de acesso por e-mail" |

`EventStep` recebe `canGoBack={!isAccountCreated}` e esconde "Voltar" (`EventStep.tsx:41-43`) quando a conta
já existe. Os botões de envio usam `loading`.

### (c) texto de sucesso, `/entrar` e `/entrar/magic`

`SuccessStep.tsx:28-31`, texto novo:

> Também enviamos um link de acesso para **{email}**. Ele vale por 30 minutos e funciona uma vez. Para
> voltar depois, use "Receber link de acesso por e-mail" na tela de entrar.

No JSX, as aspas viram `&quot;` ou o trecho fica sem aspas, por causa do `react/no-unescaped-entities`.

`entrar/page.tsx`:

- estado `mode` (`'password' | 'magic-link'`), começando em `'magic-link'` quando `?acesso=link`;
- abaixo de "Entrar" (`:138-147`), um botão secundário "Receber link de acesso por e-mail" que troca o modo;
- no modo de link, renderiza `MagicLinkRequestForm`.

`(components)/MagicLinkRequestForm/index.tsx`: `useForm({ resolver: yupResolver(requestMagicLinkSchema) })`,
`HookFormInput name="email" type="email" required`, botão primário "Enviar link de acesso" com
`loading={isPending}`. No sucesso troca para a confirmação: "Se existir uma conta com {email}, enviamos um
link de acesso. Ele vale por 30 minutos e funciona uma vez. Confira também a caixa de spam." Botões "Enviar
de novo" e "Entrar com senha". Cores pelos tokens, com `dark:`.

`useRequestMagicLink.ts`: `useMutation({ mutationFn: (email) => client.authService.requestMagicLink(email),
onError: error => errorAlert(handleClientError(error)) })` via `useApi()`. O wizard pode passar a usar o mesmo
hook no lugar do `requestMagicLink` local (`useTrialOnboarding.ts:62-75`); é opcional.

`magic/page.tsx`: chamar a verificação uma vez só e não descartar o resultado no cleanup.

```diff
+    const startedRef = useRef(false);
+
     useEffect(() => {
+        if (startedRef.current) return;
+        startedRef.current = true;
+
         const token = new URLSearchParams(window.location.search).get('token');
         ...
-        let active = true;
         (async () => {
             try {
                 ...
-                if (active) {
-                    window.location.href = '/painel';
-                }
+                window.location.href = '/painel';
             } catch (err) {
-                if (active) setError(handleClientError(err));
+                setError(handleClientError(err));
             }
         })();
-
-        return () => { active = false; };
     }, [client, router, setUser]);
```

O React preserva refs na montagem dupla do Strict Mode. Na tela de erro (`:58-66`), o link vira "Pedir um
novo link" apontando para `/entrar?acesso=link`.

### (d) home

```ts
// src/shared/hooks/useSignUpPasswordlessStatus.ts
export const SIGN_UP_PASSWORDLESS_STATUS = 'sign_up_passwordless_status';

export default function useSignUpPasswordlessStatus() {
    const { client } = useApi();
    return useQuery({
        queryKey: [SIGN_UP_PASSWORDLESS_STATUS],
        queryFn: async () => (await client.authService.getSignUpPasswordlessStatus()).data.enabled,
        staleTime: 5 * 60 * 1000,
    });
}
```

```diff
 // Home.tsx
+    const { push } = useClientRouter();
+    const { data: trialEnabled, refetch: refetchTrialStatus } = useSignUpPasswordlessStatus();

-    const handleCreateEvent = () => {
+    const handleCreateEvent = async () => {
         if (isAuthenticated) {
             window.location.href = '/painel/eventos/cadastrar';
             return;
         }
-        setWizardOpen(true);
+
+        const enabled = trialEnabled ?? (await refetchTrialStatus()).data;
+
+        if (!enabled) {
+            push('/entrar');
+            return;
+        }
+
+        setWizardOpen(true);
     };
```

Erro na consulta deixa `enabled` indefinido e o visitante vai para `/entrar`, como na `main`. Os hunks ficam
em `:28-39`; o bloco do FAQ (`:208-274`) é da `web-seo-baseline`.

Tipos: `SignUpPasswordlessStatusResponse = { data: { enabled: boolean } }` em
`src/lib/services/auth/types.ts`; método `getSignUpPasswordlessStatus()` em `AuthService`
(`GET ${baseUrl}/sign-up-passwordless/status`).

### (g) preço

```ts
// src/lib/services/plan/types.ts
export interface FindCurrentPlanResponse { data: PlanDTO; }

// src/lib/services/plan/service.ts
async findCurrent(): Promise<FindCurrentPlanResponse> {
    const { data } = await this.client.get<FindCurrentPlanResponse>(`${this.baseUrl}/current`);
    return data;
}

// src/shared/hooks/useFindCurrentPlan.ts
export const FIND_CURRENT_PLAN = 'find_current_plan';
export default function useFindCurrentPlan({ enabled }: { enabled: boolean }) {
    const { client } = useApi();
    return useQuery({
        queryKey: [FIND_CURRENT_PLAN],
        queryFn: async () => (await client.planService.findCurrent()).data,
        enabled,
    });
}
```

```diff
 // confirmar-pagamento/page.tsx
     const isTrialToConvert = !!event?.isTrial && event?.status === EventStatusEnum.DRAFT;
-    const hasPrice = (event?.payment?.amount ?? 0) > 0;
+    const { data: currentPlan, isPending: isLoadingPlan, isError: planError } = useFindCurrentPlan({
+        enabled: isTrialToConvert,
+    });
+    const amount = isTrialToConvert ? currentPlan?.price : event?.payment?.amount;
+    const hasPrice = (amount ?? 0) > 0;
 ...
-                                        {formatPrice((event.payment?.amount ?? 0) / 100)}
+                                        {formatPrice((amount ?? 0) / 100)}
 ...
+                            {isTrialToConvert && planError && (
+                                <Paragraph className="text-sm text-gray-600 dark:text-gray-400">
+                                    Não foi possível carregar o valor agora. Tente de novo em instantes.
+                                </Paragraph>
+                            )}
 ...
                             <Button
                                 onClick={() => convertTrialMutation.mutate()}
                                 loading={convertTrialMutation.isPending}
+                                disabled={isLoadingPlan || planError}
```

Num trial em `DRAFT` depois de um checkout expirado, `event.payment.amount` é o valor antigo. O preço passa
a vir sempre do plano vigente nesse estado.

### (b) painel

```diff
 // (pages)/[id]/layout.tsx:45
-    if (event.status === EventStatusEnum.PENDING_PAYMENT) {
+    if (event.status === EventStatusEnum.PENDING_PAYMENT && !event.isTrial) {

 // (components)/EventCard/index.tsx:17
-    const isPendingPayment = event.status === EventStatusEnum.PENDING_PAYMENT;
+    const isPendingPayment = event.status === EventStatusEnum.PENDING_PAYMENT && !event.isTrial;
```

`TrialBanner`: prop `isPaymentPending`; o botão diz "Concluir pagamento" quando verdadeiro e "Publicar
evento" no resto. `acessos/page.tsx` e `detalhes/page.tsx` passam
`isPaymentPending={event.status === EventStatusEnum.PENDING_PAYMENT}`.

`confirmar-pagamento`, trial em `PENDING_PAYMENT`: abaixo de "Aguardando confirmação do pagamento...",
"Seu evento de teste continua funcionando enquanto o pagamento não é confirmado." e um link "Voltar ao
evento" para `/acessos`.

### (f) texto dos limites

`TrialLimitsNotice/index.tsx:4`: "Até 10 fotos enviadas no total". Serve para o organizador e para o
convidado, que vê o mesmo componente (`fotos/page.tsx:106-113`).

## 10.4 Documentação (m)

| Arquivo | Mudança |
|---------|---------|
| `docs/GLOSSARY.md` | Entradas novas: "Evento trial", "Conta sem senha", "Magic link". `availableUntil` com a regra do trial. Status do evento: trial aceita convidado em `draft` e `pending_payment`; o webhook devolve trial a `draft`. `HttpExceptionFilter` (`:37`) e `error.code` (`:38`) reescritos: o corpo é `{ message, statusCode, code? }` e a lista de códigos fica na §3.2 deste plano ou no `AGENTS.md` |
| `docs/ARCHITECTURE.md` | Públicos (`:22`): organizador entra com e-mail e senha ou magic link. Domínio `auth` (`:61`): os quatro use cases novos e o de status. `:71` e `:75`: o erro leva `code`. Pagamento (`:117-130`): fluxo do trial e uma coluna "trial" na tabela do webhook. Infra (`:151`): e-mail por SMTP (`nodemailer`), Mailpit em dev, stub sem SMTP. `TRIAL_SIGNUP_ENABLED` na lista de variáveis |
| `AGENTS.md:38` | "Não há campo `code` hoje" vira a descrição do `code` opcional e da regra: a Web decide fluxo pelo `code`, nunca pelo texto |
| `apps/api/CLAUDE.md:88` | o filtro responde `{ message, statusCode, code? }`; segundo argumento das classes de `GenericErrors` |
| `apps/web/CLAUDE.md:69` | o erro chega como `FormattedError` com `message`, `status` e `code` |
| `docs/feature-analysis-guide.md:123-125,172` e `docs/review-checklist.md:77-80` | trocar "o filtro hoje devolve só `{ message, statusCode }`" pelo formato atual. A `web-seo-baseline` mexe em outras linhas desses dois arquivos |
| `docs/PRE-PRODUCTION.md` | item novo "Ligar o evento trial" depois do §4 (§10.5). §2 corrigido (D5): o `StripeWebhookGuard` não está aplicado à rota da API, que aceita qualquer chamada, com ou sem `x-api-secret`; a correção é uma tarefa própria (Follow-ups). §4: "A `main` ainda não envia e-mail" passa a "a `main` envia por SMTP quando `SMTP_HOST` está definido" |
| `apps/api/.env.example` | `TRIAL_SIGNUP_ENABLED=true` (com o Mailpit); corrigir `pnpm up:db` para `pnpm db:up` (`:32`) |

## 10.5 Ambiente e pré-requisitos manuais

| Variável | App | Dev | Produção | Situação |
|----------|-----|-----|----------|----------|
| `TRIAL_SIGNUP_ENABLED` | API | `true` no `.env` (Mailpit) | `API_ENV_FILE`, só depois de verificar a entrega; mapear em `apps/api/docker-compose.prod.yml` | Nova |
| `FRONTEND_URL` | API | `http://localhost:3000` | `https://qinstante.com.br` no `API_ENV_FILE` (sem ela vale o mesmo default, `configuration.ts:45`) | Na branch, mapeada (`docker-compose.prod.yml:36`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | API | Mailpit | `API_ENV_FILE`, conforme `PRE-PRODUCTION.md` §4 | Na branch, mapeadas (`docker-compose.prod.yml:37-42`) |

Nada novo na Vercel.

Item a acrescentar ao `docs/PRE-PRODUCTION.md`, seção "Antes do magic link ir para produção":

- [ ] §4 concluído: domínio verificado e um link de teste entregue na caixa de entrada.
- [ ] Endpoint da Stripe escutando `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
      `checkout.session.expired` e `checkout.session.async_payment_failed`. Sem o `expired`, o trial fica
      preso em `pending_payment` até o fim da janela.
- [ ] `access_days` do plano `event_basic` conferido em produção (`select price, access_days from plan
      where type = 'event_basic'`). A janela do convidado no trial é `min(7, access_days)` (D4); um valor
      nulo ou menor que 1 faz o trial cair nos 7 dias, mais que o plano pago.
- [ ] FAQ da home revisado para o trial antes de ligar a flag (D6; P1 da `web-seo-baseline`, fonte única em
      `faqItems.ts`).
- [ ] `TRIAL_SIGNUP_ENABLED=true` no `API_ENV_FILE` e Deploy API rodado.

O que acontece sem: com a flag ligada antes do e-mail, o visitante cria conta e não recebe o link para
voltar. Como verificar: `GET https://<api>/v1/auth/sign-up-passwordless/status` responde `{ "data": {
"enabled": true } }`, e "Criar meu evento" na home abre o wizard.

## 10.6 Ordem de implementação

1. API: domínio (`endTrial`) → repositórios e fakes (`countTrialsByUserIdSince`, `countUploadsByEventId`) →
   (n) → (a) → (b) → (e) e D4 → (f) → (h) → (k) → (j) → (d) → (g) → testes unitários → e2e →
   `.env.example`, `docker-compose.prod.yml`, `jest.globalSetup-e2e.ts`.
2. Web: `FormattedError.code`, `API_ERROR_CODES`, `useAuth` → `slugify` → tipos e services (auth, plan) →
   hooks → wizard (h, i, c) → `/entrar` e `/entrar/magic` (c) → painel (b, g) → `TrialLimitsNotice` (f) →
   `Home.tsx` (d).
3. Docs (m), inclusive o item "Ligar o evento trial" e a correção do §2 no `PRE-PRODUCTION.md`.

Sem migration neste delta (D3).

O `/develop` deste plano roda antes do `/develop` da `web-seo-baseline`, no mesmo working tree (§10.10 do
plano dela). Os hunks de `Home.tsx` desta feature são os de `:1-39` (import e handler).

## 10.7 Plano de commits sugerido (decisão final do `/review`)

Os commits `5db25ed`, `7c02660` e `cc00b36` já estão na branch. O `/review` decide se ficam como histórico ou
se a PR é squashed; dois deles têm mensagem "wip".

| # | Mensagem | Escopo |
|---|----------|--------|
| 1 | `fix(api): keep the trial flag when an event is updated` | (n) |
| 2 | `feat(api): convert only unpublished trials and return expired checkouts to draft` | (a), (b), `endTrial` |
| 3 | `feat(api): limit trials per week, count deleted uploads and cap the trial window by the plan` | (e), (f), D4 |
| 4 | `fix(api): check every memory before a trial download and fit slug suffixes` | (k), (h) |
| 5 | `feat(api): passwordless sign-up flag and mail stub without the link` | (d), (j) |
| 6 | `feat(api): expose the current plan price` | (g) |
| 7 | `test(api): e2e for passwordless sign-up, magic link and trial conversion` | (l) e2e |
| 8 | `feat(web): read the api error code and slugify trial names` | `FormattedError`, `slugify`, `useAuth` |
| 9 | `fix(web): retry the trial wizard without signing up again` | (i), (h), (c) sucesso |
| 10 | `feat(web): request a magic link from the sign-in page` | (c) |
| 11 | `feat(web): show the price before publishing and keep pending trials usable` | (g), (b), (f) texto |
| 12 | `feat(web): open the trial wizard only when passwordless sign-up is on` | (d) |
| 13 | `docs(repo): document trials, magic link, error code and e-mail` | (m), `PRE-PRODUCTION.md` (item novo e §2) |
| 14 | `docs(features): trial-event-and-passwordless-auth` | esta pasta |

Branch sugerida: `repo/feat/trial-event-and-passwordless-auth` (mexe em API, Web e docs).

## 10.8 Pós-entrega e medição

- Migration: §2.3. Este delta não traz migration nova (D3).
- Rollback: reverter o merge desliga as regras novas; a coluna e a tabela ficam no banco sem efeito. Com a
  flag desligada, nenhum visitante cria conta sem senha, então desligar a feature não exige rollback.
- Smoke depois do deploy: `/health-check`; `GET /v1/auth/sign-up-passwordless/status`; com a flag
  desligada, a home leva a `/entrar`.

Consultas do funil (sinais de pronto). Os dois primeiros indicadores saem do banco; o terceiro fica sem
instrumento até o follow-up da D3.

```sql
-- trials criados por semana (inclui apagados)
select date_trunc('week', created_at) as semana, count(*)
from event
where is_trial
group by 1 order by 1;

-- percentual de trials com pelo menos uma foto de convidado (memórias apagadas contam)
select round(100.0 * count(*) filter (where exists (select 1 from memory m where m.event_id = e.id)) / nullif(count(*), 0), 1)
from event e
where e.is_trial;
```

Limite dessas duas consultas: o webhook desliga `is_trial` na aprovação, então cada trial convertido sai da
base. Os números contam só os trials ainda não pagos e ficam abaixo do real a partir da primeira conversão.
O indicador "percentual de trials convertidos em pago" não tem consulta possível neste delta.

---

## Riscos

- O webhook da API está aberto (achado 1 da §6). Quem tiver o id da sessão de checkout, que aparece na
  `paymentUrl`, publica o próprio trial sem pagar chamando a rota direto. Já vale hoje para evento pago.
- Duas conversões simultâneas podem deixar uma sessão órfã (§4.4).
- Se o webhook de `expired` não chegar, o trial fica em `pending_payment` com uma `paymentUrl` vencida e a
  idempotência do (a) devolve essa URL. O item da Stripe no `PRE-PRODUCTION.md` cobre a configuração.
- Ao mudar `endAt` de um evento pelo painel, `availableUntil` não é recalculado para quem não é admin
  (`updateEvent.service.ts:37-40,59`). Num trial adiado em mais de uma semana, o convidado perde acesso antes
  da festa. Pré-existente para evento pago.
- A home passa a depender da API para decidir o CTA. Com a API fora do ar, o visitante vai para `/entrar`.
- `Home.tsx`, `/entrar` e os dois guias de docs são editados também pela `web-seo-baseline` (§10.6).

- O sinal de pronto "percentual de trials convertidos em pago" fica sem instrumento, e os outros dois
  indicadores do funil contam só os trials ainda não pagos (§10.8, D3).

## Decisões (2026-10-22)

Tomadas pelo usuário no `/analyze`, sobre as perguntas que este plano levantou. O texto acima já segue cada
uma.

| # | Tema | Decisão | Onde está no plano |
|---|------|---------|--------------------|
| D1 | Sinal de "e-mail ativo" do item (d) | Flag na API, `TRIAL_SIGNUP_ENABLED`. A home consulta `GET /v1/auth/sign-up-passwordless/status` e esconde o CTA de trial quando a flag está desligada: "Criar meu evento" continua na tela, mas não abre o wizard e leva a `/entrar`, como na `main`. `POST /auth/sign-up-passwordless` responde 403 `PASSWORDLESS_SIGNUP_DISABLED` com a flag desligada | §3, §4.3, §10.2 (d), §10.3 (d), §10.5 |
| D2 | Contagem do item (e) | Janela móvel de 7 dias a partir da criação, contando trials apagados. Admin isento. Trial já convertido em pago não conta | §2.2, §4.3, §10.2 (e) |
| D3 | Métrica de conversão | Fora deste delta, sem migration nova. O sinal de pronto "percentual de trials convertidos em pago" fica sem instrumento até o follow-up; os outros dois indicadores seguem medidos pelo banco, com o limite descrito em §10.8 | §2.3, §2.4, §10.8, Follow-ups |
| D4 | Janela do convidado no trial | `availableUntil` = fim do dia de `endAt + min(7, plan.accessDays)`; sem plano ou com `accessDays` nulo ou menor que 1, vale 7. Item no `PRE-PRODUCTION.md` para conferir o `accessDays` de produção | §1.2, §4.3, §10.2 D4, §10.5 |
| D5 | `StripeWebhookGuard` sem uso | Fora do delta. O `/develop` corrige o texto do `PRE-PRODUCTION.md` §2; aplicar o guard e conferir os segredos vira tarefa própria | §1.3, §6, §10.4, Follow-ups |
| D6 | FAQ da home | Segue a P1 da `web-seo-baseline`: texto atual unificado, e uma caixa no item "Ligar o evento trial" do `PRE-PRODUCTION.md` para revisar o FAQ antes de ligar a flag | §1.6, §10.5 |

## Follow-ups para o BACKLOG

Achados e cortes desta análise que pedem spec ou tarefa própria. Quem registra no `specs/BACKLOG.md` é o
`/spec` (ou o `/write`); este plano só os nomeia.

1. **Aplicar o `StripeWebhookGuard` ao webhook de pagamento (D5).** Pôr `@UseGuards(StripeWebhookGuard)` em
   `ProcessPaymentController` e, antes do deploy, conferir que `STRIPE_WEBHOOK_SECRET` (API) e
   `NEXT_API_SECRET` (Vercel) têm o mesmo valor em produção; com valores diferentes, todo pagamento deixa de
   confirmar. Liga com a validação da assinatura `stripe-signature` descrita no `PRE-PRODUCTION.md` §2.
2. **Registrar a conversão do trial (D3).** Coluna anulável `trial_converted_at` em migration aditiva,
   preenchida pelo `Event.endTrial`, e as consultas do funil passando a usar `is_trial or trial_converted_at
   is not null`. Fecha o sinal de pronto que ficou sem instrumento.
3. **Checar o dono em `GET /event/:id` e `PUT /event/:id`** (achado 2 da §6).
4. **Exclusão de conta com magic link** (achado 3 da §6): a FK `RESTRICT` faz o `deleteUser` falhar.
5. **Slug do `EventForm` com o `slugify`** do item (h) (`EventForm/index.tsx:39`).

## Perguntas em aberto

Nenhuma.
