---
topic: wcag-contrast
question: Qual o contraste mínimo de texto que a WCAG 2.2 pede, e o texto dos botões do Qinstante conta como texto grande?
lens: interno
panel: []
collected: 2026-10-29
revalidate_after: 2027-10-29
confidence: alta
---

# Contraste mínimo de texto (WCAG 2.2)

## Resposta curta

O critério 1.4.3 da WCAG 2.2, nível AA, pede contraste de pelo menos 4.5:1 para texto e 3:1 para texto
grande. Texto grande é o de pelo menos 18 pt, ou 14 pt em negrito. O texto dos botões do Qinstante é
`text-sm` (14 px) em negrito, abaixo de 14 pt (cerca de 18,7 px), então vale o mínimo de 4.5:1. O critério
1.4.11, também AA, pede 3:1 para componentes de interface e objetos gráficos que não são texto.

## Prevalência

Não se aplica. A pergunta é sobre norma, não sobre concorrentes.

## O que a norma diz

- 1.4.3 Contrast (Minimum), nível AA: "The visual presentation of text and images of text has a contrast
  ratio of at least 4.5:1", com a exceção "Large-scale text and images of large-scale text have a contrast
  ratio of at least 3:1".
- Texto grande ("large scale"): "with at least 18 point or 14 point bold or font size that would yield
  equivalent size for Chinese, Japanese and Korean (CJK) fonts".
- 1.4.11 Non-text Contrast, nível AA: contraste de pelo menos 3:1 contra as cores adjacentes para
  componentes de interface e objetos gráficos.

## O que não foi confirmado

- Se a Lei Brasileira de Inclusão (Lei 13.146/2015) obriga site de empresa privada a seguir um nível da
  WCAG. Não pesquisado nesta nota; não usar como argumento sem fonte primária.

## Fontes

| nível | fonte | URL | consultada em |
|-------|-------|-----|---------------|
| 1 | W3C, WCAG 2.2, critérios 1.4.3 e 1.4.11 | https://www.w3.org/TR/WCAG22/#contrast-minimum | 2026-10-29 |
