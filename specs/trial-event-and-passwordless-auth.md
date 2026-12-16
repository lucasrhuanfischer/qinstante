---
id: trial-event-and-passwordless-auth
title: Evento trial grátis pela home, com conta sem senha e acesso por magic link
status: in-progress
value: alto
effort: M
audience: organizador
area: [apps/api, apps/web]
source: user
depends_on: []
contends_on: [apps/api/src/module/webhook/useCases/payment/processPayment/processPayment.service.ts, apps/api/src/module/event/useCases/event/createEvent/createEvent.service.ts, apps/web/src/app/(home)/components/Home.tsx]
feature: trial-event-and-passwordless-auth
created: 2026-10-22
updated: 2026-10-29
---

# Evento trial grátis pela home, com conta sem senha e acesso por magic link

> **Spec retroativa, corte construído, fora da `main`.** O corte inteiro passou por `/analyze`, `/develop`,
> `/review` e `/test` na branch `api/feat/trial-event-and-passwordless-auth`, que em 2026-10-29 estava 71
> commits à frente da `main` (`239008f`) e não tinha sido pushada. Nada daqui está em produção, e a spec
> continua `in-progress` até o merge. A auditoria de 2026-10-29 incorporou ao texto as decisões tomadas no
> pipeline, que mudaram partes do que a versão de 2026-10-22 pedia (ver
> [Decisões do pipeline](#decisões-do-pipeline-deriva-aceita)).

## Problema

Na `main`, o botão "Criar meu evento" da home manda o visitante para `/entrar`, que pede cadastro com
senha, e o evento criado nasce aguardando pagamento. O casal paga antes de ver o QR code funcionando e a
primeira foto chegando na galeria. Quem chega pela landing por curiosidade não tem como experimentar o
produto sem pagar.

A funcionalidade deixa o visitante criar um evento de teste informando só o e-mail, usar esse evento com
limites e pagar quando decidir publicar. A expectativa é que mais visitantes cheguem ao primeiro evento e
que parte deles converta em plano pago. Não há dado medido que confirme isso hoje; a métrica está em
"Sinais de pronto".

## O que já existe no repo

Na `main` (`239008f`) não há trial nem login sem senha:

- `apps/web/src/app/(home)/components/Home.tsx:99` (versão da `main`) — o CTA chama `push('/entrar')`.
- `apps/api/src/shared/config/configuration.ts` (versão da `main`) — nenhuma configuração de e-mail.
- `git grep` na `main` por `signUpPasswordless`, `isTrial`, `magicLink`, `convertToPaid` e
  `TRIAL_SIGNUP_ENABLED` não encontra nada.

Na branch `api/feat/trial-event-and-passwordless-auth`, conferido no código em 2026-10-29. Na API:

- `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.service.ts:28` — o cadastro só
  com e-mail responde 403 `PASSWORDLESS_SIGNUP_DISABLED` quando `TRIAL_SIGNUP_ENABLED` não é `true`
  (`apps/api/src/shared/config/configuration.ts:47-50`).
- `apps/api/src/module/auth/useCases/getSignUpPasswordlessStatus/getSignUpPasswordlessStatus.service.ts:11`
  — `GET /auth/sign-up-passwordless/status`, que a home e `/entrar` consultam.
- `apps/api/src/module/auth/repositories/implementations/magicLink.repository.ts:30-40` — o consumo do link
  é um `UPDATE` condicional: de duas trocas simultâneas, só uma emite sessão.
- `apps/api/src/shared/utils/consts.ts:12,18,21,24` — teto de 10 envios, janela de 7 dias para criar trial,
  1 trial por janela e link válido por 30 minutos.
- `apps/api/src/module/event/useCases/event/createEvent/createEvent.service.ts:81-82,180-185` — janela do
  convidado no trial pelo plano (D4); `:136-143` — limite de 1 trial por janela móvel de 7 dias, com admin
  isento.
- `apps/api/src/module/event/useCases/event/convertToPaid/convertToPaid.service.ts:21,34-44` — conversão só
  de trial, em `draft` ou `pending_payment`, pelo dono ou por admin; com checkout aberto devolve o mesmo
  evento.
- `apps/api/src/module/webhook/useCases/payment/processPayment/processPayment.service.ts:69-73` — checkout
  de trial expirado ou recusado devolve o evento a `draft`; `:78-84` — pagamento aprovado chama
  `Event.endTrial()` com o `accessDays` do plano.
- `apps/api/src/module/event/repositories/implementations/memory.repository.ts:83-91` — o teto conta
  envios a partir do evento, com fotos apagadas e ocultas.
- `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.service.ts:69-78` — o
  bloqueio de download confere os eventos de todas as memórias pedidas.
- `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.service.ts:29-33` e
  `deleteBulkMemory/deleteBulkMemory.service.ts:44-45,66-70` — apagar memória de evento de outra conta
  responde 404; admin isento.
- `apps/api/src/module/billing/useCases/plan/findCurrentPlan/findCurrentPlan.controller.ts:10,16` —
  `GET /plan/current`, com o preço que a tela de conversão mostra.
- `apps/api/src/shared/services/mail/implementations/nodemailer/nodemailer.service.ts:29-45` — sem
  `SMTP_HOST`, registra só o assunto; falha de envio registra só `code` e `responseCode`.
- `apps/api/src/shared/exceptions/httpException.filter.ts:65` — o envelope de erro leva `code` quando
  existe.
- `apps/api/prisma/migrations/20260615010715_trial_event_and_magic_link` — migration aditiva (coluna
  `is_trial` com padrão falso e tabela `magic_link`), sem edição desde o commit `5db25ed`.

Na Web:

- `apps/web/src/app/(home)/components/Home.tsx:36-52` — quem está logado vai ao cadastro pago; com a flag
  desligada, o botão leva a `/entrar`, como na `main`; com a flag ligada, abre o wizard.
- `apps/web/src/app/(home)/components/TrialWizard/useTrialOnboarding.ts:32-35` — "Tentar novamente" não
  recadastra a conta; `:44` — slug pelo `slugify`; `:54-56` — falha de rede mostra mensagem em pt-BR.
- `apps/web/src/app/(home)/components/TrialWizard/steps/SuccessStep.tsx:30` — avisa que o link vale 30
  minutos e funciona uma vez.
- `apps/web/src/app/(painel)/(public)/entrar/page.tsx:39,170` — "Receber link de acesso por e-mail", só com
  a flag ligada.
- `apps/web/src/app/(painel)/(public)/entrar/magic/page.tsx:70` e
  `apps/web/src/shared/components/auth/AuthInitializer.tsx:39` — link vencido ou reaberto mostra "Pedir um
  novo link" em vez de derrubar para `/entrar`.
- `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/confirmar-pagamento/page.tsx:42-43`
  — o preço do plano aparece antes de "Publicar evento".
- `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx:139` — sem botão de download no
  trial; o convidado vê o aviso de demonstração.
- `apps/web/src/shared/context/EventContext.tsx:29` — frase própria para `TRIAL_ACCESS_EXPIRED`.

Testes medidos pelo `/test` em 2026-10-29: 190 testes unitários, e2e 47 de 47 em série, `pnpm check` verde
([`report.md`](../docs/features/trial-event-and-passwordless-auth/test/report.md), só na branch da feature).

**Lacuna:** nenhuma no corte. Falta o merge na `main`. Os achados que ficaram fora estão em "Fora do corte".

> **Sobreposição com [`transactional-email-resend`](transactional-email-resend.md).** Esta branch constrói
> o envio por SMTP configurado por ambiente, o Mailpit em desenvolvimento, o modo sem SMTP que não derruba a
> API e as variáveis em `apps/api/docker-compose.prod.yml`. A auditoria de 2026-10-29 reduziu aquela spec ao
> que sobra: conta e domínio na Resend, variáveis em produção e verificação de entrega.

## Evidência

- **Relato do usuário** (`source: user`): pediu para documentar no fluxo de specs a funcionalidade do CTA
  "Criar evento grátis" da home. O visitante cria um evento trial informando só o e-mail, numa conta sem
  senha acessada por magic link, testa a aplicação com limites e depois converte em pago. A entrevista do
  `/write` fechou as decisões de 2026-10-22; o `/analyze` (D1 a D6) e o `/review` (R1 a R4) fecharam as
  demais.
- **Contrato**: [`docs/contrato-trial-funnel.md`](../docs/contrato-trial-funnel.md) (só na branch da feature), documento anterior à
  implementação. A revisão registrou que parte dele está desatualizada (por exemplo, "400/401" no verify).
- **Uso/negócio**: não há dado do funil atual. A medição passa a sair do banco (ver "Sinais de pronto").
- **Mercado**: não pesquisado. O usuário manteve os números do trial (10 fotos, 7 dias) sem comparação com
  concorrentes.

## Proposta — corte de MVP

Tudo construído na branch, fora da `main`:

- [x] O visitante deslogado cria conta e evento trial pela home informando e-mail, nome do evento, período
      e capa opcional.
- [x] O cadastro sem senha devolve a sessão na hora e envia um magic link de 30 minutos e uso único. Quem
      já tem conta recebe a oferta de pedir o link.
- [x] A página `/entrar/magic` troca o link por sessão; link vencido ou reaberto mostra o erro e a opção de
      pedir outro.
- [x] O trial nasce em rascunho e funciona na hora: QR code e links de convidado abertos, galeria até o fim
      do dia de `endAt + min(7, accessDays do plano)`, download bloqueado, duração de até 7 dias e sufixo
      no link repetido.
- [x] O painel mostra o banner do trial com "Publicar evento", e o convidado vê o aviso de demonstração.
- [x] "Publicar evento" mostra o preço e leva ao checkout da Stripe. O pagamento aprovado publica o evento,
      remove os limites e aplica a janela de acesso do plano.
- [x] O e-mail sai por SMTP configurado por ambiente, com Mailpit em desenvolvimento e só o assunto no log
      quando não há SMTP.
- [x] (a) A conversão só aceita trial em `draft` ou `pending_payment`. Evento pago, ou em outro status,
      recebe erro e nenhuma cobrança nova é criada.
- [x] (b) Checkout abandonado não derruba o trial: expirado ou recusado, o evento volta a `draft` e o
      organizador pode publicar de novo.
- [x] (c) `/entrar` oferece "Receber link de acesso por e-mail", e a tela de sucesso do wizard avisa que o
      link vale 30 minutos e uma vez só.
- [x] (d) Com a flag `TRIAL_SIGNUP_ENABLED` desligada, "Criar meu evento" não abre o wizard e o pedido de
      link some de `/entrar`.
- [x] (e) Cada conta comum cria no máximo 1 trial a cada 7 dias.
- [x] (f) O teto do trial conta 10 envios no total, com fotos apagadas e ocultas.
- [x] (g) A tela de conversão mostra o preço antes de "Publicar evento".
- [x] (h) O wizard aceita nomes comuns em pt-BR e gera um link válido ("Casamento Ana & João" vira
      `casamento-ana-e-joao`).
- [x] (i) "Tentar novamente" no wizard funciona depois que a conta já foi criada.
- [x] (j) Sem SMTP, o log não grava o link nem o token.
- [x] (k) O bloqueio de download confere todas as memórias pedidas.
- [x] (l) Testes unitários e e2e das rotas novas e das regras (a), (b), (e) e (f).
- [x] (m) `docs/GLOSSARY.md` e `docs/ARCHITECTURE.md` descrevem o trial, o `code` no envelope de erro e o
      envio de e-mail.
- [x] (n) Editar um trial não apaga a marca de trial (achado do `/analyze`).

### Decisões do pipeline (deriva aceita)

A implementação diverge da versão de 2026-10-22 desta spec nos pontos abaixo. Todos foram decididos pelo
usuário durante o pipeline; a spec foi corrigida para refletir o código.

| tema | a spec pedia | o código faz | origem |
|------|--------------|--------------|--------|
| (a) conversão | só trial em `draft` | trial em `draft` ou `pending_payment`; com checkout aberto devolve o mesmo evento, com checkout vencido cria outro. É o que permite o (b) | plano §4.3, revisão "Conformidade com a spec" |
| (d) CTA sem e-mail | CTA escondido enquanto o e-mail não estiver ativo | flag `TRIAL_SIGNUP_ENABLED` na API. Desligada, o botão "Criar meu evento" continua na home e leva a `/entrar`, como na `main`; o cadastro sem senha responde 403. A flag não confere se o SMTP existe: quem liga é a operação, depois do e-mail verificado (`docs/PRE-PRODUCTION.md` §5) | D1 |
| (d) pedido de link | não previsto | o botão de pedir link em `/entrar` segue a mesma flag | R2 |
| janela do convidado | fim do dia de `endAt + 7` | fim do dia de `endAt + min(7, plan.accessDays)`; sem plano, ou com `accessDays` nulo ou menor que 1, vale 7 | D4 |
| (e) contagem | "um trial por conta, por semana" | janela móvel de 7 dias a partir da criação, contando trials apagados; admin isento; trial já convertido não conta | D2 |
| apagar memória | não previsto | `DELETE /memory/:id` e o delete em lote respondem 404 para memória de evento de outra conta (na `main`, 204). Sem isso, outra conta consumia o teto de um trial alheio. O lote passou de 400 para 404 também para memória inexistente | rodada de correção do `/develop`, decisão do usuário |
| listagem de eventos | não previsto | a listagem deixou de trazer memórias apagadas (efeito do soft delete em `memory`, que veio de carona no `2990c49`) | R4 |
| trial pela API | o CTA só aparece com e-mail ativo | `POST /event` com `isTrial` cria trial para conta logada mesmo com a flag desligada. Pela tela não há caminho | R3, aceito como follow-up |
| métrica de conversão | percentual de trials convertidos, medido no banco | sem instrumento: `endTrial` apaga `is_trial` e nada registra que o evento foi trial | D3, follow-up |

### Regras de negócio

Decididas pelo usuário na entrevista do `/write` ou no pipeline, exceto onde está indicado que vêm do
código.

- Quem cria trial: o visitante deslogado, pelo CTA da home, com a flag ligada. Usuário logado que clica no
  CTA vai para o cadastro pago.
- Trials por conta: 1 a cada 7 dias, em janela móvel, contando os apagados. Admin não tem limite.
- Fotos: até 10 envios no total por evento trial. Apagar não libera vaga, e foto oculta conta.
- Galeria do convidado: aberta até o fim do dia de `endAt + min(7, accessDays do plano)`. Depois disso, a
  API responde `TRIAL_ACCESS_EXPIRED`.
- Duração do evento: até 7 dias, o mesmo teto do evento pago de organizador comum
  (`apps/api/src/shared/utils/consts.ts:9`, código).
- Download: indisponível no trial, no painel e na galeria do convidado (`DOWNLOAD_NOT_ALLOWED_ON_TRIAL`).
- Magic link: vale 30 minutos e uma vez só. O pedido de link dá a mesma resposta exista a conta ou não.
- Status: o trial nasce em rascunho e já funciona. Com o checkout aberto, continua funcionando como trial.
  Pagamento aprovado publica o evento, tira os limites e aplica a janela do plano. Checkout expirado ou
  recusado devolve o evento a rascunho, com os mesmos limites e a mesma janela.
- Preço: o organizador vê o valor antes de clicar em "Publicar evento".
- Ligar em produção: a flag `TRIAL_SIGNUP_ENABLED` só deve ser ligada depois do e-mail verificado, do
  webhook escutando os quatro eventos de checkout, do `accessDays` conferido e do FAQ revisado
  (`docs/PRE-PRODUCTION.md` §5).
- Apagar memória: só o dono do evento ou um admin.
- `isTrial` é um conceito separado de `isForTesting`, que continua sendo o evento sem cobrança criado por
  admin.

### Fora do corte

- E-mail transacional em produção pela Resend: [`transactional-email-resend`](transactional-email-resend.md).
- Limite de envio nos endpoints de magic link e de cadastro sem senha:
  [`magic-link-rate-limit`](magic-link-rate-limit.md).
- Checagem de dono em `GET`/`PUT /event/:id`, nas rotas de memória do organizador e no download, e o 400 ao
  editar evento pelo painel: [`event-memory-ownership-checks`](../docs/features/event-memory-ownership-checks/spec.md).
- `StripeWebhookGuard` aplicado ao webhook de pagamento (D5):
  [`stripe-webhook-authentication`](stripe-webhook-authentication.md), adiada (`deferred`) pelo usuário em
  2026-10-29.
- Contraste dos tokens do design system abaixo de 4.5:1: [`design-tokens-contrast`](design-tokens-contrast.md).
- Correções pontuais registradas no [`BACKLOG.md`](BACKLOG.md#achados-correções-pontuais-não-specs):
  `trial_converted_at` (D3), trial pela API com a flag desligada (R3), hash do token do magic link,
  exclusão de conta com magic link (FK `RESTRICT`), frase do trial vencido para quem volta pelo cookie,
  slug do `EventForm` com acento.
- Senha opcional para a conta criada sem senha.
- E-mails de ciclo de vida (aviso de fim do trial, lembrete de conversão).
- Limpeza de trials não convertidos e de magic links vencidos.
- Contador "X de 10 fotos" no painel e na galeria; selo de trial na listagem de eventos.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | Módulo de auth sem senha (cadastro, pedido e verificação de link, status da flag), regras do trial em `createEvent`, `createMemory`, `downloadMemories`, `convertToPaid` e no webhook, posse no delete de memória, `GET /plan/current`, `code` no envelope de erro, envio por SMTP. Migration aditiva, que roda sozinha no deploy. |
| `apps/web` | `(home)`: CTA pela flag e wizard. `(painel)`: pedido de link em `/entrar`, `/entrar/magic`, banner do trial, preço na conversão. `(event)`: aviso de demonstração, sem download no trial, frase do trial vencido. |
| Contrato API ↔ Web | Rotas novas: `POST /auth/sign-up-passwordless`, `GET /auth/sign-up-passwordless/status`, `POST /auth/magic-link`, `POST /auth/magic-link/verify`, `POST /event/:id/convert-to-paid`, `GET /plan/current`. `isTrial` e `trialMemoryLimit` no evento. `code` nos erros do trial. Delete de memória alheia passa a 404. |
| Infra/env | `TRIAL_SIGNUP_ENABLED`, `FRONTEND_URL`, `SMTP_*` e `MAIL_FROM` no `API_ENV_FILE`, já mapeadas no `docker-compose.prod.yml`. Sem a flag, o trial fica desligado e o cadastro sem senha responde 403. |

## Riscos e trade-offs

- **Cadastro com e-mail de outra pessoa.** O cadastro sem senha devolve a sessão sem provar que quem
  preencheu é dono do e-mail. Alguém pode criar conta e evento com o endereço de um terceiro, que recebe um
  link que não pediu. É um ponto de LGPD e de abuso que o limite de envio cobre só em parte.
- **Magic link de admin.** O link vale para qualquer conta, inclusive admin; quem controlar a caixa de
  e-mail de um admin entra no painel com poderes de admin, sem senha.
- **Token em texto puro no banco.** `magic_link.token` é gravado e buscado sem hash
  (`magicLink.repository.ts:25`); quem ler o banco entra com um link ainda válido (correção pontual no
  backlog).
- **Contas sem senha ampliam o alcance de falhas de posse que já existem na `main`.** Qualquer conta logada
  lê ou edita evento alheio pelo id e altera memórias de outros eventos
  ([`event-memory-ownership-checks`](../docs/features/event-memory-ownership-checks/spec.md)). O `/cadastro` já cria conta na
  hora, então o trial não cria a falha, mas facilita a conta.
- **Conversão forjável.** O webhook de pagamento não tem guard aplicado (D5). Quem chamar a rota com um
  `checkout.session.completed` e o id da própria sessão publica o evento sem pagar, inclusive um trial
  ([`stripe-webhook-authentication`](stripe-webhook-authentication.md), adiada pelo usuário em 2026-10-29).
- **Custo sem limpeza.** Cada trial guarda até 10 fotos e uma capa no S3 e nunca é apagado, e a tabela de
  magic links cresce sem limpeza. Cada cadastro e cada pedido de link gastam um e-mail da cota do provedor.
- **Trial pela API com a flag desligada** (R3). Uma conta logada cria trial chamando `POST /event`
  diretamente; o trial continua limitado a 10 fotos, sem download e 1 por semana.
- **Merge é deploy.** A migration roda no start do container e as rotas novas ficam publicadas mesmo com a
  flag desligada (o cadastro responde 403).
- **Frente do convidado.** O convidado que volta por `/evento/<slug>` depois do fim da janela vê o texto
  genérico, não a frase do trial vencido: o guard do convidado recusa com 401 sem `code` antes do service
  (correção pontual no backlog). O envio de foto com rede ruim no trial não foi medido, porque o bucket do
  `.env` local é o de produção.

## Sinais de pronto

Medidos localmente pelo `/test` em 2026-10-29 (23 de 28 critérios passaram; 5 ficaram sem cobertura, por
depender de upload ao S3 de produção ou do bug de edição anterior à feature):

- Um visitante deslogado cria conta e evento trial pela home, com nome acentuado, e vê o QR code
  funcionando. Evento de um dia só também é aceito.
- O 11º envio é recusado mesmo que o organizador tenha apagado alguma foto (e2e na API; no celular, 🔒).
- O organizador vê o preço, clica em "Publicar evento", abandona o checkout, e o evento continua recebendo
  convidados. Depois que o checkout expira, ele consegue publicar de novo.
- Com o pagamento aprovado, o evento fica publicado e a marca de trial some (download e 11º envio, 🔒).
- Pedir a conversão de um evento já pago devolve erro e não cria cobrança.
- Um organizador sem senha pede o link em `/entrar`, recebe o e-mail (Mailpit) e volta ao painel.
- A segunda tentativa de criar trial na mesma conta dentro de 7 dias é recusada pela API.
- Com a flag desligada, "Criar meu evento" leva a `/entrar` e o cadastro sem senha responde 403.

Depois do merge e do deploy (🔒):

- O funil é medido pelo banco: trials criados por semana e percentual de trials com pelo menos uma foto de
  convidado. O percentual de trials convertidos em pago fica sem instrumento até a correção pontual
  `trial_converted_at` (D3).

## Perguntas em aberto

- ~~Como contar "um trial por conta, por semana"?~~ Decidido (D2): janela móvel de 7 dias, contando
  apagados, admin isento.
- ~~Qual o `accessDays` do plano `event_basic` em produção?~~ Decidido (D4): a janela do trial é
  `min(7, accessDays)`. Conferir o valor em produção está no `docs/PRE-PRODUCTION.md` §5.
- ~~Quem revisa o FAQ da home quando o trial entrar?~~ Decidido (D6): caixa no `docs/PRE-PRODUCTION.md` §5,
  antes de ligar a flag.
- Qual a meta numérica do funil? — **recomendação:** medir as quatro primeiras semanas depois que a flag
  for ligada e só então fixar a meta.
- Um organizador que já tem conta com senha pode criar trial? Hoje o CTA o leva ao cadastro pago. —
  **recomendação:** manter assim; o limite semanal já vale por conta se isso mudar depois.
