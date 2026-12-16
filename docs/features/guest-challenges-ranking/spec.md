---
id: guest-challenges-ranking
title: Desafios fotográficos e ranking para os convidados
status: done
value: médio
effort: G
audience: convidado
area: [apps/api, apps/web]
source: user
depends_on: [guest-identity]
contends_on: ["apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventForm/index.tsx", "apps/web/src/app/(painel)/(onboarding)/criar-evento/page.tsx", "apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/page.tsx"]
feature: guest-challenges-ranking
created: 2026-12-10
updated: 2026-12-15
---

# Desafios fotográficos e ranking para os convidados

## Problema

Hoje o convidado escaneia o QR code, envia algumas fotos e guarda o celular. Nada o chama de volta durante
a festa, e as fotos se concentram nos mesmos momentos. Os noivos querem mais fotos e fotos mais variadas:
gente que não conhecem, a pista, o bolo, os padrinhos.

A ideia do usuário é uma lista de desafios ("Tire uma foto comendo um brigadeiro") que aparece um de cada
vez na tela do convidado, conta ponto quando ele envia a foto e monta um ranking visível na mesma tela. Os
noivos podem anunciar um prêmio para os primeiros colocados.

## O que já existe no repo

- `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/page.tsx:45-85` — a tela de envio do
  convidado. É onde o desafio atual aparece.
- `apps/api/src/module/event/useCases/memory/createMemory/createMemory.controller.ts:22` — o envio de foto
  já é bloqueado depois do `endAt` pelo `EventEndAtGuard`. O início do evento **não** é validado
  (`apps/api/src/module/event/domain/event/services/validateEventAccess/validateEventAccess.service.ts:31-34`,
  comentado).
- `apps/api/prisma/schema/memory.prisma:9` — campo `hidden`. O organizador oculta fotos pela barra de
  ações dos detalhes do evento
  (`apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(components)/ActionBar/index.tsx:76-80`).
  É a moderação que esta spec usa para invalidar um desafio.
- `apps/api/prisma/schema/event.prisma:1-33` — o evento não tem nenhuma flag de recurso.
  `EventConfigModel` (`:35-52`) guarda a aparência e a mensagem de boas-vindas do convidado.
- Cadastro do evento em dois lugares: o `EventForm` (`.../eventos/(components)/EventForm/index.tsx:49-91`) e
  o onboarding passo a passo `apps/web/src/app/(painel)/(onboarding)/criar-evento/`, que inclui uma prévia
  da tela do convidado (`GuestPreview.tsx`).
- Menu do evento no painel: o dropdown do `EventCard`
  (`.../eventos/(components)/EventCard/index.tsx:26-65`) leva a `acessos`, `editar` e às outras páginas em
  `.../eventos/(pages)/[id]/`. O telão já existe em `.../[id]/apresentar/`.
- `apps/api/prisma/seeding/plan.ts` — existe um plano só (`event_basic`, R$ 200, 30 dias), e
  `PlanModel` não tem recursos por plano.
- **Lacuna:** não há desafios, pontuação nem ranking. A identidade do convidado, de que o ranking depende,
  vem da [`guest-identity`](../guest-identity/spec.md).

## Evidência

- **Relato do usuário** (`source: user`, entrevista do `/write` em 2026-12-10). Decisões fechadas:
  - a foto enviada com o desafio conta na hora; se o organizador ocultar a foto, o ponto cai;
  - a ordem é aleatória por convidado, um desafio por vez, e o convidado pode pular (o pulado volta no fim da
    fila);
  - 1 ponto por desafio, só a primeira foto de cada desafio conta, e o desempate favorece quem chegou antes
    àquela pontuação;
  - o ranking mostra os 10 primeiros com primeiro nome e inicial do sobrenome, mais a posição do próprio
    convidado; telão fica para depois;
  - a recompensa é um texto livre do organizador mostrado junto ao ranking, e a entrega é fora do app;
  - o organizador vê nome e pontos de todos e o telefone só dos três primeiros;
  - o recurso vale para todo evento, ligado por padrão em evento novo e desligado nos que já existem;
  - desafios ativos só entre o início e o fim do evento; depois disso, o ranking fica congelado e visível até
    o acesso expirar;
  - 10 desafios padrão de casamento, editáveis.
