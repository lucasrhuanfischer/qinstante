# Critérios de Aceite (Checklist)

Critérios do §9 do plano, revistos pelo `/test` em 2026-10-29, mais quatro que a rodada acrescentou (R1, R4, a carona `b371bb2` e a mensagem de erro de rede do wizard). O reteste da rodada de correção, no mesmo dia, marcou os três critérios que tinham falhado e acrescentou o último, sobre quem pode apagar memória. A caixa marcada indica que o critério passou; os que continuam sem marca ficaram sem cobertura, não falharam. O status de cada item, o meio usado e o que ficou de fora estão em [`report.md`](report.md), na seção da primeira rodada e na do reteste.

- [x] **Visitante cria conta e evento de teste pela home**
  Com o cadastro sem senha ligado, o visitante deslogado clica em "Criar meu evento", informa e-mail, nome e período de até 7 dias (capa opcional) e chega à tela de sucesso. O evento nasce em `draft`, com `is_trial = true` e `available_until` no fim do dia de `endAt + min(7, accessDays do plano)`; com o seed (`accessDays` 30), isso dá `endAt + 7`. O QR code em `/acessos` aponta para `/evento/<slug>?t=<acesso>` e abre a página do convidado. Evento de um dia só (início e fim na mesma data) também é aceito.

- [ ] **Nome de evento pt-BR gera link válido**
  "Casamento Ana & João", "Festa da Lúcia", "Jô", um nome de 120 caracteres e um nome só com emoji ou símbolos geram slug só com `a-z`, `0-9` e hífen, entre 3 e 50 caracteres e sem hífen nas pontas. Nome curto demais ganha o complemento de reserva (`jo-evento`), e nome sem letra nenhuma gera um slug de reserva válido em vez de erro 400. A Web não tem teste automatizado de `slugify`, então cada nome precisa ser criado pela tela.

- [x] **Slug repetido ganha sufixo dentro do limite**
  Dois trials com o mesmo nome geram `<base>` e `<base>-2`. Com uma base de 50 caracteres, o slug final continua com no máximo 50 caracteres e sem hífen antes do sufixo.

- [ ] **Capa grande do celular não derruba a criação**
  Uma foto de câmera acima de 5 MB é comprimida no navegador antes do envio, e o evento é criado com a capa. Sem capa, o evento é criado normalmente. Imagem que o navegador não decodifica (HEIC fora do Safari) segue sem compressão e a API recusa com 400 se o tipo não for aceito, sem deixar o wizard preso em "Criando seu evento".

- [x] **"Tentar novamente" não repete o cadastro**
  Se a conta foi criada e a criação do evento falhou, "Tentar novamente" volta ao passo do evento com nome e datas preservados e cria só o evento: `POST /auth/sign-up-passwordless` é chamado uma vez e não aparece o 409 de e-mail existente. Depois que a conta existe, o passo do evento não mostra "Voltar", para o e-mail não mudar no meio do fluxo. Se a nova tentativa esbarrar no limite semanal, o wizard mostra "Você já tem um evento de teste criado nesta semana." com "Ir para o painel".

- [x] **E-mail já cadastrado leva ao pedido de link**
  O wizard com um e-mail que já tem conta mostra "Já existe uma conta com este e-mail. Peça um link de acesso para entrar." e o botão "Receber link de acesso por e-mail", decidido pelo `code` `EMAIL_ALREADY_EXISTS` e não pelo texto. Clicar envia o link e mostra a confirmação genérica; o botão fica bloqueado enquanto envia e um duplo clique gera uma requisição só. "Usar outro e-mail" volta ao primeiro passo.

- [x] **Tela de sucesso explica o link**
  A tela de sucesso diz que o link enviado vale por 30 minutos e funciona uma vez, e que outro pode ser pedido em "Receber link de acesso por e-mail" na tela de entrar. A frase "para voltar quando quiser" não aparece. A lista de limites do teste (10 fotos no total, acesso até 7 dias após o término, download indisponível) aparece logo abaixo.

- [x] **Pedido de link em /entrar**
  Em `/entrar`, "Receber link de acesso por e-mail" troca o formulário por um campo só de e-mail. E-mail vazio ou inválido marca o campo com o erro do Yup ("E-mail é obrigatório", "E-mail inválido") sem chamar a API. E-mail válido, com ou sem conta, mostra a mesma confirmação genérica, e a API responde 200 `{ "data": { "sent": true } }` nos dois casos; só o e-mail com conta ganha linha em `magic_link`. Duplo clique envia uma vez só, e "Entrar com senha" volta ao formulário de senha.

