---
id: guest-photo-likes
title: Curtidas nas fotos da galeria do convidado
status: in-progress
value: médio
effort: M
audience: convidado
area: [apps/api, apps/web]
source: user
depends_on: [guest-identity]
contends_on: [apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestIdentityForm/index.tsx, apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(components)/MemoryModal/index.tsx, apps/api/src/module/event/repositories/implementations/memory.repository.ts]
feature: guest-photo-likes
created: 2026-12-15
updated: 2026-12-15
---

# Curtidas nas fotos da galeria do convidado

## Problema

Num casamento, a galeria coletiva passa de centenas de fotos e hoje só tem uma ordem, a da mais recente.
As boas fotos se perdem no meio das repetidas e das tremidas, e o convidado tem pouco motivo para voltar à
galeria depois de enviar a sua. Para o organizador, separar as melhores depois da festa é trabalho manual,
foto por foto.

Os desafios e o ranking resolvem outra coisa: dão o que fazer durante a festa, e há organizador que não quer
competição entre os convidados. A curtida dá um sinal social independente do jogo. O convidado aponta as
fotos de que gostou, a galeria passa a mostrar as mais curtidas primeiro e o organizador baixa esse recorte
com um toque.

## O que já existe no repo

- `apps/api/prisma/schema/memory.prisma:5`: `memory.guestId` guarda o convidado identificado que enviou a
  foto, e é com ele que a API reconhece a "foto própria". `hidden` (`:11`) marca foto oculta. Os índices
  cobrem só `eventId` e `createdAt` (`:23-24`). Não há registro de curtida nem contador.
- `apps/api/src/module/event/useCases/memory/listMemories/listMemories.service.ts:22-32`: para o convidado,
  a listagem força `hidden: false`. O `guestId` vem da sessão (`listMemories.controller.ts:33`), então dá
  para devolver "curti" e "é minha" sem rota nova de leitura.
- `apps/api/src/module/event/repositories/implementations/memory.repository.ts:51-80`: `listWithFiles`
  pagina por offset (`skip`/`take`) e só aceita ordenar por campo escalar de `memory` (`:67`). Não existe
  ordenação por algo calculado.
- `apps/api/src/module/event/dto/memory.dto.ts` e `mappers/memory.mapper.ts:55-70`: o `MemoryDTO` não expõe
  `guestId`. Hoje a Web não tem como saber se a foto aberta é do convidado logado.
- `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.service.ts:25`: o download
  já tem teto de 25 fotos por pedido (`MAX_MEMORY_IDS_TO_DOWNLOAD`), com erro em pt-BR acima disso
  (`downloadMemories.error.ts:4`). Recebe uma lista de ids (`dto/downloadMemories.dto.ts:6`) e monta um zip
  chamado `memories.zip` (`:159`), em que cada arquivo leva o id da memória como prefixo (`:139`). Para o
  organizador, não filtra foto oculta (`memory.repository.ts:82-89`, `downloadMemories.service.ts:95-101`).
- `apps/api/src/module/event/useCases/eventGuest/identifyEventGuest/identifyEventGuest.service.ts:57`: o
  token do convidado identificado expira no `availableUntil` do evento. Uma rota protegida só pelo
  `JwtEventAuthGuard`, sem o `EventEndAtGuard`, já vale até o fim do acesso.
- `apps/api/prisma/schema/event.prisma:15` e `createEvent.service.ts:51`: a flag de desafios tem default
  `false` no banco e é gravada `true` pela API em evento novo, com `coalesce` na edição
  (`updateEvent.service.ts:119`). A flag das curtidas segue o mesmo padrão: eventos antigos ficam desligados
  e os novos nascem ligados.