- **Mercado:** 1 de 5 produtos verificados oferece desafios com pontos e ranking (Photogala), e só nos planos
  pagos de cima (Premium, 69 €, e Deluxe, 119 €). Dois apps anunciam o recurso em loja, mas não foram
  verificados. Nenhum produto brasileiro do painel tem o recurso. É diferencial, não paridade, e por isso o
  `value` é médio até haver dado de uso. Nota: [`research/guest-gamification.md`](../../../specs/research/guest-gamification.md),
  com as fontes https://photogala.net/ e https://www.casamentos.com.br/album-casamento-wedshoots.
- **Uso/negócio:** efeito esperado em mais fotos por convidado. Não achei número publicado por concorrente.
  A medida vem dos sinais de pronto.

## Proposta — corte de MVP

> **Entregue em 2026-12-11** pela PR #19 (merge `b628f06`, `CI ok` verde). Conferido na `main` `fa0d3ed` em
> 2026-12-15: migration `20261210185029_challenges`, use cases em `useCases/challenge/` registrados em
> `challenge.module.ts`, desafios padrão em `challenge.consts.ts:14`, flag ligada por padrão em evento novo
> (`createEvent.service.ts:51`), telefone só no pódio do organizador
> (`getOrganizerChallengeRanking.service.ts:64,97`).
>
> **Deriva, com a spec atrás do produto:** as PRs #20, #21 e #23 (2026-12-11 a 2026-12-15) mudaram o
> recurso depois da entrega, todas mergeadas pelo usuário. A PR #20 criou o modo de desafios
> (`event.challenge_mode`, migration `20261211200000_event_challenge_mode_column`): evento novo usa `list`, uma
> lista com os próximos cinco desafios para marcar, e evento antigo mantém `draw`, um desafio por vez, como o
> corte abaixo descreve. A PR #23 passou a pedir o prêmio no onboarding, ligado por um switch que começa
> desligado (`66e7842`, `212f78e`).

- [x] O organizador liga ou desliga "Desafios e ranking" no cadastro do evento (no onboarding e no
      formulário) e na edição. Evento novo nasce com o recurso ligado.
- [x] Ao ligar pela primeira vez, o evento recebe os 10 desafios padrão. Numa tela do menu do evento, o
      organizador edita, cria e remove desafios e escreve o texto do prêmio.
- [x] Durante o evento, o convidado vê um desafio por vez na tela de envio. Para participar, ele se
      identifica (fluxo da [`guest-identity`](../guest-identity/spec.md)).
- [x] O convidado envia a foto do desafio, ganha 1 ponto, e aparece o próximo. Ele pode pular o desafio, que
      volta no fim da fila.
- [x] O convidado abre o ranking na mesma interface: os 10 primeiros e a própria posição, com o texto do
      prêmio.
- [x] Quando o organizador oculta a foto de um desafio, o ponto daquele desafio cai e o desafio volta para a
      fila do convidado.
- [x] O organizador vê o ranking completo no painel, com o telefone dos três primeiros, e pode desclassificar
      um convidado.
- [x] Depois do fim do evento, o convidado não recebe mais desafios e vê o ranking final até o acesso
      expirar.

### Regras de negócio

- **Janela:** desafio só pode ser cumprido entre `startAt` e `endAt` do evento. Antes do início, o convidado
  não vê desafio; depois do fim, vê o ranking congelado até o `availableUntil`.
- **Pontos:** 1 por desafio cumprido. A primeira foto válida de cada desafio conta; outras fotos do mesmo
  desafio entram na galeria sem ponto.
