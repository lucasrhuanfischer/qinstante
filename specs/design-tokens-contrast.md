---
id: design-tokens-contrast
title: Contraste de texto dos tokens do design system
status: proposed
value: médio
effort: M
audience: organizador
area: [apps/web]
source: finding
depends_on: [trial-event-and-passwordless-auth]
contends_on: [apps/web/src/app/globals.css, apps/web/src/shared/components/ui/button/index.tsx]
feature: -
created: 2026-10-29
updated: 2026-10-29
---

# Contraste de texto dos tokens do design system

## Problema

O texto dos botões principais e vários rótulos do produto ficam com contraste abaixo do mínimo de leitura.
O botão primário, usado no "Criar meu evento" da home e nos botões de envio dos formulários, tem texto
branco sobre dourado. No sol, num celular com brilho baixo, ou para quem enxerga
pouco, o texto some. Isso pesa mais na landing e no checkout, onde o botão é a conversão, e na galeria do
convidado no tema escuro, onde a mensagem de galeria vazia é quase invisível.

## O que já existe no repo

Na `main` (`239008f`) e na branch da feature de trial, conferido em 2026-10-29:

- `apps/web/src/app/globals.css:47-56` — tokens `snow-white` (`#FAFAFA`), `champagne` (`#F7E7CE`),
  `champagne-dark` (`#A68A64`), `soft-gold` (`#CBA135`) e `soft-gold-dark` (`#A88432`).
- `apps/web/src/shared/components/ui/button/index.tsx:15` — botão primário: `text-snow-white` sobre
  `bg-soft-gold` (e `soft-gold-dark` no escuro); `:17` — secundário: `text-soft-gold` sobre fundo claro.
  `LinkButton` reaproveita o mesmo `Button`.
- `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(components)/PhotoGrid/index.tsx:75-77`
  — "Nenhuma foto encontrada" em `dark:text-gray-400` e o subtítulo em `dark:text-gray-500`; o componente
  aparece também na galeria do convidado.

Medido no navegador pelo `/test` da feature de trial, em 2026-10-29
([`report.md`](../docs/features/trial-event-and-passwordless-auth/test/report.md) e
[`review.md`](../docs/features/trial-event-and-passwordless-auth/review/review.md), rodada de correção; os dois
arquivos só existem na branch `api/feat/trial-event-and-passwordless-auth`):

| texto | contraste | onde |
|-------|-----------|------|
| botão primário (`snow-white` sobre `soft-gold`) | 2.32:1 no claro, 3.35:1 no escuro | home e painel |
| botão secundário (`soft-gold` sobre branco) | 2.42:1 | home e painel |
| título e rótulos sobre `champagne-dark` | 3.12:1 | telas públicas no escuro |
| "Pedir um novo link" (dourado sobre `champagne`) | 1.99:1 | `/entrar/magic`, claro |
| "Nenhuma foto encontrada" | 1.27:1 no escuro | galeria vazia do painel e do convidado |
| subtítulo da galeria vazia | 1.53:1 no escuro | idem |

A rodada de correção do trial subiu para 6.09:1 ou mais os textos novos que ela criou. Os tokens ficaram
fora por decisão do usuário, para virar item do backlog.

- **Lacuna:** os tokens e os componentes que os usam não passam no mínimo de 4.5:1 para texto comum.

## Evidência

- **Achado de auditoria** (`source: finding`): follow-up 1 da revisão da rodada de correção da feature de
  trial, e follow-up 2 do reteste do `/test`. O usuário decidiu levar ao backlog em vez de corrigir no PR do
  trial.
- **Norma**: o critério 1.4.3 da WCAG 2.2 (nível AA) pede 4.5:1 para texto comum e 3:1 para texto grande
  (18 pt, ou 14 pt em negrito). O texto dos botões é `text-sm` em negrito, abaixo do tamanho de texto
  grande, então vale 4.5:1. Nota [`research/wcag-contrast.md`](research/wcag-contrast.md).
- **A pesquisar:** se a Lei Brasileira de Inclusão (Lei 13.146/2015) obriga sites de empresas privadas a
  seguir um nível da WCAG, e qual. Não confirmado; não usar como argumento até ter fonte.

## Proposta — corte de MVP

- [ ] O texto dos botões primário e secundário passa de 4.5:1 nos dois temas.
- [ ] Os títulos e rótulos sobre `champagne-dark` e os links dourados sobre `champagne` passam de 4.5:1.
- [ ] A galeria vazia (painel e convidado) passa de 4.5:1 no escuro.
- [ ] A medição cobre home, `/entrar`, `/cadastro`, `/entrar/magic`, wizard do trial, painel (lista,
      detalhes, confirmar pagamento) e galeria do convidado, em claro e escuro, no celular.

### Regras de negócio

- **Abordagem decidida pelo usuário em 2026-10-29:** escurecer o dourado do fundo do botão primário, nos
  dois temas, e manter o texto branco. O valor exato do dourado sai do `/analyze`, com o mínimo de 4.5:1
  contra o branco como critério.
- A identidade visual continua dourada. O que muda é o tom do dourado, não a marca.
- Mudança de cor vale para o produto inteiro pelos tokens; ajuste por tela só onde o token não resolve. Se o
  `/analyze` escurecer o próprio token `soft-gold`, o texto dourado do botão secundário e dos links muda
  junto e precisa ser medido de novo.

### Fora do corte

- Auditoria completa de acessibilidade (foco, leitores de tela, tamanho de toque). Os achados de
  acessibilidade do `/test` do SEO (botão de tema sem nome, dois `h1` em `/entrar`) estão como correção
  pontual no backlog.
- Contraste de elementos que não são texto (critério 1.4.11, 3:1), como bordas de campos.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | N/A |
| `apps/web` | tokens em `globals.css` e variantes do `Button`; ajustes pontuais em telas que fixam cor fora dos tokens (`dark:text-gray-*`). Todas as frentes: `(home)`, `(painel)` e `(event)`. |
| Contrato API ↔ Web | nenhum |
| Infra/env | nenhum, custo zero |

## Riscos e trade-offs

- **Cara da landing.** Um dourado escuro o bastante para 4.5:1 com texto branco fica mais perto de bronze que
  o `#CBA135` atual. A home e o checkout precisam ser vistos nos dois temas antes de fechar o tom.
- **Fundos que o botão não cobre.** A decisão trata do fundo do botão. Os títulos sobre `champagne-dark`, os
  links dourados sobre `champagne` e a galeria vazia no escuro são outros pares; o `/analyze` resolve cada
  um dentro do mínimo de 4.5:1, mantendo o dourado da marca.
- **Raio de impacto.** O `Button` e os tokens aparecem em todas as telas; a regressão visual só aparece
  percorrendo o produto. O `/test` precisa medir as telas listadas no corte nos dois temas.
- **Disputa de arquivo.** `globals.css` e o `Button` são editados por quase toda mudança de UI; esta spec
  roda sozinha nesses arquivos.

## Sinais de pronto

- Os textos da tabela acima medem 4.5:1 ou mais no navegador, nos dois temas.
- O Lighthouse de acessibilidade da home não acusa `color-contrast`.

## Perguntas em aberto

- ~~Escurecer o dourado do fundo do botão ou trocar a cor do texto?~~ Decidido pelo usuário em 2026-10-29:
  escurecer o dourado do fundo e manter o texto branco.
