# Critérios de Aceite (Checklist)

Feature `guest-identity`: identificação do convidado por nome e telefone, com reentrada. O status de cada
critério (aprovado, reprovado, não verificado) e o meio de verificação estão em `test/report.md`.

- [ ] **Cartão "Participar" na tela de envio do convidado**
  Quem entra pelo link do evento (`/evento/<slug>?t=<id do acesso>`) e ainda não se identificou vê, abaixo dos
  botões de foto, o texto "Quer participar dos desafios e do ranking? Informe seu nome e telefone." e o botão
  "Participar". O cartão não dispara nenhuma requisição extra no carregamento: o estado vem do cookie
  `eventToken`. Enquanto uma foto está sendo enviada (`isUploading`), o cartão some. Funciona em claro e
  escuro, em 375 px e no desktop.

- [ ] **Formulário carregado só quando o convidado toca em "Participar"**
  O modal, o formulário, o schema Yup e o `Checkbox` vêm de um chunk carregado sob demanda no primeiro toque.
  Quem nunca toca em "Participar" não baixa esse código. O modal tem título "Participar", campos "Seu nome" e
  "Telefone com DDD", o aceite desmarcado e a linha "Já participou em outro celular? Use o mesmo nome e
  telefone.".

- [ ] **Validação no cliente antes de chamar a API**
  Enviar o formulário vazio marca nome e telefone como inválidos e mostra, abaixo do aceite, "Para participar,
  marque que você concorda com o uso do seu telefone.". Nenhuma requisição sai enquanto o Yup recusar: nome
  com menos de 2 ou mais de 60 caracteres depois do `trim`, telefone com menos de 10 ou mais de 11 dígitos,
  aceite desmarcado.

- [ ] **Máscara do telefone ao digitar, apagar e colar**
  Digitar `11988887777` mostra `(11) 98888-7777`; digitar `1133334444` mostra `(11) 3333-4444`; apagar dígito
  a dígito chega ao campo vazio sem travar. Colar ou autocompletar um número com código do país
  (`+55 (11) 98888-7777`, `+5511988887777`) ou com zero de operadora (`011988887777`) precisa chegar à API
  como o mesmo telefone de 11 dígitos, nunca como outro número válido. A API já sabe tirar o `+55` e o `0`;
  a máscara não pode cortar o número antes disso.

- [ ] **Aceite obrigatório, não pré-marcado, com finalidade escrita**
  O aceite começa desmarcado. Sem ele, o cliente bloqueia, e a API responde 400 com "Para participar, marque
  que você concorda com o uso do seu telefone." tanto para `acceptedTerms: false` quanto para o campo ausente.
  `consented_at` fica gravado no registro. A caixa do aceite precisa ser visível em claro e em escuro,
  desmarcada, marcada e com erro.

- [ ] **Cadastro do convidado**
  `POST /v1/event-guest/identify` com `event-token` válido, nome, telefone e aceite responde 201 com
  `{ data: EventGuestDTO, meta: { token, returning: false } }`. O telefone fica gravado só em dígitos em
  `event_guest.phone` e não aparece na resposta. O token novo leva `guestId`, o mesmo `sub` (evento) e o mesmo
  `tokenId` (acesso). O `eventId` vem do token: `eventId` ou `guestId` mandados no corpo são descartados.

- [ ] **Sucesso na Web: toast com o primeiro nome e cartão atualizado**
  No cadastro, o toast diz "Pronto, <primeiro nome>! Você está participando."; na reentrada, "Que bom te ver de
  novo, <primeiro nome>!". O modal fecha, o cookie `eventToken` passa a ter `guestId` e o cartão muda para
  "Você está participando com seu nome e telefone." sem recarregar a página.

- [ ] **Duplo clique ou toque repetido em "Participar" envia uma requisição só**
  Tocar duas vezes rápido (ou três) no botão do formulário gera um único `POST /v1/event-guest/identify`. O
  botão fica com `loading` e desabilitado desde o primeiro toque até a resposta. Uma segunda requisição não
  pode cair no caminho de reentrada nem consumir tentativa do contador.

- [ ] **Reentrada com o mesmo nome e telefone em outro aparelho**
  Num contexto sem cookie (janela anônima, outro celular), o mesmo telefone com outra máscara (`+55 11 ...`,
  `11 9...`) e o mesmo nome com acento, caixa ou espaços diferentes (`  ana qá   souza `) devolve 201 com o
  mesmo `id`, `returning: true`, e o token sai com o mesmo `guestId`. O contador de tentativas volta a zero.

- [ ] **Telefone já usado com outro nome: 409 sem revelar o dono**
  Mesmo telefone com outro nome responde 409 com "Este telefone já está participando com outro nome. Confira
  como você escreveu seu nome.". A mensagem não traz o nome cadastrado. Na Web, ela aparece no `Alert` dentro
  do modal, que continua aberto para correção.

- [ ] **Limite de 5 tentativas em 15 minutos por telefone (429)**
  Cada tentativa de reentrada soma 1 em `reentry_attempts`, e o 409 não desfaz o incremento. Depois de 5
  tentativas na janela, a sexta responde 429 com "Muitas tentativas com este telefone. Aguarde 15 minutos e
  tente de novo.", mesmo com o nome certo. Outro telefone, no mesmo navegador e no mesmo IP, continua
  entrando. Passada a janela, o telefone volta a entrar e o contador zera.