- **Desempate:** com pontos iguais, fica na frente quem chegou primeiro àquela pontuação.
- **Ocultar desfaz:** foto de desafio oculta pelo organizador deixa de contar. Se ele voltar a exibir a foto,
  o ponto volta, desde que o convidado não tenha cumprido o mesmo desafio com outra foto nesse meio tempo.
- **Apagar desfaz:** foto de desafio apagada também deixa de contar.
- **Ordem:** aleatória e própria de cada convidado, sorteada quando ele entra nos desafios. Desafio criado
  depois entra no fim da fila de quem já participa. Desafio removido some da fila e o ponto dele deixa de
  contar.
- **Pular:** sem limite; o pulado vai para o fim da fila.
- **Ranking público:** 10 primeiros, primeiro nome e inicial do sobrenome, pontos, e a posição do convidado
  que está olhando. Nunca o telefone. Desclassificados ficam fora.
- **Painel:** o organizador vê todos os participantes com nome e pontos, e o telefone só dos três primeiros
  colocados, até o telefone ser anonimizado.
- **Flag:** disponível para todo evento, sem depender de plano. Ligada por padrão em evento criado depois
  da entrega; desligada em todo evento que já existe em produção. Desligar a flag no meio do evento esconde
  desafios e ranking do convidado sem apagar pontos.
- **Quem não participa:** continua enviando foto anônima. A foto anônima não conta para nenhum desafio.
- **Desafios padrão (casamento):** tire uma foto comendo um brigadeiro; com alguém que você não conhece;
  da noiva; dançando na pista; brindando com os noivos; uma selfie com os padrinhos; da mesa do bolo; com
  a pessoa mais velha da festa; da sua decoração favorita; do noivo.
- **Recompensa:** texto livre do organizador, opcional, exibido junto ao ranking. O Qinstante não entrega
  nem registra prêmio.

### Fora do corte

- Ranking no telão (`apresentar`). Decisão do usuário: evolução.
- Prêmio cadastrado por posição, pontos com peso por desafio, bônus por velocidade.
- Desafios por tipo de evento (aniversário, 15 anos). O padrão é de casamento, e o organizador edita.
- Gamificação como recurso de um plano superior. Exige planos com recursos, que o produto não tem.
- Reordenar desafios. A ordem é sorteada por convidado, então a ordem do organizador não chega ao convidado.
- Desafios por mesa ou por equipe, e conquistas ou medalhas.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | flag por evento; desafios por evento com os 10 padrão; fila sorteada e pulos por convidado; cumprimento ligado ao envio de foto; pontuação que reage a ocultar e apagar; ranking público e ranking do organizador; checagem da janela `startAt`–`endAt` |
| `apps/web` | `(painel)`: flag no onboarding e no `EventForm`, tela de desafios e prêmio no menu do evento, ranking com desclassificação. `(event)`: card do desafio atual na tela de envio, pular, ranking. A prévia do convidado no onboarding pode mostrar o card |
| Contrato API ↔ Web | o evento ganha a flag e o texto do prêmio; rotas novas de desafios (organizador), desafio atual e pular (convidado), ranking (convidado e organizador); o envio de foto aceita o desafio |
| Infra/env | sem serviço novo. Migration aditiva em produção: a flag nasce desligada para os eventos que já existem. Carga nova no Postgres com o ranking consultado durante a festa |

## Riscos e trade-offs

- **Ranking consultado durante a festa.** Centenas de celulares abrindo o ranking ao mesmo tempo, em rede
  ruim. A atualização tem de ser leve: atualizar quando o convidado abre o ranking ou envia foto, sem polling
  curto. O `/analyze` decide o intervalo e se o ranking pode ser calculado com cache.
- **Peso na frente do convidado.** Card de desafio, ranking e identificação somam JS na tela de envio. O
  ranking pode carregar só quando aberto.
