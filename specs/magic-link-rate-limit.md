---
id: magic-link-rate-limit
title: Limite de envio nos endpoints de magic link e cadastro passwordless
status: proposed
value: alto
effort: P
audience: interno
area: [apps/api, apps/web]
source: discovery
depends_on: [trial-event-and-passwordless-auth]
contends_on: [apps/api/src/shared/config/configuration.ts, apps/api/src/main.ts]
feature: -
updated: 2026-10-21
---

# Limite de envio nos endpoints de magic link e cadastro passwordless

## Problema

Os endpoints que a feature de trial introduz (`POST /auth/sign-up-passwordless` e `POST /auth/magic-link`)
são públicos e cada chamada dispara um e-mail. Sem limite, qualquer pessoa pode pedir links em sequência
para o mesmo endereço (spam contra um terceiro, que marca o domínio como remetente abusivo) ou para vários
endereços (queima a cota diária do provedor e derruba o login de todos os organizadores trial até o dia
seguinte). O cadastro passwordless também cria usuário a cada chamada com e-mail novo.

## O que já existe no repo

- `apps/api/src/main.ts:20-34` — Fastify com `@fastify/helmet`; nenhum plugin de rate limit registrado.
- `apps/api/package.json` — sem `@nestjs/throttler` nem `@fastify/rate-limit`.
- `apps/api/src/module/auth/useCases/signIn/signIn.controller.ts:11-16` — `POST /auth/sign-in` também sem
  limite (fora do corte desta spec, mas o mecanismo serve depois).
- Na branch `feat/trial-event-and-passwordless-auth` (ainda não na `main`): os dois endpoints acima e a
  regra "sempre 200" do `POST /auth/magic-link`, para não revelar se a conta existe
  (`docs/contrato-trial-funnel.md` daquela branch, §1.2).
- **Lacuna:** nenhum limite por e-mail nem por IP em endpoint que dispara custo.

## Evidência

- **Custo:** a cota do plano gratuito da Resend (100/dia e 3.000/mês, informada pelo usuário, a confirmar
  em [`transactional-email-resend`](transactional-email-resend.md)) é compartilhada por todos os envios.
- **Segurança:** **a pesquisar** — recomendação do OWASP (ASVS e Authentication Cheat Sheet) sobre limitar
  tentativas e envio de links de autenticação, com URL e data, numa nota em `specs/research/`.
- **A pesquisar:** como a Resend responde ao estourar a cota (status, se bloqueia a conta) e se o IP real do
  cliente chega à API atrás do proxy da Vercel e da Hostinger (`X-Forwarded-For`).

## Proposta — corte de MVP

- [ ] Limite **por e-mail** nos dois endpoints: no máximo 1 envio por minuto e 5 por hora para o mesmo
      endereço (normalizado em minúsculas, sem espaços).
- [ ] Limite **por IP** nos dois endpoints, com teto a definir no `/analyze` (proposta inicial: 20 por hora).
- [ ] Ao estourar, a API responde **429** com mensagem pt-BR ("Muitas tentativas. Aguarde alguns minutos e
      tente de novo.") e um identificador estável que a Web possa tratar.
- [ ] O `POST /auth/magic-link` mantém a regra de não revelar se a conta existe: o limite por e-mail vale
      também para e-mail sem conta, com a mesma resposta.
- [ ] A Web mostra a mensagem de limite nas telas de entrar com link e de criar evento trial, sem travar o
      formulário de vez.

### Regras de negócio

- Limite por e-mail: 1/min e 5/h. Limite por IP: a confirmar.
- O IP considerado é o do cliente final, não o do proxy da Web (`[...path]/route.ts`) nem o da Vercel.
- Estado do limite pode ser em memória no MVP (uma instância de API na Hostinger); se a API passar a rodar
  com mais de uma réplica, o estado vai para o Postgres ou um cache compartilhado.

### Fora do corte

- Limite no `POST /auth/sign-in` com senha e no upload de memória do convidado.
- CAPTCHA no cadastro passwordless.
- Painel de monitoramento de abuso.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | mecanismo de limite (guard ou plugin), aplicado aos dois endpoints; env dos tetos em `configuration.ts` |
| `apps/web` | tratar 429 nas telas de magic link e de trial; repassar o IP do cliente no proxy, se a API não o receber hoje |
| Contrato API ↔ Web | novo status 429 com identificador estável nos dois endpoints |
| Infra/env | nenhuma conta nova; tetos configuráveis por env |

## Riscos e trade-offs

- Divide arquivos com [`transactional-email-resend`](transactional-email-resend.md): as duas mexem em
  `configuration.ts` e no módulo de auth/e-mail que a feature de trial cria. Rodar as duas em paralelo
  produz conflito; em série, a ordem tanto faz.
- Se o IP não chegar correto, o limite por IP vira limite global (todo mundo atrás do mesmo IP do proxy) e
  bloqueia usuários legítimos. Medir antes de ligar.
- Estado em memória zera a cada deploy da API. Aceitável no MVP.

## Sinais de pronto

- O segundo pedido de magic link para o mesmo e-mail em menos de 1 minuto recebe 429 e nenhum e-mail sai.
- O sexto pedido na mesma hora recebe 429.
- Pedido para e-mail sem conta recebe a mesma resposta de um e-mail com conta, inclusive no limite.
- A Web mostra a mensagem em pt-BR e permite tentar de novo depois.

## Perguntas em aberto

- Teto por IP? — **recomendação:** 20 por hora, revisado depois de uma semana de log.
- Estado em memória ou no Postgres? — **recomendação:** memória no MVP, com a ressalva registrada.
