---
id: guest-identity
title: Identificação do convidado por nome e telefone, com reentrada
status: done
value: alto
effort: M
audience: convidado
area: [apps/api, apps/web]
source: user
depends_on: [event-memory-ownership-checks]
contends_on: [apps/api/src/shared/types/user/auth.ts, apps/api/src/module/event/useCases/memory/createMemory/createMemory.service.ts, apps/web/src/shared/context/EventContext.tsx]
feature: guest-identity
created: 2026-12-10
updated: 2026-12-15
---

# Identificação do convidado por nome e telefone, com reentrada

## Problema

Todo convidado que escaneia o QR code do evento recebe a mesma credencial. O Qinstante não sabe quem enviou
cada foto, e o convidado que limpa o navegador ou troca de celular volta como um estranho. Isso impede
qualquer recurso que dependa de saber quem é o convidado: pontuar desafios e montar um ranking (a
[`guest-challenges-ranking`](../guest-challenges-ranking/spec.md), motivo desta spec), mostrar "minhas fotos" ou
deixar o convidado apagar a própria foto.

Esta spec cria essa identidade de forma opcional: quem não quiser se identificar continua enviando foto
anônima, como hoje.

## O que já existe no repo

- `apps/api/prisma/schema/event.prisma:57-72` — `EventAccessModel`: um registro de acesso por evento e por
  tipo (`guest` ou `owner`, enum em `apps/api/src/shared/types/event/event.ts:10-13`). O QR code de
  convidado aponta para esse registro, que é o mesmo para todos.
- `apps/api/src/module/auth/useCases/signInByToken/signInByToken.service.ts:19-41` — troca o token do QR por
  um JWT do evento. O payload (`apps/api/src/shared/types/user/auth.ts:19-26`) leva o id do evento, o id do
  acesso, o tipo e o slug. Não leva nada da pessoa.
- `apps/api/src/shared/guards/jwtEventAuth.guard.ts` e `apps/api/src/shared/guards/eventEndAt.guard.ts:25`
  — o guard do convidado e o que bloqueia ações depois do fim do evento.
- `apps/web/src/shared/context/EventContext.tsx:102-121` — a Web lê `?t=` na URL e, sem ele, usa o cookie
  `eventToken`. Perdido o cookie, o convidado precisa escanear o QR de novo.
- `apps/api/prisma/schema/memory.prisma:1-20` — a memória guarda `identifier`, `description`, `message` e
  `ipAddress`, sem vínculo com uma pessoa. O `identifier` é uma string livre do DTO
  (`createMemory/dto/createMemory.dto.ts:9-11`) que a Web nunca envia: a tela de envio manda só mensagem e
  imagem (`apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/page.tsx:48-51`).
- `apps/api/src/shared/decorators/validatedPhone.decorator.ts`, `apps/web/src/shared/utils/helpers/formatPhone.ts`
  e `masks.ts` — validação e máscara de telefone já existem nas duas apps.
- `apps/api/src/module/event/useCases/event/completeExpiredEvents/completeExpiredEvents.job.ts:12` — job
  diário (00h05, horário de São Paulo) que encerra eventos expirados. É o ponto natural para anonimizar o
  telefone quando o acesso expira.
- **Lacuna:** não existe identidade de convidado, nem forma de voltar a ela. Também não há limite de
  requisições na API (nenhum `@nestjs/throttler` nem `@fastify/rate-limit`, ver
  [`magic-link-rate-limit`](../../../specs/magic-link-rate-limit.md)) e não há página de política de privacidade na Web.

## Evidência

- **Relato do usuário** (`source: user`, entrevista do `/write` em 2026-12-10): para participar dos desafios,
  o convidado informa nome e telefone, que viram a chave do ranking. Se perder o cache e entrar de novo pelo
  QR code, ele "loga" com o mesmo nome e telefone e continua pontuando. O usuário pediu uma alternativa de
  login. As opções avaliadas foram nome + telefone sem verificação, PIN de 4 dígitos, código por WhatsApp,
  SMS e link por e-mail. Ele escolheu nome + telefone sem verificação, com limite de tentativas na reentrada
  e com o organizador podendo desclassificar quem trapacear. Código por WhatsApp ou SMS fica como evolução.
- **Por que sem verificação basta no MVP:** o que está em jogo é uma brincadeira de festa, e o prêmio é
  entregue em mãos pelos noivos, que conhecem a pessoa. Para roubar a pontuação de alguém, é preciso saber o
  telefone e o nome dela. Verificar por código custaria dinheiro por mensagem e dependeria da mensagem chegar
  num salão com rede ruim.