- [ ] **Validação da API (400) com as mensagens em pt-BR**
  Telefone com 9 dígitos ou DDD `10`: 400 "Informe um telefone com DDD, como (11) 98888-7777.". Nome só com
  espaços, com 1 ou com 61 caracteres: 400 "Informe seu nome com 2 a 60 letras.". Nome `null`: 400 do pipe.
  Telefone de 12 dígitos com zero de operadora é aceito e normalizado.

- [ ] **Autenticação e fim do evento no identify**
  Sem `event-token`: 401. Com o Bearer de organizador no lugar do `event-token`: 401. Evento com `endAt` já
  passado: 403 "Esse recurso só pode ser acessado enquanto o evento estiver em andamento"; na Web, o mesmo
  texto aparece no modal. Evento encerrado em dia anterior: a tela redireciona para `/evento/<slug>/fotos`
  e o cartão não aparece.

- [ ] **Reescanear o QR mantém a identidade**
  Identificado, abrir de novo `/evento/<slug>?t=<mesmo acesso>` não chama `sign-in-by-token`, limpa o `?t=` da
  URL sem recarregar em loop e mantém "Você está participando…" com o mesmo `guestId` no cookie. Sem o cookie
  (apagado, ou token expirado), o mesmo link volta ao `sign-in-by-token` e o convidado aparece anônimo, como
  antes da feature.

- [ ] **Foto enviada pelo convidado identificado fica vinculada a ele**
  `POST /v1/memory` com o token que tem `guestId` grava `memory.guest_id`; sem `guestId` no token, a memória
  fica com `guest_id` nulo, como hoje. A resposta da memória não expõe `guestId`. O envio real para o S3
  depende de bucket de dev.

- [ ] **Desclassificação pelo organizador (só API)**
  `PUT /v1/event-guest/:id/disqualification` com `{ disqualified: true }` e o Bearer do dono do evento responde
  200 `{ data: { id } }` e preenche `disqualified_at`; `{ disqualified: false }` limpa o campo. Admin pode
  em evento alheio (200). Outro organizador e convidado inexistente recebem 404 "Convidado não encontrado".
  `event-token` no lugar do Bearer, ou nenhuma autenticação: 401. `id` que não é UUID: 400. Corpo sem
  `disqualified`: 400.

- [ ] **Anonimização ao fim do acesso**
  O job diário (00h10, `America/Sao_Paulo`) apaga `phone` e preenche `anonymized_at` dos convidados de eventos
  com `availableUntil` anterior ao início do dia, e de eventos excluídos. O `name` fica. Evento no último dia
  de acesso não é tocado; a regra coincide com a do `ValidateEventAccess`, então o telefone só some quando o
  link já não abre. Rodar de novo devolve 0.

- [ ] **Telefone fora de log e de resposta**
  Com `NODE_ENV` diferente de `test`, a linha da tabela `log` de um `identify` tem `body.phone: "[REDACTED]"`.
  As linhas de erro (409, 429, 403) só têm `message` e `statusCode`. Nenhuma resposta, mensagem de erro ou
  saída do processo contém os dígitos do telefone.

- [ ] **Convidado anônimo continua como hoje**
  Quem não toca em "Participar" vê a tela de envio como antes, com os botões "Tirar uma foto" e "Carregar
  fotos", e envia foto sem identidade.

- [ ] **Tema e viewport**
  Cartão, modal, campos, aceite (desmarcado, marcado, com erro) e `Alert` de erro legíveis em claro e escuro,
  em 375 px e no desktop. O tema escolhido persiste depois do reload. Em 375 px, com a altura reduzida pelo
  teclado virtual, o botão "Participar" do modal continua alcançável.

## Roteiro de teste manual

Dados: evento `qa-guest-identity` em andamento, acesso de convidado dele, telefones fictícios
`11 90000-00xx`. Celular real, Android e iOS.

1. Abrir o link do convidado. Esperado: cartão com "Participar", nenhum erro.
2. Tocar em "Participar" e enviar vazio. Esperado: nome e telefone marcados, aviso do aceite.
3. No telefone, usar o autocompletar do teclado (sugestão do próprio número salvo no aparelho). Esperado: o
   campo mostra `(DDD) 9XXXX-XXXX` com o número certo, sem o `55` virar DDD.
4. Preencher nome e telefone, marcar o aceite e tocar duas vezes rápido em "Participar". Esperado: um toast
   "Pronto, <nome>! Você está participando.", modal fechado, cartão "Você está participando…".
5. Abrir de novo o link pelo QR. Esperado: continua "Você está participando…".
6. Em outro celular, mesmo link, mesmo telefone e o nome em minúsculas. Esperado: "Que bom te ver de novo,
   <nome>!".
7. No mesmo outro celular, mesmo telefone com outro nome, cinco vezes. Esperado: 409 no modal; na sexta
   tentativa, a mensagem de 15 minutos, mesmo com o nome certo.
8. Trocar para o tema escuro e abrir o modal. Esperado: a caixa do aceite aparece desmarcada antes do toque.
9. Com o teclado aberto no campo de telefone, rolar o modal. Esperado: o botão "Participar" fica alcançável.