- **`startAt` não é validado hoje.** O convidado já envia foto antes da festa. Esta spec valida o início só
  para desafios; o envio comum continua como está.
- **`GET /memory` sem guard.** Fotos de desafio ocultas pelo organizador continuam saindo nessa rota até
  [`event-memory-ownership-checks`](../event-memory-ownership-checks/spec.md) entrar. Por isso a cadeia de
  dependência passa por ela.
- **Sem limite de requisições.** Pular e enviar sem limite permite inflar a fila ou o banco. O mecanismo de
  limite da [`guest-identity`](../guest-identity/spec.md) cobre a reentrada; o envio de foto continua sem limite
  (registrado em [`magic-link-rate-limit`](../../../specs/magic-link-rate-limit.md), fora do corte de lá).
- **Trapaça.** Foto que não cumpre o desafio conta até o organizador ocultar. Os noivos não moderam durante a
  festa, então o ranking pode ter pontos indevidos até alguém olhar. A desclassificação e o ocultar cobrem o
  caso extremo.
- **Desafio "da noiva" e "do noivo"** não servem para todo evento. O organizador edita; o padrão é de
  casamento por decisão do usuário.
- **Telefone dos três primeiros no painel.** É o único dado pessoal que o organizador recebe. O aceite da
  [`guest-identity`](../guest-identity/spec.md) informa isso. Sem página de política de privacidade no site (ver
  aquela spec).
- **Bucket S3 de dev.** Sem ele, o `/test` não consegue enviar a foto que cumpre o desafio sem gravar no
  bucket de produção (achado no [`BACKLOG.md`](../../../specs/BACKLOG.md#infra-local-testes-e-processo)).
- **Valor incerto.** Só 1 de 5 concorrentes verificados tem o recurso, e nenhum publica efeito em número de
  fotos. Medir antes de investir no telão.

## Sinais de pronto

- Evento novo nasce com desafios e ranking ligados e com os 10 desafios padrão; evento antigo continua
  desligado.
- O organizador edita, cria e remove desafios e escreve o prêmio numa tela do menu do evento.
- Durante o evento, o convidado identificado vê um desafio, envia a foto, ganha 1 ponto e vê o próximo; dois
  convidados recebem os desafios em ordens diferentes.
- Pular leva o desafio para o fim da fila.
- O ranking mostra os 10 primeiros com primeiro nome e inicial, a posição do convidado e o prêmio; o empate
  favorece quem chegou antes.
- Ocultar a foto de um desafio tira o ponto; o convidado desclassificado some do ranking.
- O organizador vê o telefone só dos três primeiros.
- Antes do início e depois do fim, o convidado não recebe desafio; depois do fim, vê o ranking final.
- Tudo funciona no celular, em claro e escuro.
- **Métrica proposta (a confirmar):** em eventos com o recurso ligado, a média de fotos por convidado que
  envia foto é maior que nos eventos sem o recurso, e pelo menos 30% dos convidados que enviam foto entram
  nos desafios.

## Perguntas em aberto

- A métrica de sucesso acima vale? Ela não foi perguntada na entrevista. — **recomendação:** confirmar como
  está e medir nos primeiros eventos com o recurso, antes de priorizar o telão.
- Quem não quer participar continua enviando foto anônima, sem identificação. Isso foi suposição da
  análise, não pergunta da entrevista. — **recomendação:** confirmar. Obrigar identificação para enviar foto
  derruba o envio, que é a ação principal do convidado.
- Com que frequência o ranking se atualiza na tela do convidado? — **recomendação:** ao abrir o ranking e
  depois de cada envio, sem polling automático. O `/analyze` mede o custo.
- O organizador pode reordenar ou fixar um desafio como primeiro para todos? — **recomendação:** não no MVP;
  a ordem aleatória foi escolha do usuário.
- O que acontece com os pontos se o organizador desligar a flag e ligar de novo? — **recomendação:** os
  pontos ficam; desligar só esconde.