- **Provedor/lei:** telefone é dado pessoal (LGPD, art. 5º, I); o consentimento precisa ser informado e
  ter finalidade determinada (art. 5º, XII, e art. 8º, §4º); o dado é eliminado quando a finalidade termina
  (art. 15, I, e art. 16). Detalhes em [`research/guest-gamification.md`](../../../specs/research/guest-gamification.md).
- **Mercado:** os produtos que não exigem app (Photogala, POV, Kululu, GuestPix) vendem "sem cadastro". Nenhum
  deles publica como identifica o convidado para pontuar. Nota: [`research/guest-gamification.md`](../../../specs/research/guest-gamification.md).
- **A pesquisar:** quem é o controlador do dado do convidado (o organizador, o Qinstante ou os dois). Pede
  advogado.

## Proposta — corte de MVP

> **Entregue em 2026-12-11** pela PR #19 (merge `b628f06`, `CI ok` verde), junto com
> `guest-challenges-ranking`. Conferido na `main` `fa0d3ed` em 2026-12-15: tabela `event_guest`
> (`event.prisma:81-101`, migration `20261210180838_event_guest_table`), `POST /event-guest/identify`
> (`identifyEventGuest.controller.ts`, com `JwtEventAuthGuard` e `EventEndAtGuard`), desclassificação
> (`disqualifyEventGuest`), job diário de anonimização (`anonymizeExpiredEventGuests.job.ts:12`), service da Web
> em `apps/web/src/lib/services/eventGuest/service.ts` e o formulário `GuestIdentityForm`. O deploy desse merge
> falhou no smoke; o seguinte (`ba8fc13`) passou.
>
> **Deriva, a confirmar com o usuário:** a PR #22 (merge `bcb22cb`, 2026-12-14) mudou a reentrada. Telefone já
> cadastrado no evento entra só pelo telefone, sem conferir o nome e sem novo aceite
> (`identifyEventGuest.service.ts:26-30`), e o limite de tentativas saiu junto com a conferência do nome
> (commit `808d462`). A mesma PR criou `POST /event-guest/lookup`, que diz se o telefone existe no evento e
> devolve o nome público (`lookupEventGuest.service.ts`). Os itens 2 e 4 do corte abaixo descrevem a regra
> original. Como a mudança entrou por PR que o usuário mergeou, a leitura desta auditoria é que a spec ficou
> para trás. O efeito colateral (quem souber o telefone de um convidado entra como ele, sem limite de
> tentativa) está no `BACKLOG.md` como pergunta.

- [x] O convidado que quer participar informa nome e telefone e marca um aceite que diz para que o telefone
      serve. A partir daí, o acesso dele carrega a identidade de convidado daquele evento.
- [x] O convidado que limpou o navegador ou trocou de celular entra pelo QR code, informa o mesmo nome e
      telefone e volta à mesma identidade, com o que já tinha feito.
- [x] Toda foto enviada por um convidado identificado fica vinculada a ele. Quem não se identifica continua
      enviando foto anônima, sem nenhuma mudança no fluxo de hoje.
- [x] Depois de um número pequeno de tentativas erradas de reentrada para o mesmo telefone, o evento recusa
      novas tentativas por um tempo, com mensagem em pt-BR.
- [x] O organizador pode desclassificar um convidado identificado. O convidado desclassificado continua
      enviando fotos, mas sai de qualquer pontuação.
- [x] Quando o acesso do evento expira, o telefone dos convidados daquele evento é anonimizado. O nome
      continua, porque aparece no ranking congelado e nas fotos.

### Regras de negócio

- A identidade vale **por evento**. O mesmo telefone em dois eventos são dois convidados diferentes.
- O telefone é a chave dentro do evento: dois convidados não têm o mesmo telefone no mesmo evento. O
  telefone é guardado num formato normalizado (só dígitos, com DDD), para que "(11) 9..." e "11 9..." sejam o
  mesmo.
- Reentrada exige o telefone e o nome. A comparação do nome ignora maiúsculas, acentos e espaços extras.
- Telefone já cadastrado com outro nome: a reentrada é recusada, e a mensagem não revela de quem é o
  telefone.
- O limite de tentativas conta por telefone, não por IP. Num salão de festa, centenas de convidados saem pelo
  mesmo IP do Wi-Fi do local, e um limite por IP bloquearia a festa inteira.
- O aceite nunca vem marcado. O texto é curto, em fonte pequena: o convidado concorda que o telefone seja
  usado como identificação no ranking e para contato pela plataforma. O detalhe (pódio visto pelos
  organizadores, telefone apagado quando o acesso acaba) fica para a política de privacidade.
- Identificar-se só é possível enquanto o evento aceita envio de fotos (até o `endAt`).
- Desclassificação é do organizador do evento, e a autorização é checada na API.

### Fora do corte

