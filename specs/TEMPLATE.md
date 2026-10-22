---
id: <slug-em-ingles>
title: <título curto em português>
status: proposed
value: <alto | médio | baixo>
effort: <P | M | G>
audience: <organizador | convidado | admin | interno>
area: [<apps/api>, <apps/web>]
source: <discovery | user | finding>
depends_on: []      # ordem: ids de specs (ou slugs de feature fora do backlog) que precisam estar na main ANTES
contends_on: []     # contenção: arquivos compartilhados EXISTENTES que esta spec ALTERA (0–3, raro passar disso)
feature: -
updated: <YYYY-MM-DD>
---

# <Título>

## Problema

Qual dor existe hoje, para quem (organizador, convidado, admin, operação), e o que acontece se nada for
feito. 3–6 linhas, em linguagem de produto, sem jargão de implementação.

## O que já existe no repo

Evidência concreta, com caminho e linha. Serve para provar que a spec **não duplica** nada e para mostrar
de onde a implementação vai partir.

- `apps/api/src/module/...:NN` — <o que já resolve / até onde vai>
- `apps/web/src/...:NN` — <peça reaproveitável>
- **Lacuna:** <o que falta, objetivamente>

## Evidência

Por que vale fazer. Use o que se aplica e diga de onde veio:

- **Relato do usuário** (`source: user`): <o que foi pedido, nas palavras dele, e o que a entrevista fechou>
- **Uso/negócio**: <dado medido, pedido de cliente, efeito esperado em conversão ou receita>
- **Provedor/lei**: <exigência da Stripe, do provedor de e-mail, da LGPD…> — fonte de nível 1–2 com URL
- **Mercado**: nota [`research/<topico>.md`](research/<topico>.md) · <URL> · <URL>
- **A pesquisar:** <o que ainda não foi confirmado e precisa de fonte>

## Proposta — corte de MVP

A menor fatia vertical que entrega valor observável, no padrão do slice `event`.

- [ ] <capacidade 1 — observável por quem usa>
- [ ] <capacidade 2>
- [ ] <capacidade 3>

### Regras de negócio

- <regra explícita, com número quando houver: limite, prazo, quem pode o quê>

### Fora do corte

- <o que fica para uma spec/iteração seguinte, e por quê>

## Impacto por camada

Alto nível. O detalhe é do `/analyze`.

| Camada | Impacto |
|--------|---------|
| `apps/api` | <use cases, guard, model/migration Prisma, integração externa> |
| `apps/web` | <frente `(home)`/`(painel)`/`(event)`, telas, services/tipos — ou N/A> |
| Contrato API ↔ Web | <rotas, payloads, erros novos — ou nenhum> |
| Infra/env | <variável nova, serviço externo, custo, migration em produção> |

## Riscos e trade-offs

- <risco técnico, custo de serviço, limite de plano gratuito, impacto em performance da frente do convidado>
- <risco de dado pessoal (LGPD), de conversão ou de suporte>

## Sinais de pronto

Critérios em nível de produto (o formato executável §9.1 é gerado pelo `/test`).

- <observável 1>
- <observável 2>

## Perguntas em aberto

- <decisão que depende do usuário> — **recomendação:** <default>
