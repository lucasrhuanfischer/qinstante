# Critérios de Aceite (Checklist)

Feature: checagem de dono nas rotas de evento e de memória, e edição de evento pelo organizador.
Status medido na rodada do `/test` de 2026-12-10 (detalhe e evidência em `report.md`).

- [x] **Outra conta não lê, edita nem exclui evento alheio**
  Um organizador comum que chama `GET`, `PUT` ou `DELETE /v1/event/:id` com o id de um evento de outra
  conta recebe 404 com a mensagem `Evento não encontrado`, e o evento continua igual no banco. O mesmo vale
  para `PUT /v1/event/:eventId/config/:id`, que responde 404 `Configuração do evento não encontrada` sem
  revelar se a configuração existe, inclusive quando o id da config é de um terceiro evento. Sem token, a
  resposta é 401; um `event-token` de convidado em rota de organizador também é 401.

- [x] **Admin continua lendo e alterando qualquer evento**
  O admin recebe 200 em `GET /v1/event/:id` de evento de outra conta e consegue salvar a edição pelo painel.
  O select "Usuário responsável" vem preenchido com o dono atual; salvar sem mexer nele mantém o dono, e
  escolher outro usuário transfere o evento. Pela API, um admin que manda `userId=''` ou omite `userId`
  mantém o dono atual (antes desta branch, o vazio fazia o admin virar dono).

- [x] **Organizador comum salva a edição do próprio evento**
  Na tela `/painel/eventos/<id>/editar`, o dono comum altera o nome e salva. O `PUT` multipart não leva o
  campo `userId`, responde 200, a tela volta para `/painel/eventos` e a lista mostra o nome novo. Pela API, o
  mesmo `PUT` com `userId=''` responde 200 e não troca o dono; com `userId` de outra pessoa, o valor é
  ignorado e o dono continua o mesmo. `status=''` ainda responde 400 na API, mas a tela só envia `status`
  quando ele tem valor.

- [x] **Outra conta não lê nem altera memória alheia**
  `GET /v1/memory/:id` e `PUT /v1/memory/:id` com memória de evento de outra conta respondem 404
  `Memória não encontrada`. No `PUT /v1/memory/bulk`, basta uma memória alheia no lote para a resposta ser 404
  `Algumas memórias não foram encontradas, atualize a página e tente novamente`, e nenhuma memória do lote
  muda, nem a do próprio dono. Admin altera memória de qualquer evento.

- [x] **Listar e baixar memórias exige autenticação**
  `GET /v1/memory?eventId=<id>` e `POST /v1/memory/download` sem token respondem 401
  `Autenticação necessária`. Um Bearer inválido acompanhado de um `event-token` válido também responde 401: o
  header `authorization` tem precedência e não cai para o token de convidado.

- [x] **Convidado só lista fotos visíveis do evento do próprio token**
  Com `event-token` do evento A, a listagem do evento A traz só as fotos com `hidden = false`, mesmo quando a
  query pede `hidden=true`. Pedir a listagem do evento B com o token de A responde 404 `Evento não
  encontrado`. O dono e o admin continuam vendo as fotos ocultas e podem filtrar por `hidden=true`; outra
  conta recebe 404.

- [x] **Convidado não baixa foto oculta nem de outro evento**
  Com o token do evento A, pedir o download de uma foto oculta de A, de uma foto do evento B, ou de um lote
  que mistura foto visível com foto oculta responde 404 `Memória não encontrada`, antes de qualquer leitura no
  S3. Pedir uma foto visível de A passa pela checagem de posse; sem bucket local, a resposta é 400
  `Nenhum arquivo encontrado para download`, e não 401 nem 404.

- [ ] **Conteúdo do download chega ao usuário (foto única e ZIP)** — não verificado
  Com S3 configurado, o botão "Baixar" do convidado e o download do painel entregam o arquivo da foto (ou o
  ZIP, no lote). O ambiente local não tem bucket, então só a checagem de posse foi medida; o conteúdo depende
  do deploy ou de um ambiente com S3.

- [x] **Convidado não abre outro evento por `GET /event/guest/:id`**
  Com o token do evento A, `GET /v1/event/guest/<B>` responde 404 `Evento não encontrado`, e
  `GET /v1/event/guest/<A>` responde 200. Um Bearer de organizador nessa rota responde 401.

- [x] **Painel do dono: detalhes, ocultar e apresentar seguem funcionando**
  Em `/painel/eventos/<id>/detalhes`, o dono vê todas as fotos (as ocultas com o ícone de olho cortado).
  Ocultar uma foto pelo modal mostra `Visibilidade das memórias alterada com sucesso`, e a foto some da
  galeria do convidado e de `/apresentar`, mas continua no painel. Baixar pelo modal, sem S3, mostra o alerta
  `Nenhum arquivo encontrado para download`, e não um erro de autenticação.

- [x] **Outra conta vê "Evento não encontrado" no painel**
  Um organizador comum que abre `/painel/eventos/<id-alheio>/editar` ou `/detalhes` vê o título e o card
  "Evento não encontrado", com o botão "Voltar para Eventos". Nenhum dado do evento (nome, fotos) aparece, em
  tema claro e escuro.

- [x] **Galeria do convidado lista e oferece "Baixar" com `event-token`**
  O convidado entra pelo link de acesso (`/evento/<slug>?t=...`), o parâmetro sai da URL e a galeria
  `/evento/<slug>/fotos` chama `GET /api/v1/memory` com o header `event-token` e `hidden=false`, mostrando só
  as fotos visíveis. O Polaroid aberto mostra o botão "Baixar", e o `POST /api/v1/memory/download` sai com
  `event-token`.

- [x] **Token de convidado adulterado ou expirado leva à tela de acesso negado**
  Com o cookie `eventToken` adulterado, a galeria recarregada recebe 401 no `GET /memory`, o cookie é apagado
  e a tela mostra "Infelizmente o evento em que você está tentando acessar não está mais disponível no
  momento ou você não tem permissão para acessá-lo.", com contagem regressiva para voltar à página inicial,
  o mesmo comportamento das outras rotas de convidado.

- [x] **Tema e viewport**
  As telas percorridas (lista e edição de eventos, detalhes, apresentar, "Evento não encontrado", galeria e
  Polaroid do convidado) renderizam em 375 px e 1440 px, em claro e escuro, sem texto ilegível. O tema escuro
  persiste depois do reload. Não há superfície visual nova nesta feature; a passada confere que nada
  regrediu.

- [ ] **`curl` de produção depois do deploy** — não verificado
  Depois do merge, `GET /v1/memory?eventId=<id>` e `POST /v1/memory/download` sem token na API de produção
  devem responder 401, conforme o roteiro do `docs/PRE-PRODUCTION.md`. Fora do alcance do ambiente local.
