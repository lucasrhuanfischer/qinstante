# Critérios de Aceite (Checklist)

Feature `guest-photo-likes`: curtidas nas fotos da galeria do convidado. O status de cada item, com o meio de
verificação, está em [`report.md`](report.md).

- [ ] **Curtida pelo convidado identificado**
  O convidado identificado curte uma foto visível de outro convidado ou uma foto anônima, e a contagem sobe 1 na
  hora, com o coração vermelho. Ao descurtir, a contagem volta e o coração fica vazio. Curtir duas vezes seguidas
  (dois toques rápidos no botão, toque duplo, requisições simultâneas) conta uma vez só, no contador e na tabela de
  curtidas. Recarregar a página mantém o estado. `PUT` e `DELETE /v1/memory/:id/like` respondem 200 com
  `{ id, likeCount, likedByMe }`, e repetir a mesma chamada não altera o número.

- [ ] **Curtida pendente depois da identificação**
  O convidado anônimo que toca no coração vê o modal com o título "Entre para curtir", por cima da foto aberta.
  Ao concluir a identificação com telefone novo ("Participar") ou já cadastrado ("Que bom te ver de novo", botão
  "Entrar"), a foto fica curtida sem novo toque e a contagem sobe 1. Fechar o modal (X ou `Esc`) sem se
  identificar descarta a curtida pendente e mantém a foto aberta. Se a foto pendente for do próprio convidado
  (quem volta por outro celular), a API responde 400, a curtida volta atrás e o alerta mostra "Você não pode
  curtir a sua própria foto".

- [ ] **Foto própria**
  Na foto que o convidado enviou já identificado, ele vê a contagem com o coração desabilitado
  (`aria-label` "Você não pode curtir a sua própria foto") e, com zero curtidas, o texto "Nenhuma curtida ainda".
  O toque duplo não faz nada. Chamado direto, `PUT /v1/memory/:id/like` responde 400 com a mesma mensagem. Foto
  enviada de forma anônima, sem `guestId`, pode ser curtida por qualquer convidado identificado.

- [ ] **Contagem visível para todos**
  Convidado anônimo e identificado veem a pílula no canto inferior direito do tile só quando a foto tem 1 curtida
  ou mais; foto com zero curtidas não mostra pílula. Na foto aberta, o texto é "1 curtida", "N curtidas" ou "Seja
  o primeiro a curtir". O coração da pílula fica vermelho só para quem curtiu aquela foto; para os demais, fica
  branco.

- [ ] **Chip "Mais curtidas"**
  O chip aparece só com as curtidas ligadas, na ordem Todas, Mais curtidas, Desafios, Minhas. Ordena por curtidas
  e, no empate, pela foto mais recente, sem fotos ocultas, e não repete foto ao paginar. Enquanto o convidado
  está no chip, a lista não é recarregada: a ordem e os números dos outros convidados ficam congelados, e as
  curtidas dele aparecem na hora. Ao trocar de chip e voltar, a ordem nova aparece.

- [ ] **Recarregamento no chip Todas**
  No chip Todas, a lista é recarregada a cada minuto e a contagem das fotos se atualiza sem ação do convidado.

- [ ] **Desfazer só a curtida que falhou**
  Se uma curtida falhar (rede caiu, erro da API), só a foto que falhou volta ao estado anterior, com o alerta de
  erro. Uma curtida em outra foto, feita antes e ainda em voo ou já confirmada, continua valendo na tela e no
  banco.

- [ ] **Toque duplo**
  Na foto aberta, dois toques em até 300 ms e a até 30 px de distância curtem a foto e mostram o coração grande
  animado. Toque simples não curte; dois toques afastados no tempo ou na distância também não. Toque duplo em
  foto já curtida não descurte. Toques no botão "Baixar" da Polaroid não contam como curtida.

- [ ] **Identificação até o fim do acesso**
  Depois do `endAt` e antes do `availableUntil`, um convidado que nunca se identificou consegue se identificar
  (`POST /v1/event-guest/identify` 201, `lookup` 200) e curtir (`PUT .../like` 200). Depois do `availableUntil`,
  o token do convidado é recusado com 401. Nenhum desafio reabre (403 depois do fim) e o envio de foto continua
  bloqueado.

- [ ] **Foto oculta**
  Foto oculta pelo organizador some da galeria do convidado, inclusive do chip "Mais curtidas", e curtir responde
  404 "Foto não encontrada". Ocultar e mostrar de novo, pela foto aberta ou pela edição em lote
  (`PUT /v1/memory/bulk`), preserva o `like_count`, inclusive uma curtida gravada entre a leitura e a escrita da
  edição.

- [ ] **Painel do organizador**
  O organizador vê a pílula em cada tile (inclusive em foto oculta), alterna "Mais recentes" e "Mais curtidas" e
  vê na foto aberta o texto só de leitura "N curtidas" com um coração estático. Não existe botão de curtir para
  ele, e o token de organizador recebe 401 nas rotas de curtir e descurtir.

- [ ] **Baixar mais curtidas**
  O botão "Baixar mais curtidas" (só ícone no celular, ícone e texto no desktop) baixa `mais-curtidas.zip` com até
  25 fotos visíveis e com 1 curtida ou mais, numeradas `01_`, `02_`… pela ordem de curtidas e, no empate, pela
  mais recente. Sem fotos curtidas, o botão fica desabilitado com a dica "Ainda não há fotos curtidas". Chamada
  direto, a API responde 400 com a mesma mensagem; outro organizador recebe 404 "Evento não encontrado"; admin
  baixa de qualquer evento; sem token ou com token de convidado, 401.

- [ ] **Flag de curtidas no evento**
  Evento criado sem o campo nasce com curtidas ligadas; evento antigo, criado antes da migration, fica com elas
  desligadas (`DEFAULT false`). O switch "Curtidas" aparece só na edição (e no cadastro antigo de admin), nunca no
  onboarding de criação. Desligado, o formulário explica "Desligado: ninguém vê curtidas, nem você no painel. As
  curtidas já feitas voltam se você religar."; somem coração, pílula, chip, alternância e botão de download nas
  duas frentes; a API responde 400 "As curtidas estão desativadas neste evento" ao curtir, descurtir e baixar.
  Religada, as curtidas antigas voltam com os mesmos números.

- [ ] **Isolamento entre eventos e dados pessoais**
  Convidado de outro evento recebe 404 ao curtir ou descurtir, e nada é gravado. A listagem nunca expõe o
  `guestId` do autor nem quem curtiu; `likedByMe` e `isMine` dizem respeito só à sessão e saem `false` para o
  convidado anônimo e para o organizador.

- [ ] **Estados de carregamento, vazio e erro**
  Ao trocar de chip, o cabeçalho mostra "Carregando fotos…" até a lista chegar. O chip "Minhas" sem fotos mostra
  "Você ainda não enviou fotos". Em falha de rede ao curtir, o alerta mostra "Não foi possível conectar ao
  servidor. Verifique sua conexão e tente novamente.".

- [ ] **Tema, celular e movimento**
  Pílula, barra de curtida, coração grande, chip, modal "Entre para curtir", alternância do painel, botão de
  download e switch funcionam no claro e no escuro, em 375 px e no desktop; o tema escolhido persiste depois de
  recarregar. Com `prefers-reduced-motion: reduce`, o pulo do botão e o coração grande não animam (o coração
  grande fica invisível).

- [ ] **Telão**
  A tela `apresentar` continua sem contagem nem coração.