- Verificação do telefone por código (WhatsApp ou SMS) ou link por e-mail. Decisão do usuário em
  2026-12-10: fica como evolução, quando houver prêmio de valor ou outro recurso que precise de identidade
  forte. Custo de referência na nota de pesquisa.
- "Minhas fotos" e apagar a própria foto pelo convidado. A identidade abre esse caminho, mas cada um é uma
  spec própria.
- Política de privacidade do site. O aceite cobre o essencial do MVP; a página fica como pendência (ver
  riscos).
- Pedido de exclusão feito pelo convidado antes do fim do evento (revogação do consentimento). Fica em
  aberto.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | registro novo de convidado por evento (nome, telefone, aceite, desclassificação); identificação e reentrada públicas pelo acesso do QR; identidade do convidado no token do evento; vínculo da memória com o convidado; anonimização no job diário; limite de tentativas |
| `apps/web` | frente `(event)`: formulário de nome, telefone e aceite, e a reentrada; o contexto do evento passa a saber quem é o convidado. `(painel)`: ação de desclassificar (a tela de onde ela parte vem da spec de desafios) |
| Contrato API ↔ Web | rotas novas de identificação e reentrada; o token do evento ganha a identidade do convidado; erros novos (telefone já usado com outro nome, tentativas esgotadas) |
| Infra/env | sem serviço novo nem custo novo. Migration aditiva em produção (dado novo, nada muda nos eventos existentes). Talvez variáveis para os tetos do limite |

## Riscos e trade-offs

- **Sem limite de requisições na API hoje.** A reentrada é pública e aceita telefone + nome; sem limite,
  dá para tentar telefones em sequência. O mecanismo que [`magic-link-rate-limit`](../../../specs/magic-link-rate-limit.md)
  vai criar serve aqui. Se ela não estiver pronta, esta spec cria o próprio limite por telefone, e as duas
  precisam convergir.
- **IP compartilhado no salão.** Qualquer limite por IP derruba a festa. A regra acima já trata.
- **`GET /memory` sem guard** (`apps/api/src/module/event/useCases/memory/listMemories/listMemories.controller.ts:13-18`).
  Com o vínculo novo, uma resposta que exponha o nome do autor junto com as fotos ocultas vaza mais dado
  pessoal. Por isso esta spec depende de [`event-memory-ownership-checks`](../event-memory-ownership-checks/spec.md).
  A resposta pública nunca devolve o telefone.
- **Sem política de privacidade.** A LGPD (art. 9º) pede acesso facilitado às informações do tratamento. O
  aceite com finalidade cobre a coleta, mas o site continua sem a página. Registrar em
  `docs/PRE-PRODUCTION.md` se a spec for aprovada sem ela.
- **Crianças com celular na festa.** O art. 14, §1º, pede consentimento de um dos pais para dado de criança.
  O MVP não pergunta idade; o risco fica registrado.
- **Atrito.** Um formulário a mais na frente do convidado. Ele aparece só para quem quer participar; o envio
  anônimo não muda.
- **Bucket S3 de dev.** O `.env` local aponta para o bucket de produção (achado no
  [`BACKLOG.md`](../../../specs/BACKLOG.md#infra-local-testes-e-processo)). Sem bucket de dev, o `/test` não mede o envio de
  foto vinculada ao convidado.

## Sinais de pronto

- Um convidado se identifica, envia uma foto, e a foto aparece vinculada a ele.
- O mesmo convidado, numa janela anônima, entra pelo QR com o mesmo nome e telefone e volta à mesma
  identidade.
- Nome diferente com o mesmo telefone é recusado sem revelar o dono; tentativas repetidas são bloqueadas
  por um tempo; outros convidados no mesmo IP continuam entrando.
- Quem não se identifica envia foto exatamente como hoje.
- Depois que o acesso do evento expira, nenhum telefone daquele evento fica legível no banco.
- Um convidado desclassificado pelo organizador continua enviando fotos.

## Perguntas em aberto

- Quantas tentativas erradas de reentrada por telefone, e por quanto tempo bloquear? — **recomendação:** 5
  tentativas, bloqueio de 15 minutos. Alto o bastante para quem erra o próprio nome, baixo para quem chuta.
- Como o convidado pede para sair antes do fim do evento (revogação, LGPD art. 15, III)? — **recomendação:**
  no MVP, pelo organizador, que desclassifica e apaga o telefone a pedido. Um botão "sair" para o convidado
  fica para depois.
- Quem é o controlador do dado do convidado? — **recomendação:** levar ao advogado antes de ligar a
  gamificação em produção. Não bloqueia o `/analyze`.
- O convidado identificado vê o próprio nome na galeria ou nas fotos? — **recomendação:** não no MVP. A
  galeria pública continua sem autor.