- [x] **Magic link entra uma vez**
  O link do e-mail abre `/entrar/magic`, troca o token por sessão e leva ao `/painel`, inclusive em `pnpm dev` (Strict Mode), com uma chamada só a `/auth/magic-link/verify`. O mesmo link de novo responde 401 `MAGIC_LINK_INVALID` e a tela mostra "Este link de acesso é inválido ou já foi usado. Cada link funciona uma vez." com "Pedir um novo link", que abre `/entrar?acesso=link`. Link com mais de 30 minutos responde 401 `MAGIC_LINK_EXPIRED` e mostra "Este link de acesso expirou. Cada link vale por 30 minutos." Sem `token`, a página volta para `/entrar`.

- [x] **CTA de trial segue o cadastro sem senha**
  Com `TRIAL_SIGNUP_ENABLED` diferente de `true`, `GET /v1/auth/sign-up-passwordless/status` responde `{ "enabled": false }`, "Criar meu evento" leva o visitante a `/entrar` e `POST /v1/auth/sign-up-passwordless` responde 403 `PASSWORDLESS_SIGNUP_DISABLED` sem criar usuário. Com a API fora do ar, a home trata o cadastro como desligado. Quem já está logado (cookie `accessToken`, inclusive em visita direta a `/`) vai para `/painel/eventos/cadastrar`. Se a flag desligar com o wizard aberto, o envio mostra "O teste grátis está indisponível agora." com "Entrar".

- [x] **Pedido de link em /entrar segue a flag**
  Com a flag desligada ou a API fora do ar, `/entrar` e `/entrar?acesso=link` mostram só o login por senha, sem o botão "Receber link de acesso por e-mail". Com a flag ligada, o botão aparece e `?acesso=link` abre direto no formulário do link.

- [x] **Um trial por conta a cada 7 dias**
  Uma conta comum que criou um trial há menos de 7 dias recebe 403 `TRIAL_WEEKLY_LIMIT_REACHED` ("Você já criou um evento de teste nos últimos 7 dias.") ao criar outro pela API, mesmo que o primeiro tenha sido apagado. Com o último trial criado há mais de 7 dias, a criação passa. Admin não tem limite, e evento que não é trial não é afetado.

- [ ] **Teto de 10 envios conta apagadas e ocultas**
  O convidado envia 10 fotos ao trial; com uma ocultada e outra apagada pelo organizador, o 11º envio responde 403 `TRIAL_MEMORY_LIMIT_REACHED` com a mensagem "Este evento de teste já recebeu o limite de 10 fotos.", e o celular mostra essa mensagem. Evento pago não tem teto.

- [x] **Preço aparece antes de publicar**
  Em `confirmar-pagamento` de um trial em `draft`, o valor do plano aparece formatado em reais antes do clique em "Publicar evento" e é o mesmo valor da sessão criada na Stripe. Enquanto o preço carrega, o botão fica bloqueado; se `GET /v1/plan/current` falhar, a tela diz "Não foi possível carregar o valor agora. Tente de novo em instantes." e o botão continua bloqueado (clique não chama `convert-to-paid`).

- [x] **Conversão só de trial não publicado**
  `POST /v1/event/:id/convert-to-paid` em evento que não é trial, ou em trial `published`, `in_progress`, `completed` ou `cancelled`, responde 400 `EVENT_NOT_CONVERTIBLE` ("Este evento já foi publicado ou não é um evento de teste.") e não cria linha em `payment` nem sessão na Stripe. Evento de outro dono responde 404 "Evento não encontrado", e sem token a rota responde 401. Duas chamadas seguidas num trial com checkout aberto devolvem a mesma `paymentUrl` sem pagamento novo.

- [x] **Checkout aberto não derruba o trial**
  Com o trial em `pending_payment`, o convidado continua entrando, e o organizador continua abrindo `/acessos` e `/detalhes` sem ser mandado para `confirmar-pagamento`. O `EventCard` leva aos detalhes, o banner mostra "Concluir pagamento", e `confirmar-pagamento` mostra "Aguardando confirmação do pagamento...", "Seu evento de teste continua funcionando enquanto o pagamento não é confirmado." e "Voltar ao evento". Evento pago comum em `pending_payment` continua sendo levado a `confirmar-pagamento`.

- [x] **Checkout expirado ou recusado devolve o trial**
  `checkout.session.expired` ou `checkout.session.async_payment_failed` para um trial deixam o evento em `draft` com o pagamento `expired` ou `rejected`, e "Publicar evento" volta a criar uma sessão nova. Para evento que não é trial, `expired` continua levando a `cancelled`. Um `expired` que chega depois de um `completed` não muda nada.

- [ ] **Pagamento aprovado tira os limites**
  `checkout.session.completed` para um trial deixa o evento `published`, com `is_trial = false`, `paid_at` preenchido e `available_until` no fim do dia de `endAt + plan.accessDays`. Depois disso o banner some, `confirmar-pagamento` leva a `/acessos`, o download funciona no painel e na galeria e o 11º envio é aceito.

