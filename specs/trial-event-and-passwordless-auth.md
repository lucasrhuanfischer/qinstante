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
updated: 2026-10-22
---

# Evento trial grátis pela home, com conta sem senha e acesso por magic link

> **Spec retroativa.** A maior parte desta funcionalidade já foi construída na branch
> `guilhermebittelbrunn/ai-workflow-feature-rework`, que não está na `main`. O código veio da antiga branch
> `feat/trial-event-and-passwordless-auth` (commits 5db25ed, 7c02660 e cc00b36; o último está marcado como
> "wip"). Esta spec registra o que foi construído, as decisões de produto fechadas na entrevista do `/write`
> e o que falta para fechar o corte. Nada daqui está em produção.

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

Na `main` não há trial nem login sem senha:

- `apps/web/src/app/(home)/components/Home.tsx:99` (versão da `main`) — o CTA chama `push('/entrar')`.
- `docs/ARCHITECTURE.md:119` — `createEvent` cria o evento do organizador comum em `pending_payment`.
- `apps/api/src/shared/config/configuration.ts` (versão da `main`) — nenhuma configuração de e-mail.

Construído na branch `guilhermebittelbrunn/ai-workflow-feature-rework`, fora da `main`. Na API:

- `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.service.ts:25-52` — cria a conta
  só com o e-mail (senha aleatória que ninguém usa, `:36`; nome tirado do e-mail, `:55-64`), envia o magic
  link e devolve a sessão. E-mail já cadastrado recebe 409 `EMAIL_ALREADY_EXISTS`.
- `apps/api/src/module/auth/useCases/createMagicLink/createMagicLink.service.ts:29-48` — gera o token com
  validade de 30 minutos (`apps/api/src/shared/utils/consts.ts:18`) e envia o link
  `${FRONTEND_URL}/entrar/magic?token=...` num e-mail em pt-BR.
- `apps/api/src/module/auth/useCases/requestMagicLink/requestMagicLink.service.ts:15-25` — reenvio do link.
  Responde sempre `{ sent: true }` e só envia se a conta existir.
- `apps/api/src/module/auth/useCases/verifyMagicLink/verifyMagicLink.service.ts:21-48` — troca o token por
  sessão, uma vez só. Erros `MAGIC_LINK_INVALID` e `MAGIC_LINK_EXPIRED` (401).
- `apps/api/src/module/event/useCases/event/createEvent/createEvent.service.ts` — aceita `isTrial` de usuário
  comum. O trial nasce `DRAFT` (`:93-103`), com `availableUntil` no fim do dia de `endAt + 7 dias`
  (`:75-78`), duração máxima de 7 dias com `TRIAL_MAX_DURATION_EXCEEDED` (`:118-121`) e sufixo no slug
  repetido em vez de erro (`:135-139`, `:147-158`). A capa é opcional.
- `apps/api/src/module/event/domain/event/services/validateEventAccess/validateEventAccess.service.ts:44-52`
  — o convidado entra em trial `DRAFT`. Em `PENDING_PAYMENT` ele é barrado.
- `apps/api/src/module/event/mappers/event.mapper.ts:46,74,94-95` — `isTrial` em todas as leituras do
  evento e `trialMemoryLimit` quando o evento é trial.
- `apps/api/src/module/event/useCases/memory/createMemory/createMemory.service.ts:30-37` — teto de 10
  memórias com `TRIAL_MEMORY_LIMIT_REACHED`. A contagem ignora memórias apagadas, então apagar libera vaga,
  o que contraria a regra decidida (item f do corte).
- `apps/api/src/module/auth/useCases/signInByToken/signInByToken.service.ts:32-37` e
  `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.service.ts:23-26` —
  `TRIAL_ACCESS_EXPIRED` depois de `availableUntil`.
- `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.service.ts:69-74` —
  `DOWNLOAD_NOT_ALLOWED_ON_TRIAL`, mas a checagem olha só o evento da primeira memória da lista (`:70`).
- `apps/api/src/module/event/useCases/event/convertToPaid/convertToPaid.service.ts:27-62` —
  `POST /event/:id/convert-to-paid`, para o dono ou um admin, idempotente quando já existe pagamento
  pendente. Não confere se o evento é trial nem se está em `DRAFT` (`:34-58`), ao contrário do que o
  contrato pede.
