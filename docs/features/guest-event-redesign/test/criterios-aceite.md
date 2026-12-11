# Critérios de Aceite (Checklist)

Marcados com `[x]` os critérios que passaram no `/test` de 2026-12-11; `[ ]` os que falharam ou ficaram
sem medição. O status item a item, com o meio de verificação, está em `test/report.md`.

- [x] **Topo com logo centralizada e ícone de tema**
  Nas duas telas do convidado, a barra do topo mostra "Qinstante" no centro e, à direita, só o ícone de
  lua/sol, sem o botão circular dourado de antes. Tocar no ícone troca o tema e o ícone, o tema escolhido
  continua depois de recarregar, e o botão tem rótulo acessível "Alternar tema" e área de toque de 44 px. As
  outras telas que usam o `ThemeToggleButton` (home, painel, onboarding) continuam iguais.

- [x] **Capa em largura total com nome e data**
  No início, a foto do evento ocupa toda a largura (240 px de altura no celular), com o nome e a data por
  cima, sobre um gradiente escuro que mantém o texto legível em foto clara. Evento sem foto mostra o degradê
  champagne no mesmo lugar, com nome e data. A imagem sai pelo `next/image` com `sizes`, e no celular a
  largura pedida corresponde a 100vw.

- [x] **Descrição abaixo da capa**
  A descrição do evento aparece logo abaixo da capa. Evento sem descrição não deixa espaço vazio.

- [x] **Cartão de posição para convidado identificado**
  Com desafios ligados e convidado identificado, aparece o cartão "Você está em Nº lugar" com os pontos e,
  fora do pódio com pódio completo, "faltam N para o pódio" (singular "falta 1"), onde N é pontos do 3º menos
  os do convidado mais um. No pódio, o cartão diz a posição e "no pódio". Sem pontos, diz "Você ainda não
  pontuou" e, com pódio completo, "Faltam N para o pódio"; com pódio incompleto, "Cumpra um desafio para
  entrar no ranking". Desclassificado vê "Ranking da festa" sem posição. Tocar no cartão abre a folha.

- [x] **Cartão "Participar" para convidado anônimo**
  Com desafios ligados e sem identificação, aparece o cartão escuro com "Desafios valendo prêmio" (com
  prêmio) ou "Desafios da festa" (sem prêmio) e o botão "Participar", que abre o formulário de nome e
  telefone. Depois de se identificar, o cartão some e entram o cartão de posição e o do desafio, sem
  recarregar a página.

- [x] **Desafios desligados escondem tudo do jogo**
  Com `challengesEnabled = false`, o início não mostra cartão de posição, cartão de desafio nem
  "Participar"; a galeria não mostra o filtro "Desafios", o chip do ranking nem o selo de troféu, mesmo em
  foto que tem `challengeId`. Capa, descrição, dock e os filtros "Todas"/"Minhas" funcionam.

- [x] **Cartão compacto do desafio preserva os estados**
  O cartão mostra "DESAFIO X DE Y" com progresso, o texto do desafio, "Fotografar desafio" e "Pular". Antes
  do início aparece "Os desafios começam em …"; depois do fim, o cartão some. Com mais de 12 desafios, o
  progresso vira barra contínua.

- [x] **"Pular" não pula dois desafios**
  Dois toques rápidos em "Pular", cinco toques seguidos ou um toque menos de 500 ms depois da troca de
  desafio resultam em no máximo um pulo.

- [x] **Só "Fotografar desafio" leva o desafio**
  A foto tirada por "Fotografar desafio" abre a prévia com "Foto do desafio: …" e é enviada com
  `challengeId`. "Tirar foto" e "Da galeria", inclusive logo depois de cancelar uma foto de desafio, abrem a
  prévia sem desafio e enviam sem `challengeId`.

- [ ] **Barra inferior fixa nas duas telas**
  O dock fica sempre visível no rodapé, acima da área segura do iPhone, com "Tirar foto" no centro em
  destaque, "Ver fotos" (no início) ou "Início" (na galeria) à esquerda e "Da galeria" à direita, e os
  links navegam sem recarregar. Com a prévia aberta ou durante o envio, os botões de foto ficam
  desabilitados. Dois toques em "Tirar foto" enquanto a câmera abre não acionam a câmera duas vezes. O
  conteúdo tem espaço no fim, e a última linha de fotos não fica atrás do dock.

- [ ] **Enviar pela galeria**
  "Tirar foto" e "Da galeria" funcionam também na galeria: a prévia abre ali, o envio mostra "Memória salva
  com sucesso" e a foto aparece na grade sem recarregar a página.

- [x] **Dock depois do fim do evento**
  A partir do dia seguinte ao fim do evento, o dock não aparece e o início redireciona para a galeria. Envio
  direto à API depois do `endAt` responde 403 "Esse recurso só pode ser acessado enquanto o evento estiver
  em andamento".

