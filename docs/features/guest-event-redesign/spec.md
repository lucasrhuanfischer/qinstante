---
id: guest-event-redesign
title: Novo layout da experiência do convidado (início, galeria e ranking)
status: done
value: médio
effort: M
audience: convidado
area: [apps/api, apps/web]
source: user
depends_on: [guest-challenges-ranking]
contends_on: []
feature: guest-event-redesign
updated: 2026-12-15
---

# Novo layout da experiência do convidado (início, galeria e ranking)

## Problema

O organizador testou a tela do convidado com os desafios ligados e não gostou do resultado. Os botões
"Tirar uma foto" e "Carregar fotos" ocupam meia tela, o cartão do desafio tem texto grande demais e a foto do
casal fica num círculo pequeno no topo. A tela parece datada justo na frente que o convidado vê na festa, no
celular. O ranking abre num modal simples, e a galeria repete o mesmo cabeçalho com círculo.

## O que já existe no repo

- `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/page.tsx` — tela de envio (início), com foto em
  círculo, dois botões grandes e o `ChallengeCard`.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx` — galeria em grade de 3 colunas
  com cabeçalho em círculo, total de fotos e `RankingButton`.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/RankingModal/index.tsx` — modal com prêmio,
  top 10 e a posição do convidado.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/mobileNavbar` — barra inferior com galeria e
  câmera.
- `GET /v1/challenge/ranking` devolve top 10, `me` e o prêmio; `GET /v1/memory` lista as fotos do evento sem
  filtro por desafio nem por autor.
- **Lacuna:** layout novo; filtros "Desafios" e "Minhas" na galeria; marcação de foto de desafio; quantos
  pontos faltam para o pódio; contagem de convidados identificados no painel.

## Evidência

- **Relato do usuário** (`source: user`, 2026-12-11): rejeitou três propostas e aprovou a quarta, desenhada a
  partir dos pedidos dele: logo centralizada na barra do topo com o modo escuro só como ícone pequeno; foto do
  casal ocupando o topo inteiro, com nome, data e descrição; posição no ranking para o convidado identificado;
  desafio e acesso ao ranking abaixo da descrição; foto e galeria bem destacadas na parte de baixo. Depois
  aprovou a galeria e o ranking no mesmo estilo e pediu o pacote completo, com os itens que exigem API.
- **Decisão do usuário sobre a contagem de convidados:** o convidado não vê quantos convidados existem. O
  número aparece só no painel, para o organizador do evento e para o admin, com o rótulo "Convidados
  identificados".
- Os protótipos aprovados estão em
  [`docs/features/guest-event-redesign/mockups/`](mockups/) (HTML
  estático, abrir no navegador em 375 px).

## Proposta — corte de MVP

> **Entregue em 2026-12-11.** A PR #18 entrou na branch da `guest-challenges-ranking` (merge `ff890bd`, `CI ok`
> verde no `pull_request`) e chegou à `main` pela PR #19 (merge `b628f06`). Conferido na `main` `fa0d3ed` em
> 2026-12-15: filtros `fromChallenge` e `mine` em `listMemories.dto.ts`, `pointsToPodium` no domínio de
> desafio, rota de contagem em `countEventGuests.controller.ts`, e na Web `GuestCover`, `GuestDock`,
> `GalleryHeader`, `GalleryFilters`, `RankingCard` e `RankingSheet` em
> `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/`, mais a contagem no `EventHeader` do painel.

- [x] Início do convidado: barra do topo com logo no centro e ícone pequeno de modo escuro; capa com a foto
      do evento em largura total, nome e data sobre a foto; descrição abaixo; cartão de posição no ranking
      (identificado) ou cartão "Participar" (anônimo, desafios ligados); cartão compacto do desafio atual.
- [x] Barra fixa inferior com "Tirar foto" em destaque no centro, "Ver fotos" (ou "Início", na galeria) à
      esquerda e "Da galeria" à direita, no lugar dos dois botões grandes e da barra atual.
- [x] Galeria: cabeçalho compacto (miniatura da capa, nome, total de fotos, posição no ranking quando
      identificado), filtros "Todas", "Desafios" e "Minhas", grade de 3 colunas de ponta a ponta e selo de
      troféu nas fotos de desafio.
- [x] Ranking em folha que sobe de baixo: prêmio em destaque, pódio dos 3 primeiros, lista do 4º ao 10º e a
      linha fixa do convidado com a posição, os pontos e quantos faltam para o pódio.
- [x] Painel do organizador e do admin: contagem de "Convidados identificados" do evento.

### Regras de negócio

- O convidado nunca vê a quantidade de convidados ou de participantes do evento, nem na galeria nem no
  ranking.
- "Convidados identificados" conta os convidados do evento que se identificaram, inclusive os desclassificados,
  e aparece só para o dono do evento e para o admin.
- "Faltam N para o pódio" é a diferença entre os pontos do 3º colocado e os do convidado, mais um, e só
  aparece quando o convidado está fora do pódio e o pódio está completo. No pódio, a linha diz a posição sem
  essa frase.
- O filtro "Minhas" só aparece para convidado identificado. "Desafios" só aparece com os desafios ligados.
- Evento sem foto de capa usa um degradê da cor champagne da marca.
- Com os desafios desligados, a tela não mostra cartão de ranking, cartão de desafio, filtro "Desafios" nem
  selo de troféu.
- A frente do convidado continua leve: nada de biblioteca nova de UI, e a folha do ranking segue carregada
  sob demanda.

### Fora do corte

- Foto do convidado no pódio: as iniciais bastam e não pedem dado novo.
- Atualização do ranking em tempo real.
- Mudanças no painel além da contagem de convidados identificados.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | Filtros na listagem de fotos do convidado (por desafio e por autor), marca de foto de desafio no DTO, pontos do 3º colocado no ranking do convidado, contagem de convidados identificados para o organizador e o admin |
| `apps/web` | Frente `(event)`: início, galeria, ranking e barra inferior; painel: contagem de convidados identificados |
| Contrato API ↔ Web | Campos e parâmetros novos, sem remover nada |
| Infra/env | Nenhuma. Sem migration prevista |

## Riscos e trade-offs

- A barra inferior fixa cobre o fim da grade e da página; o conteúdo precisa de espaço no fim.
- O filtro "Minhas" expõe a ligação entre foto e convidado só para o próprio convidado; a API tem de usar o
  convidado do token, nunca um id vindo da query.
- Capa em largura total pesa mais que o círculo: a imagem precisa sair otimizada (`next/image` com `sizes`).

## Sinais de pronto

- No celular, o convidado identificado vê a capa, a descrição, a posição e o desafio sem rolar, e a barra
  inferior sempre visível.
- Os filtros da galeria trocam a lista sem recarregar a página.
- O ranking abre em folha, mostra o pódio e a linha do convidado com "faltam N para o pódio" quando se aplica.
- O organizador vê "Convidados identificados" no painel do evento; um convidado nunca vê esse número.

## Perguntas em aberto

- Nenhuma no momento.