- `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventForm/index.tsx:34,85`: o
  formulário de edição já tem o switch dos desafios, e o das curtidas entra ao lado. O formulário de edição
  reenvia o evento inteiro (`editar/page.tsx:28-42`). O mesmo `EventForm` aparece no cadastro antigo, só para
  admin (`NewEventButtons/index.tsx:17-24`). O onboarding `criar-evento` não usa esse formulário.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GalleryFilters/index.tsx:6,16-20`: chips
  `Todas`, `Desafios` e `Minhas`, cada um condicionado a flag ou identidade. "Mais curtidas" entra no mesmo
  padrão.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestPhotoGrid/index.tsx:99-107`: o selo de
  desafio fica no canto inferior esquerdo do tile, o que deixa o canto oposto livre para a contagem.
- `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestIdentityForm/index.tsx`: o modal de
  identificação dos desafios. O título é fixo, "Participar" (`:112`). O consentimento fala em ranking
  (`:154`). No sucesso, o modal só fecha (`:98`).
- `apps/web/src/shared/context/EventContext.tsx:37,51`: o `guestId` do token já está disponível para a frente
  do convidado.
- `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(components)/ActionBar/index.tsx:45-123`:
  a barra de ações do painel (apagar, baixar, ocultar, telão), onde entra o botão de baixar as mais
  curtidas.
- **Lacuna:** não há registro de curtida, contagem nem ordenação por popularidade. A identificação só aparece
  com os desafios ligados. O painel não tem controle de ordenação nem download por critério.

## Evidência

- **Relato do usuário** (`source: user`): o usuário quer aproveitar o login do convidado, criado para o
  ranking, para ter curtidas nas fotos, com a galeria mostrando e ordenando as mais curtidas, e quer que
  funcione também para quem não quer ranking. Na entrevista de 2026-12-15 ele fechou: o mesmo modal de login
  para curtir e para os desafios; chip "Mais curtidas"; contagem visível para todos, inspirada no Instagram;
  curtidas ligadas por padrão, com desligamento só na edição do evento; o convidado não curte a própria
  foto; o organizador baixa as mais curtidas pelo painel, limitado a cerca de 25 fotos.