- [x] **Cabeçalho compacto da galeria sem contagem de convidados**
  A galeria mostra miniatura da capa (ou degradê), nome do evento e o total de fotos do filtro atual ("59
  fotos", "53 fotos de desafio", "3 fotos suas", "1 foto sua"). Com desafios ligados, o chip mostra a
  posição ("12º") para identificado com posição e "Ranking" para os outros, e abre a folha. Em nenhum lugar
  aparece quantos convidados ou participantes o evento tem.

- [x] **Filtros da galeria**
  "Todas" lista todas as fotos visíveis; "Desafios" só as fotos tiradas para um desafio; "Minhas" só as do
  convidado do token. Trocar de filtro não recarrega a página e mostra esqueleto e "Carregando fotos…"
  enquanto busca. "Minhas" só aparece para identificado; "Desafios" só com desafios ligados; com um filtro
  só, a linha some. Fotos ocultas pelo organizador não aparecem em nenhum filtro.

- [x] **Filtro "Minhas" não aceita outro convidado**
  `GET /v1/memory?eventId=<evento>&mine=true&guestId=<outro convidado>` com o `event-token` do convidado A
  devolve só as fotos de A. Fotos anônimas não aparecem em "Minhas". Convidado sem identificação que pede
  `mine=true` recebe 400 com `Identifique-se para ver as suas fotos`.

- [x] **Selo de troféu**
  Fotos com `challengeId` mostram um selo de troféu no canto inferior esquerdo, com rótulo acessível "Foto
  de desafio". Fotos sem desafio não têm selo. Com desafios desligados, nenhum selo aparece.

- [ ] **Estados vazios e rolagem infinita da galeria**
  Sem fotos, "Todas" mostra "Nenhuma foto ainda"; "Desafios" sem fotos de desafio mostra "Nenhuma foto de
  desafio ainda"; "Minhas" sem envio mostra "Você ainda não enviou fotos". A rolagem infinita carrega a
  próxima página no fim da grade em qualquer altura de tela de celular.

- [ ] **Folha do ranking**
  O ranking abre numa folha que sobe de baixo, com véu escuro, e fecha no X, no toque no véu e no Esc,
  travando a rolagem da página enquanto aberta. Ao abrir, o foco vai para o botão de fechar; ao fechar,
  volta para quem abriu. Mostra "Ranking" (ou "Ranking final" depois do fim), "Atualizado às HH:mm", o botão
  de atualizar, o prêmio (se houver), o pódio na ordem 2º-1º-3º com iniciais, nome e pontos, e a lista do 4º
  ao 10º. Com 1 ou 2 pontuando, o pódio mostra só esses; sem ninguém, "Ninguém pontuou ainda. Seja o
  primeiro!". A folha só é baixada no primeiro toque e não há atualização automática.

- [x] **Linha fixa do convidado na folha**
  Identificado vê no rodapé da folha "Você · <nome público>", a posição e os pontos, e "faltam N para o
  pódio" quando está fora do pódio e o pódio está completo. No pódio, a linha diz a posição sem essa frase.
  Anônimo vê "Toque em Participar na tela inicial para entrar no ranking."; desclassificado não vê linha
  fixa.

- [x] **"Faltam N" calculado pela API**
  `GET /v1/challenge/ranking` devolve `me.pointsToPodium` = pontos do 3º − pontos do convidado + 1 quando
  ele está fora do pódio (inclusive sem pontos) e há pelo menos 3 pontuando; `null` no pódio e com menos de
  3 pontuando. Empatado em pontos com o 3º, mas atrás no desempate, recebe 1.

- [x] **"Convidados identificados" no painel**
  Na página de fotos do evento, o dono e o admin veem "N Convidados identificados" ao lado do total de
  fotos. O número conta todos os convidados identificados, inclusive desclassificados, e não conta os
  apagados. Carregando, aparece "–". Em 375 px a linha quebra sem estourar a largura.

- [x] **Contagem protegida na API**
  `GET /v1/event/:eventId/guest-count` responde 200 `{ identified: N }` para o dono e para o admin, 404
  `Evento não encontrado` para outro organizador ou evento inexistente, e 401 para quem manda só o
  `event-token` ou nada. Nenhuma resposta das rotas do convidado traz número de convidados.

- [x] **Tema claro e escuro, celular e desktop**
  Todas as superfícies novas (topo, capa, cartões, dock, cabeçalho da galeria, filtros, selo, folha, número
  no painel) ficam legíveis nos dois temas. Em 375 px o convidado identificado vê capa, descrição, posição e
  desafio sem rolar; no desktop o conteúdo fica centralizado (768 px) e o dock não se estica (448 px).

- [x] **Fidelidade aos protótipos aprovados**
  Em 375 px, claro e escuro, início, galeria e folha do ranking seguem os protótipos de `mockups/` em
  estrutura, hierarquia, cores e espaçamento, sem os textos de contagem de convidados e de participantes que
  os protótipos tinham.
