# Critérios de Aceite (Checklist)

Feature `guest-challenges-ranking`. O status de cada critério, com o meio de verificação, está em
[`report.md`](report.md).

- [ ] **Evento novo nasce com desafios ligados e dez desafios semeados**
  No `cadastrar` e no passo "Personalizar" do `criar-evento`, o switch "Desafios e ranking para os
  convidados" vem ligado. Criar o evento sem mexer nele envia `challengesEnabled=true` e grava dez desafios
  padrão na ordem da lista. Desligado na criação, o evento nasce com `challenges_enabled = false` e nenhum
  desafio. O `POST /v1/event` sem o campo também liga a flag.

- [ ] **Evento antigo continua desligado e liga pela edição**
  Evento anterior à migration tem `challenges_enabled = false` e o switch aparece desligado no `editar`.
  Ligar e salvar grava a flag e semeia os dez desafios. O prêmio não muda por essa rota: o `UpdateEventDTO`
  descarta `challengePrize`.

- [ ] **A semente roda só na primeira vez**
  Se o organizador apaga todos os desafios, desliga e liga de novo, o evento continua sem desafio ativo.
  Desafios removidos contam como "já semeado", então nada volta sozinho.

- [ ] **Onboarding mostra o switch, a prévia e a revisão**
  No `criar-evento`, o passo de personalização mostra o switch ligado. A prévia do celular exibe o cartão
  "Desafio: …" e ele some ao desligar. A revisão mostra "Desafios: Ligados" ou "Desligados".

- [ ] **Salvar a edição sem mexer preserva a flag e o prêmio**
  O formulário de edição reenvia o evento inteiro. Com o switch intocado, a flag fica como estava e o
  `challenge_prize` gravado não muda, mesmo que o corpo traga outro valor nesse campo.

- [ ] **Título do desafio tem de 3 a 120 caracteres, depois do trim**
  Criar ou renomear com 2 caracteres, 121 caracteres, só espaços ou "  ab  " responde 400 com
  "O desafio deve ter de 3 a 120 caracteres.". Exatamente 3 e 120 passam. Na Web o Yup bloqueia antes da
  requisição e mostra a mesma frase no selo de erro do campo, que abre ao toque.

- [ ] **Cada evento tem no máximo 50 desafios**
  O 51º `POST /v1/event/:eventId/challenge` responde 400 com "Cada evento pode ter no máximo 50 desafios.".
  Na Web o contador mostra "N de 50" e o botão "Adicionar desafio" fica desabilitado em 50.

- [ ] **Prêmio vazio vira nulo e tem teto de 280 caracteres**
  `prize` igual a `""`, `null`, só espaços ou ausente grava `null`. Com 280 caracteres passa; com 281
  responde 400 com "O prêmio pode ter no máximo 280 caracteres.". O prêmio salvo aparece no ranking do
  convidado e no do organizador.

- [ ] **Só o dono do evento ou o admin mexe nos desafios**
  Listar, criar, renomear, remover, salvar prêmio e ver o ranking do organizador respondem 404 "Evento não
  encontrado" para outro organizador e 200 para o admin. Sem token, 401. Renomear ou remover um desafio
  de outro evento pelo `:eventId` do próprio dono responde 404 "Desafio não encontrado".

- [ ] **O organizador chega à página Desafios pela navegação do painel**
  A página `/painel/eventos/:id/desafios` tem de estar acessível por um menu ou atalho em todos os lugares
  onde o evento aparece: o cartão "Próximo evento" da home, a lista "Outros eventos" e a tabela de
  `/painel/eventos`. O caso mais comum é o organizador com um único evento, que aparece só no cartão de
  destaque.

- [ ] **Convidado anônimo vê "Participar" só com a flag ligada**
  Com a flag ligada, o convidado sem identificação vê o convite "Participar" e não vê o cartão de desafio.
  Com a flag desligada, não vê nem o convite nem o cartão, e a galeria não mostra "Ver ranking". O
  `GET /v1/challenge/current` anônimo responde `identified: false` e `challenge: null`.

- [ ] **Convidado identificado recebe os desafios um por vez, em ordem própria**
  Depois de se identificar, o cartão mostra "Desafio N de M", o título, "Tirar a foto do desafio", "Pular"
  e "Ver ranking". Cada convidado recebe uma ordem sorteada diferente. Duas primeiras visitas em paralelo
  gravam uma linha por desafio na fila, sem duplicar.

- [ ] **Pular manda o desafio para o fim da fila**
  O desafio pulado volta depois de todos os outros. Pular com token anônimo responde 400 "Informe seu nome
  e telefone para participar dos desafios."; antes do início, 400 "Os desafios não estão disponíveis
  agora."; depois do fim, 403 do `EventEndAtGuard`; desafio de outro evento ou inexistente, 404.