- **Mercado**: nota [`research/guest-gamification.md`](research/guest-gamification.md) (coletada em
  2026-12-10, válida até 2027-06-10). O WedShoots, do Casamentos.com.br, tem curtidas e comentários no álbum,
  sem jogo (https://www.casamentos.com.br/album-casamento-wedshoots). Nos outros quatro produtos verificados
  na nota (Photogala, POV, Kululu, GuestPix), a página não cita curtida. É 1 de 5, e por isso o `value` é
  médio: a justificativa principal é o pedido do usuário, não a paridade com o mercado.
- **Provedor/lei**: a mesma nota cobre a LGPD do telefone do convidado. O consentimento precisa de finalidade
  determinada (art. 8º, §4º), e o texto atual cita só o ranking. Esta spec troca o texto por um genérico de
  identificação na festa (ver Regras de negócio).
- **Uso/negócio**: não há dado medido. O efeito esperado é indireto: mais convidados identificados (o que
  alimenta os desafios, quando ligados) e mais retorno à galeria durante e depois da festa. A spec não
  promete efeito em receita.
- **A pesquisar:** prevalência de curtidas em mais concorrentes, se for preciso um número melhor que 1 de 5.

## Proposta — corte de MVP

- [ ] O convidado identificado curte e descurte qualquer foto visível do evento, menos as próprias, pelo
      botão de coração ou com toque duplo na foto aberta.
- [ ] O convidado não identificado que toca no coração vê o mesmo modal de identificação dos desafios, com
      título próprio para a curtida. Ao terminar, a curtida que ele tentou é aplicada sem novo toque.
- [ ] Todo convidado, identificado ou não, vê a contagem de curtidas nas fotos da galeria e na foto aberta.
- [ ] Chip "Mais curtidas" na galeria do convidado, que ordena por número de curtidas e depois pela mais
      recente.
- [ ] O organizador vê a contagem nas fotos do painel, alterna a ordem entre "Mais recentes" e "Mais
      curtidas" e baixa as mais curtidas num zip com um botão de ação.
- [ ] Switch "Curtidas" na edição do evento: ligado por padrão em evento novo, desligado nos eventos que já
      existem.

### Regras de negócio

**Quem curte e quando**

- Curtir exige convidado identificado (nome e telefone, o mesmo cadastro dos desafios). O organizador não
  curte.
- O convidado não curte a própria foto: a API recusa, e a Web mostra a contagem com o coração desabilitado
  para o dono. "Própria" é a foto enviada com o convidado já identificado. Foto anônima pode ser curtida por
  qualquer um, inclusive por quem a enviou antes de se identificar.
- Uma curtida por convidado por foto. Curtir uma foto já curtida e descurtir uma foto não curtida não mudam
  nada e não dão erro.
- Curtir vale até o fim do acesso do evento (`availableUntil`), e não para no fim da festa (`endAt`).
- A identificação também passa a valer até o `availableUntil`, para os dois usos: quem nunca se identificou
  consegue entrar no dia seguinte para curtir. Os desafios continuam encerrando no `endAt` pela janela
  própria; liberar o login não reabre desafio.
- O convidado desclassificado do ranking continua curtindo, e as curtidas dele contam.

**O que é contado e mostrado**

- Cada foto expõe o número de curtidas e se o convidado da sessão curtiu.
- Foto oculta ou apagada sai da contagem pública e do chip. As curtidas dela ficam guardadas: se o
  organizador voltar a mostrar a foto, a contagem volta.
- A identidade do convidado passa a existir quando os desafios **ou** as curtidas estão ligados. Com só as
  curtidas ligadas, não aparece o cartão "Participar" dos desafios: a entrada é o próprio coração.
- O texto do consentimento deixa de citar o ranking. Proposta: "Concordo que meu nome e telefone sejam
  usados para me identificar nesta festa e para contato pela plataforma." O título do modal muda conforme a
  origem (curtir ou desafios).

**Flag `likesEnabled`**

- Independente da flag de desafios. Ligada por padrão em evento novo; desligada nos eventos que já existem.
- Não aparece no onboarding de criação. O switch fica só na edição do evento.
- Desligada, some tudo nas duas frentes: coração, contagem, chip, ordenação e botão de download, no
  convidado e no painel. As curtidas ficam guardadas e voltam se o organizador religar.

**Interface do convidado (referência: Instagram)**

- No tile da grade, uma pílula translúcida com coração e número no canto inferior direito, só de leitura.
  Aparece só quando há pelo menos 1 curtida, com o coração em vermelho se o convidado curtiu.
- Na foto aberta, toque duplo curte e mostra um coração animado sobre a foto. O botão de coração tem um
  pulo curto ao curtir. Abaixo, o texto "12 curtidas", "1 curtida" ou "Seja o primeiro a curtir".
- A curtida aparece na hora (otimista) e volta atrás se a API recusar.
- Animações leves e desligadas quando o sistema pede menos movimento. Claro e escuro, pensado para celular.

**Ordem e atualização**

- "Mais curtidas" ordena por curtidas e, no empate, pela mais recente. A ordem é estável entre páginas.
- No chip "Todas", a contagem se atualiza no recarregamento periódico que a galeria já faz.
- No chip "Mais curtidas", a ordem e os números congelam enquanto o convidado rola, até ele trocar de chip
  ou reabrir a página. As curtidas que ele mesmo dá aparecem na hora.

**Download das mais curtidas (painel)**

- Botão de ação no painel de fotos do evento, só para o organizador (e admin).
- Baixa até 25 fotos visíveis com pelo menos 1 curtida, ordenadas por curtidas e depois pela mais recente.
  Com menos de 25 fotos curtidas, baixa só as que têm curtida.
- O zip se chama `mais-curtidas.zip`, e cada arquivo leva a posição como prefixo (`01_`, `02_`…).
- Sem nenhuma foto curtida, o botão fica desabilitado com a dica "Ainda não há fotos curtidas".
- Foto oculta não entra, mesmo o organizador vendo as ocultas no painel.

### Fora do corte

- Curtida especial dos noivos ou do organizador: pede regra de destaque própria.
- Fotos "em alta" no telão (`apresentar`): o telão segue sem curtidas.
- Curtida valendo ponto no ranking: mistura os dois recursos que o usuário quer independentes.
- Organizador ver quem curtiu: expõe o convidado sem necessidade no MVP.
- Avisar o dono da foto quando ela é curtida: não há canal de notificação para o convidado.
- Comentários nas fotos.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | Registro de curtida por (foto, convidado) com unicidade; curtir e descurtir idempotentes, recusando a foto própria e a flag desligada; contagem, "curti" e "é minha" na listagem de memórias; ordenação por curtidas com desempate pela mais recente; flag `likesEnabled` no evento (criação e edição); identificação liberada até o `availableUntil`; download das mais curtidas com o teto de 25 que já existe. |
| `apps/web` | Frente `(event)`: coração e contagem no tile e na foto aberta, chip "Mais curtidas", modal de identificação reaproveitado com título por origem e retomada da curtida, consentimento genérico, identidade visível com só as curtidas ligadas. Frente `(painel)`: contagem no tile, alternância "Mais recentes / Mais curtidas", botão de download, switch na edição do evento. |
| Contrato API ↔ Web | `MemoryDTO` ganha contagem, "curti" e "é minha"; parâmetro de ordenação por curtidas na listagem; rota(s) de curtir e descurtir com erros em pt-BR (foto própria, curtidas desligadas, foto não encontrada); `likesEnabled` no DTO do evento e nos payloads de criação e edição; rota ou parâmetro do download das mais curtidas. |
| Infra/env | Uma migration aditiva (tabela nova e coluna nova em `event`), aplicada no deploy. Sem variável de ambiente nova nem serviço pago, e sem custo de S3 a mais: as fotos já existem. O custo novo fica no Postgres, com uma escrita por toque no coração e a contagem lida em cada página da galeria, no pico da festa. |

## Riscos e trade-offs

- **Login bloqueado depois do fim da festa.** O `identify` usa o `EventEndAtGuard`
  (`identifyEventGuest.controller.ts:18`). Sem mudar isso, quem nunca se identificou não consegue curtir
  depois do `endAt`, contra a regra decidida. Liberar o login até o `availableUntil` muda também o caminho
  dos desafios. Os desafios se encerram pela janela própria, mas o `/test` precisa provar que nenhum desafio
  reabre.
- **A identidade hoje só aparece com os desafios ligados.** O cartão de entrada some com
  `!challengesEnabled` (`GuestChallenges/index.tsx:15`), decisão D16 da `guest-challenges-ranking`. A API de
  identificação não checa a flag, então a mudança é só da Web, mas desfaz parte daquela decisão.
- **O modal de identificação não avisa quem o abriu.** No sucesso, só fecha (`GuestIdentityForm/index.tsx:98`).
  Retomar a curtida pendente depende de o modal informar o resultado a quem o abriu, sem quebrar o uso dos
  desafios.
- **O modal da foto é o mesmo nas duas frentes.** A galeria do convidado importa o modal do painel
  (`fotos/page.tsx:8`). A curtida interativa tem de aparecer só para o convidado, e a contagem só de leitura
  no painel. Existe um segundo modal na frente do convidado
  (`(event)/(private)/evento/[slug]/(components)/MemoryModal/index.tsx`) que nada importa. Removê-lo fica a
  critério do `/analyze`.
- **O recarregamento periódico briga com a ordem estável.** A listagem refaz todas as páginas a cada minuto e
  ao voltar o foco para a janela (`useInfiniteMemoryQuery.ts:40-41`). Com paginação por offset e ordenação
  por curtidas, isso reordena a lista e pode repetir ou pular foto entre páginas. A mesma query alimenta o
  telão (`apresentar/page.tsx:18`), então a mudança não pode afetar a apresentação. A atualização otimista
  também não pode invalidar a lista inteira, ou a foto curtida pula de lugar.
- **A listagem não sabe de quem é a foto.** O `MemoryDTO` não expõe `guestId` (`memory.mapper.ts:55-70`).
  Devolver o id do convidado para todos exporia quem enviou cada foto. O DTO deve dizer só "é minha", em
  relação à sessão.
- **Ordenar por um valor calculado.** `listWithFiles` só ordena por campo escalar (`memory.repository.ts:67`).
  Como guardar e manter a contagem é decisão do `/analyze`, mas qualquer caminho tem de manter a contagem
  certa quando a foto é ocultada, apagada ou volta a aparecer.
- **Carga na festa.** Toque em coração é a ação mais barata e mais repetida da galeria, feita por muita gente
  ao mesmo tempo em rede ruim. A curtida precisa ser leve (uma requisição pequena, sem recarregar a página) e
  o toque duplo não pode gerar duas curtidas.
- **Consentimento.** Quem se identificou com o texto antigo concordou com "identificação no ranking". O texto
  novo é mais amplo e vale para os próximos cadastros. As curtidas não usam o telefone para nada além da
  identificação que já existe, e o telefone continua anonimizado quando o acesso expira
  (`eventGuest.repository.ts:61-67`). Esta spec não é parecer jurídico.
- **Popularidade expõe.** A contagem pública pode deixar foto sem curtida "esquecida" ou constranger quem
  aparece. Mitigação: a pílula só aparece com pelo menos 1 curtida, e o organizador pode ocultar a foto ou
  desligar as curtidas.
- **O download de 25 fotos pesa no servidor.** O zip é montado na API com compressão máxima
  (`downloadMemories.service.ts:123`). O teto de 25 já existe e foi mantido de propósito.

## Sinais de pronto

- Num evento novo, o convidado não identificado toca no coração, identifica-se no modal com o título de
  curtida e vê a foto curtida sem tocar de novo.
- O convidado identificado curte e descurte pelo botão e pelo toque duplo. A contagem muda na hora e
  sobrevive ao recarregar a página.
- Na própria foto, o convidado vê a contagem e o coração desabilitado, e a API recusa a curtida feita
  direto na rota.
- O chip "Mais curtidas" mostra as fotos por curtidas, com empate pela mais recente, sem repetir nem pular
  foto ao rolar e sem reordenar enquanto o convidado está no chip.
- Com os desafios desligados e as curtidas ligadas, o convidado curte normalmente e não vê nada de desafio
  nem de ranking.
- No dia seguinte à festa, dentro do acesso, um convidado que nunca se identificou consegue entrar e curtir.
  Nenhum desafio reabre.
- Uma foto ocultada sai do chip e da contagem. Mostrada de novo, volta com as curtidas que tinha.
- No painel, o organizador vê a contagem, alterna para "Mais curtidas" e baixa `mais-curtidas.zip` com até
  25 fotos numeradas por posição. Sem curtidas, o botão aparece desabilitado com a dica.
- Com a flag desligada na edição do evento, coração, contagem, chip, ordenação e botão somem nas duas
  frentes. Ao religar, as curtidas antigas voltam.
- Eventos criados antes desta entrega continuam sem curtidas até o organizador ligar.
- Tudo isso funciona no claro e no escuro, no celular, e as animações respeitam a preferência de menos
  movimento.
- Métrica, medida no banco nos primeiros eventos reais: porcentagem de fotos com pelo menos 1 curtida,
  curtidas por convidado identificado e quantos convidados se identificaram a partir do coração.

## Perguntas em aberto

- Nenhuma de produto. O `/analyze` decide como guardar e ordenar a contagem, como congelar a ordem no chip
  sem afetar o telão e se o modal sem uso da frente do convidado sai no mesmo PR.