- [ ] **Editar o trial não tira o trial**
  Renomear ou trocar a capa de um trial pelo painel mantém `is_trial = true`: o banner continua, o convidado continua entrando e o teto continua valendo. O salvamento pela tela de edição precisa responder 200; um 400 de validação em campo que o organizador não vê impede o critério pela Web.

- [x] **Download do trial bloqueado para qualquer combinação**
  `POST /v1/memory/download` com uma memória de trial, ou com memórias de um evento pago e de um trial misturadas em qualquer ordem, responde 403 `DOWNLOAD_NOT_ALLOWED_ON_TRIAL`. Com memória de evento apagado, responde 400 ("Algumas memórias não foram encontradas, atualize a página e tente novamente"). Só memórias de eventos pagos baixam.

- [x] **Log sem credencial**
  Com `SMTP_HOST` vazio, cadastro sem senha e pedido de link registram só `[MAIL:STUB] subject="Seu acesso ao Qinstante"` e o aviso de que o e-mail não foi enviado. O log da API não contém o token, o link de `/entrar/magic` com o token na query nem o endereço de e-mail. O corpo da requisição gravado na tabela `log` pelo `LogRequestInterceptor` mantém o e-mail (comportamento aceito na revisão, igual ao do `sign-in`) e mascara o token.

- [x] **Convidado de trial vencido entende o que houve**
  Depois de `available_until`, abrir o link do trial (`/evento/<slug>?t=<acesso>`) responde 401 `TRIAL_ACCESS_EXPIRED` ("O período de acesso do evento trial expirou"), e o celular mostra "O período de acesso deste evento de demonstração terminou." no toast e na tela, antes de mandar para a home. Mensagem genérica de "não está mais disponível ou você não tem permissão" não basta: o convidado precisa saber que o teste acabou. Quem volta por `/evento/<slug>` sem `?t=` ainda recebe o texto genérico, porque o guard do convidado recusa com 401 sem `code`; isso ficou como follow-up e não reprova o critério.

- [x] **Telas novas nos dois temas e no celular**
  Formulário e confirmação de link em `/entrar`, erro de `/entrar/magic`, estados do wizard, bloco de preço, aviso de checkout pendente, banner do trial e aviso de demonstração da galeria funcionam a 320, 360 e 375 px sem texto vazando do botão (a 320 px, "Receber link de acesso por e-mail" pode quebrar em duas linhas, desde que as duas fiquem dentro da borda), com contraste de pelo menos 4.5:1 para texto comum em light e dark e foco visível nos botões. O tema escolhido persiste depois de recarregar e o antd acompanha. As cores dos tokens do design system usadas em todo o produto (texto dos botões primário e secundário, título e rótulos sobre `champagne-dark`) ficam fora deste critério por decisão do usuário e viraram follow-up.

- [x] **401 em página pública não vira "Sessão expirada"**
  Em `/entrar`, senha errada mantém a página sem recarregar, preserva o que foi digitado e mostra o toast "E-mail ou senha inválidos", sem "Sessão expirada". Em `/entrar/magic`, o 401 do link reaberto fica na tela de erro sem toast. Numa página privada, um 401 por sessão inválida continua mostrando "Sessão expirada, faça login novamente" e levando a `/entrar`.

- [x] **Memória apagada fica fora da contagem da lista de eventos**
  `GET /v1/event` (organizador e admin) devolve `totalMemories` e `memories` sem as memórias apagadas; ocultas continuam contando. No painel, apagar uma foto faz o número do `EventCard` cair junto.

- [x] **Formulários e cartões do painel no desktop e no celular**
  No desktop, `EventForm` aparece em duas colunas e `PlanForm` em três (`FormContainer` com `md:grid-cols-N`). No celular, o `EventCard` trunca nome longo com reticências sem rolagem horizontal, e o botão "Carregar fotos" do convidado aparece com estilo.

- [x] **Erro de rede no wizard em português**
  Quando a criação do evento falha por rede (sem resposta da API), o passo de erro mostra a mensagem em pt-BR "Não foi possível criar seu evento agora. Verifique sua conexão e tente novamente." e "Tentar novamente". Texto técnico em inglês do axios ("Network Error") não chega ao visitante. Fora do wizard, a mesma falha num toast do painel mostra "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."

- [x] **Só o dono do evento ou o admin apaga memória**
  `DELETE /v1/memory/:id` e `POST /v1/memory/delete-bulk` com o token de outro organizador respondem 404, com "Memória não encontrada" e "Algumas memórias não foram encontradas, atualize a página e tente novamente", e nada é apagado; uma memória alheia no lote recusa o lote inteiro. `userId` e `isAdmin` enviados no corpo não mudam a resposta. Sem token, 401. O admin apaga memória de evento de qualquer conta (204), e o dono apaga pela tela de detalhes: 204, a foto some e o contador cai.