- [ ] **Duplo clique em "Pular" dispara uma requisição e não pula o desafio seguinte**
  Dois cliques rápidos, ou dois toques com o celular respondendo rápido, devem resultar em um único
  `POST /v1/challenge/:id/skip`. O convidado nunca deve perder um desafio que nem chegou a ver na tela.

- [ ] **A foto tirada pelo cartão leva o desafio; a do botão principal não**
  "Tirar a foto do desafio" abre a prévia com "Foto do desafio: <título>" e o `FormData` do envio leva
  `challengeId`. Depois do sucesso aparece "Desafio cumprido! +1 ponto". Pelos botões principais, a prévia
  não mostra a linha e o envio não leva `challengeId` ("Memória salva com sucesso").

- [ ] **`challengeId` inválido ou de outro evento não quebra o envio**
  `challengeId` que não é UUID responde 400. Desafio de outro evento, convidado anônimo, flag desligada ou
  janela fora do horário salvam a foto sem vínculo (201). A resposta do `POST /v1/memory` não expõe
  `challengeId`.

- [ ] **Um ponto por desafio cumprido, só com foto visível**
  Duas fotos do mesmo desafio valem um ponto. Foto oculta, foto apagada, foto de desafio removido e foto
  anônima não contam. Ocultar derruba o ponto e o desafio volta para o cartão do convidado; exibir de novo
  devolve o ponto.

- [ ] **Empate decidido por quem fechou a pontuação antes**
  Com pontos iguais, fica à frente quem chegou primeiro àquela pontuação. O id do convidado só serve para a
  ordem ser estável.

- [ ] **Ranking do convidado mostra o top 10 sem dado pessoal**
  O modal mostra o prêmio, até dez linhas com "Nome I." e pontos, e destaca a própria linha com "(você)".
  Fora do top aparece "Sua posição: Nº, com X pontos."; sem ponto, "Você ainda não pontuou."; ninguém
  pontuou, "Ninguém pontuou ainda. Seja o primeiro!". A resposta traz só `position`, `name` e `points`, sem
  telefone nem id.

- [ ] **Ranking do organizador mostra telefone só no pódio e permite desclassificar**
  A tabela lista todos os participantes. O telefone aparece formatado só para os três primeiros
  classificados e fica nulo para quem foi anonimizado. "Desclassificar" pede confirmação, tira o convidado
  do ranking dos convidados e o leva para o fim da tabela com o selo "Desclassificado"; "Readmitir" devolve.

- [ ] **Antes do início o cartão avisa a data**
  Em evento que ainda não começou, o convidado identificado vê "Os desafios começam em <dia> de <mês>…" e o
  botão "Ver ranking", sem desafio nem "Pular".

- [ ] **Depois do fim só resta o ranking final**
  Em evento encerrado, a tela de envio redireciona para `/fotos`. "Ver ranking" abre o modal com o título
  "Ranking final" e o prêmio. Identificar-se depois do fim responde 403.

- [ ] **O ranking final não convida o anônimo a participar**
  Depois do fim não há como se identificar nem enviar foto. O modal não deve mostrar "Informe seu nome e
  telefone na tela de envio para participar." nesse estado.

- [ ] **Desligar a flag no meio da festa esconde o jogo do convidado**
  Com a flag desligada, o cartão some na próxima resposta do `current` (ao voltar para a tela). O "Ver
  ranking" da galeria continua até a página ser recarregada e o modal responde "Os desafios estão
  desligados.". O organizador continua vendo os pontos e o alerta "Os desafios estão desligados." na página
  Desafios.

- [ ] **O modal do ranking só baixa no primeiro toque e não faz polling**
  O chunk do `RankingModal` não vem no carregamento de `/evento/[slug]` nem de `/fotos`; chega no primeiro
  toque em "Ver ranking". Com a página parada por 60 s, nenhuma requisição sai.

- [ ] **Telas novas funcionam no escuro e em 375 px**
  Switch, bloco do switch, cartão do desafio, "Ver ranking" sobre o fundo da galeria, modal do ranking,
  lista e tabela da página Desafios, selo "Desclassificado" e `PopConfirm` têm texto com contraste AA no
  escuro. Em 375 px nenhuma tela estoura a largura e a tabela do ranking rola na horizontal.

- [ ] **Envio real da foto do desafio grava o vínculo no S3 e no banco**
  Com bucket configurado, a foto tirada pelo cartão sobe para o S3, grava `memory.challenge_id` e soma o
  ponto no ranking sem recarregar.