- `apps/api/src/module/webhook/useCases/payment/processPayment/processPayment.service.ts:73-86` — pagamento
  aprovado publica o evento, desliga `isTrial` e recalcula `availableUntil` pelo `plan.accessDays`. Checkout
  expirado cancela o evento (`:42-44`).
- `apps/api/src/shared/exceptions/httpException.filter.ts:32,65` — o envelope de erro passa a levar `code`.
- `apps/api/src/shared/services/mail/implementations/nodemailer/nodemailer.service.ts:13-42` — envio por
  SMTP configurado por variável de ambiente (`apps/api/src/shared/config/configuration.ts:43-54`). Sem
  `SMTP_HOST`, o serviço só registra o e-mail no log, com o link completo (`:31-33`). Falha de envio vira
  log e não interrompe o cadastro.
- `apps/api/prisma/migrations/20260615010715_trial_event_and_magic_link` — migration aditiva: marca de
  trial no evento (padrão falso) e tabela de magic links.

Na Web:

- `apps/web/src/app/(home)/components/Home.tsx:33-40` — o CTA abre o wizard de trial para o visitante.
  Quem já está logado vai para o cadastro pago em `/painel/eventos/cadastrar`.
- `apps/web/src/app/(home)/components/TrialWizard/useTrialOnboarding.ts:27-60` — cria a conta e depois o
  evento trial. O slug sai do nome só com letras minúsculas e espaços trocados por hífen (`:37`), e o
  "Tentar novamente" repete o cadastro da conta.
- `apps/web/src/app/(home)/components/TrialWizard/steps/SuccessStep.tsx:29-30` — diz que o link do e-mail
  serve "para voltar quando quiser", embora ele valha 30 minutos e uma vez só.
- `apps/web/src/app/(painel)/(public)/entrar/magic/page.tsx:15-70` — troca o token por sessão e abre o
  painel.
- `apps/web/src/app/(painel)/(public)/entrar/page.tsx:135` — o login só aceita senha. Não há onde pedir o
  link de acesso.
- `apps/web/src/shared/components/common/TrialBanner/index.tsx` e
  `apps/web/src/shared/components/common/TrialLimitsNotice/index.tsx:3-7` — banner "Este é um evento de
  teste" com o botão "Publicar evento" em `/acessos` e `/detalhes`. Os limites estão escritos no próprio
  componente.
- `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/confirmar-pagamento/page.tsx:33-45,152-185`
  — "Publicar evento" chama a conversão e redireciona para a Stripe. O preço só aparece quando o pagamento
  já existe (`:34`), então o trial em `DRAFT` não mostra valor nenhum.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx:106-111,139` — o convidado vê o
  aviso "Evento de demonstração" e não vê o botão de download.

**Lacuna:** o caminho feliz funciona de ponta a ponta. Os problemas aparecem fora dele: o checkout
abandonado mata o trial, o organizador sem senha não tem como pedir o link de volta, a conversão aceita
evento que não é trial, e as regras fechadas na entrevista ainda não estão no código (ver corte).

> **Sobreposição com [`transactional-email-resend`](transactional-email-resend.md).** Esta branch já tem o
> envio por SMTP configurado por ambiente, o Mailpit em desenvolvimento, o modo sem SMTP que não derruba a
> API e as variáveis mapeadas em `apps/api/docker-compose.prod.yml`. Isso cobre os itens 1 e 4 do corte
> daquela spec. Depois que esta entrar na `main`, o `/spec --sync` deve reduzir `transactional-email-resend`
> ao que sobra: conta na Resend, domínio verificado, variáveis em produção e a verificação de entrega.

## Evidência

- **Relato do usuário** (`source: user`): pediu para documentar no fluxo de specs a funcionalidade do CTA
  "Criar evento grátis" da home. O visitante cria um evento trial informando só o e-mail, numa conta sem
  senha acessada por magic link, testa a aplicação com limites e depois converte em pago. O código já
  existia; a entrevista do `/write` fechou as decisões registradas em "Regras de negócio".
- **Contrato**: [`docs/contrato-trial-funnel.md`](../docs/contrato-trial-funnel.md) define endpoints,
  shapes, `error.code` e o checklist de aceite que API e Web seguiram.
- **Uso/negócio**: não há dado do funil atual. A medição passa a sair do banco (ver "Sinais de pronto").
- **Mercado**: não pesquisado. O usuário manteve os números do trial (10 fotos, 7 dias) sem comparação com
  concorrentes.

## Proposta — corte de MVP

Construído na branch, fora da `main`:

- [x] O visitante deslogado cria conta e evento trial pela home informando e-mail, nome do evento, período
      e capa opcional. (construído na branch, fora da main)
- [x] O cadastro sem senha devolve a sessão na hora e envia um magic link de 30 minutos e uso único. Quem
      já tem conta recebe a oferta de pedir o link. (construído na branch, fora da main)
- [x] A página `/entrar/magic` troca o link por sessão. (construído na branch, fora da main)
- [x] O evento trial nasce em rascunho e funciona na hora: QR code e links de convidado abertos, galeria
      até o fim do dia de `endAt + 7 dias`, download bloqueado, duração de até 7 dias e sufixo no link
      repetido. (construído na branch, fora da main)
- [x] O painel mostra o banner do trial com "Publicar evento", e o convidado vê o aviso de demonstração.
      (construído na branch, fora da main)
- [x] "Publicar evento" leva ao checkout da Stripe. O pagamento aprovado publica o evento, remove os limites
      e aplica a janela de acesso do plano. (construído na branch, fora da main)
- [x] O e-mail sai por SMTP configurado por ambiente, com Mailpit em desenvolvimento e registro em log
      quando não há SMTP. (construído na branch, fora da main)

Falta para fechar o corte:

- [ ] (a) A conversão só aceita evento trial em rascunho. Evento já pago, ou em qualquer outro status,
      recebe erro e nenhuma cobrança nova é criada.
- [ ] (b) Checkout abandonado não derruba o trial. Enquanto o pagamento não é aprovado, o evento segue
      funcionando como trial para os convidados. Se o checkout expirar ou falhar, o evento volta a ser
      trial e o organizador pode publicar de novo.
- [ ] (c) A tela `/entrar` oferece "Receber link de acesso por e-mail", e a tela de sucesso do wizard avisa
      que o link vale 30 minutos e uma vez só.
- [ ] (d) O CTA de trial da home fica escondido enquanto o envio de e-mail não estiver ativo.
- [ ] (e) A API aceita no máximo 1 evento trial por conta por semana.
- [ ] (f) O teto do trial conta 10 envios no total: apagar uma foto não libera vaga, e foto oculta conta.
- [ ] (g) A tela de conversão mostra o preço antes de "Publicar evento".
- [ ] (h) O wizard aceita nomes de evento comuns em pt-BR (com acento, com "&", curtos ou longos) e gera um
      link de acesso válido.
- [ ] (i) "Tentar novamente" no wizard funciona depois que a conta já foi criada, sem cair no 409 de e-mail
      existente.
- [ ] (j) Sem SMTP, o log do e-mail não grava o link nem o token.
- [ ] (k) O bloqueio de download do trial confere todas as memórias pedidas, não só a primeira. A falta de
      autenticação na rota de download é pendência anterior a esta spec
      ([`docs/PRE-PRODUCTION.md`](../docs/PRE-PRODUCTION.md) §3) e fica fora do corte.
- [ ] (l) Os testes que faltam: ponta a ponta dos quatro endpoints novos (cadastro sem senha, pedido de
      link, verificação do link e conversão) e unitários do sufixo de slug, da janela de acesso do trial,
      do webhook que remove os limites e das regras (a), (b), (e) e (f).
- [ ] (m) `docs/GLOSSARY.md` e `docs/ARCHITECTURE.md` descrevem o trial, o `code` no envelope de erro e o
      envio de e-mail. Hoje os dois dizem que `error.code` e e-mail não existem.

### Regras de negócio

Decididas pelo usuário na entrevista, exceto onde está indicado que a regra vem do código.

- Quem cria trial: o visitante deslogado, pelo CTA da home. Usuário logado que clica no CTA vai para o
  cadastro pago (comportamento do código, mantido).
- Trials por conta: "Um trial por conta, na API, por semana" (resposta do usuário, registrada como foi
  dita). A forma de contar a semana está em "Perguntas em aberto".
- Fotos: até 10 envios no total por evento trial. Apagar não libera vaga, e foto oculta conta.
- Galeria do convidado: aberta até o fim do dia de `endAt + 7 dias`. Depois disso, a API responde
  `TRIAL_ACCESS_EXPIRED`.
- Duração do evento: até 7 dias. É o mesmo teto que já vale para o evento pago de organizador comum
  (`apps/api/src/shared/utils/consts.ts:9`), então não é uma restrição exclusiva do trial (código).
- Download: indisponível no trial, tanto no painel quanto na galeria do convidado. A API recusa com
  `DOWNLOAD_NOT_ALLOWED_ON_TRIAL`.
- Magic link: vale 30 minutos e uma vez só. O pedido de link dá a mesma resposta exista a conta ou não
  (código e contrato).
- Status: o trial nasce em rascunho e já funciona. Ao publicar, continua funcionando como trial até o
  pagamento ser aprovado. Pagamento aprovado publica o evento, tira todos os limites e aplica a janela de
  acesso do plano. Checkout expirado ou recusado devolve o evento ao trial.
- Preço: o organizador vê o valor antes de clicar em "Publicar evento".
- E-mail: a funcionalidade pode ir para produção antes de o e-mail transacional estar configurado, mas o
  CTA de trial da home só aparece quando o envio de e-mail estiver ativo. O mecanismo fica para o
  `/analyze`.
- `isTrial` é um conceito separado de `isForTesting`, que continua sendo o evento sem cobrança criado por
  admin (contrato).

### Fora do corte

- E-mail transacional em produção pela Resend: spec [`transactional-email-resend`](transactional-email-resend.md).
- Limite de envio nos endpoints de magic link e de cadastro sem senha: spec
  [`magic-link-rate-limit`](magic-link-rate-limit.md).
- Senha opcional para a conta criada sem senha.
- E-mails de ciclo de vida (aviso de fim do trial, lembrete de conversão).
- Limpeza de trials não convertidos e de magic links vencidos.
- Contador "X de 10 fotos" no painel e na galeria.
- Selo de trial na listagem de eventos do painel.
- Autenticação na rota de download (`docs/PRE-PRODUCTION.md` §3).
- As outras mudanças da mesma branch. O hardening da API (2990c49) e os ajustes de mobile (b371bb2) entram
  como carona, registrados pelo `/review`. O SEO da home é outra feature,
  [`web-seo-baseline`](web-seo-baseline.md), documentada à parte, e é nela que fica também a padronização
  da marca (f5894aa). O webhook idempotente do 2990c49
  (`processPayment.service.ts:59-68`) é pré-requisito técnico da conversão: sem ele, um webhook reentregue
  ou fora de ordem pode rebaixar um pagamento já aprovado.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | Regras novas na conversão e no webhook de pagamento (a, b); limite semanal na criação de trial (e); contagem de envios que inclui fotos apagadas (f); preço do trial disponível antes da cobrança (g); log de e-mail sem token (j); download conferindo todas as memórias (k); testes (l). A migration aditiva da branch roda sozinha no deploy. |
| `apps/web` | `(home)`: CTA condicionado ao e-mail ativo (d), slug e "Tentar novamente" do wizard (h, i), texto da tela de sucesso (c). `(painel)`: pedido de link em `/entrar` (c), preço na tela de conversão (g), trial com pagamento pendente continuando a funcionar (b). `(event)`: nada além do que já está na branch. |
| Contrato API ↔ Web | Já na branch: cadastro sem senha, pedido e verificação de link, conversão, `isTrial` na criação de evento e os `code` de erro do contrato. Novo: erro para conversão de evento que não é trial em rascunho, erro para o limite semanal de trials, preço na leitura do trial e o sinal de "e-mail ativo" que a home consulta (forma a definir no `/analyze`). |
| Infra/env | `FRONTEND_URL`, `SMTP_*` e `MAIL_FROM` no `API_ENV_FILE`, já mapeadas no `docker-compose.prod.yml`. Sem SMTP em produção, o CTA fica escondido. A Stripe só entra na conversão, pelo fluxo que já existe. |

## Riscos e trade-offs

- Cadastro com e-mail de outra pessoa: o cadastro sem senha devolve a sessão sem provar que quem preencheu
  é dono do e-mail. Alguém pode criar conta e evento com o endereço de um terceiro, que recebe um link que
  não pediu e, se entrar, encontra um evento que não criou. É um ponto de LGPD e de abuso que o limite de
  envio cobre só em parte.
- O magic link vale para qualquer conta, inclusive admin. Quem controlar a caixa de e-mail de um admin
  entra no painel com poderes de admin, sem senha.
- Token em log: até o item (j) ficar pronto, uma API em produção sem SMTP grava no log o link de acesso
  completo, que funciona como credencial por 30 minutos.
- Custo sem limpeza: cada trial guarda até 10 fotos e uma capa no S3 e nunca é apagado, e a tabela de
  magic links cresce sem limpeza. Cada cadastro e cada pedido de link gastam um e-mail da cota do provedor
  (a cota da Resend está a confirmar em `transactional-email-resend`).
- Trial como plano grátis: até o item (e) ficar pronto, um usuário logado consegue criar quantos trials
  quiser chamando a API diretamente.
- Merge na `main` é deploy. Com o item (d), o CTA só aparece com e-mail ativo, mas a migration roda no
  deploy e os endpoints ficam publicados mesmo com o CTA escondido.
- Frente do convidado: o trial não muda o envio de foto. O convidado de um trial vencido é mandado para a
  home pelo cliente da Web; o `/test` precisa conferir no celular se a mensagem fica clara antes do
  redirecionamento.
- Casamento de um dia (início e fim na mesma data) pode ser recusado pela validação que exige fim depois do
  início, dependendo do horário que o seletor de datas envia. O `/test` precisa conferir.

## Sinais de pronto

Critérios de produto; o formato executável sai no `/test`.

- Um visitante deslogado cria conta e evento trial pela home, com nome de evento acentuado, e vê o QR code
  funcionando.
- Um convidado envia 10 fotos e a 11ª é recusada, mesmo que o organizador tenha apagado alguma.
- O organizador vê o preço, clica em "Publicar evento", abandona o checkout, e o evento continua recebendo
  convidados. Depois que o checkout expira, ele consegue publicar de novo.
- Com o pagamento aprovado, o evento fica publicado, o download é liberado e o teto de fotos some.
- Pedir a conversão de um evento já pago devolve erro e não cria cobrança.
- Um organizador sem senha pede o link em `/entrar`, recebe o e-mail e volta ao painel.
- A segunda tentativa de criar trial na mesma conta dentro da semana é recusada pela API.
- Com o envio de e-mail desligado, o CTA de trial não aparece na home.
- O funil é medido pelo banco, sem ferramenta nova: trials criados por semana, percentual de trials com
  pelo menos uma foto de convidado e percentual de trials convertidos em pago.

## Perguntas em aberto

- Como contar "um trial por conta, na API, por semana"? — **recomendação:** janela móvel de 7 dias a partir
  da criação do último trial da conta, contando também trials apagados, para que apagar e recriar não vire
  brecha. Confirmar no `/analyze`.
- Qual é o `accessDays` do plano `event_basic` em produção? Se for menor que 7, o trial dá ao convidado mais
  tempo de galeria que o evento pago. — **recomendação:** conferir no banco antes do `/analyze` e, se for
  menor, alinhar a janela do trial ao plano.
- Qual a meta numérica do funil? — **recomendação:** medir as quatro primeiras semanas depois que o CTA
  aparecer e só então fixar a meta.
- Um organizador que já tem conta com senha pode criar trial? Hoje o CTA o leva ao cadastro pago. —
  **recomendação:** manter assim no MVP; o limite semanal já vale por conta se isso mudar depois.
- Quando o evento volta ao trial depois de um checkout expirado, o teto de fotos e a janela de acesso
  continuam os mesmos de antes? — **recomendação:** sim. Nada muda até o pagamento ser aprovado.
- O FAQ da home diz que o QR code chega "após a confirmação do pagamento" e que o pagamento é só por
  cartão de crédito (`apps/web/src/app/(home)/components/Home.tsx:234,241`). Com o trial gratuito, quem
  revisa esse texto, que também alimenta o JSON-LD da home? — **recomendação:** revisar a fonte única do FAQ
  (criada pela [`web-seo-baseline`](web-seo-baseline.md)) na mesma entrega do trial.
