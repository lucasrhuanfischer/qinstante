# Revisão: evento trial e conta sem senha

- **Data:** 2026-10-29
- **Spec:** [`specs/trial-event-and-passwordless-auth.md`](../../../../specs/trial-event-and-passwordless-auth.md)
- **Plano:** [`../analyze/plan.md`](../analyze/plan.md) · **Handoff:** [`../develop/handoff.md`](../develop/handoff.md)
- **Escopo:** revisão retroativa. Cobre o diff commitado da feature contra a `main` (`5db25ed`, `7c02660` e
  `cc00b36`, que entraram pelos merges `5179a9e` e `205c993`) e o delta não commitado do `/develop`. Os
  arquivos da `web-seo-baseline` ficam para a revisão seguinte. Os commits `2990c49` e `b371bb2` vieram de
  carona e têm seção própria.

## Branch

| Item | Valor |
|------|-------|
| Atual | `guilhermebittelbrunn/ai-workflow-feature-rework` (branch do Conductor) |
| Regex do `/review` na atual | `BRANCH INVALIDA` |
| Nome proposto | `api/feat/trial-event-and-passwordless-auth` |
| Regex no nome proposto | `branch OK` |
| Condições para renomear | sem upstream, sem remoto com o nome proposto, os 21 commits à frente da `main` são do mesmo autor |
| Ação | renomear no lugar com `git branch -m api/feat/trial-event-and-passwordless-auth` |

A branch não foi renomeada nesta revisão. O Conductor pede o consentimento do usuário para renomear, então
quem roda o `git branch -m` é o orquestrador, depois de o usuário aprovar o plano de commits. A branch leva as
duas features (trial e SEO), por decisão do usuário; o `project` é `api` porque o slice começa na API.

## Achados

| Sev. | Arquivo:linha | Problema | Ação |
|------|---------------|----------|------|
| 🔴 | `apps/web/src/shared/components/auth/AuthInitializer.tsx:36-45` e `apps/web/src/lib/clients/client.ts:80-86` | `/entrar/magic` fica dentro do layout `(painel)`, que monta o `AuthInitializer`. O 401 de `MAGIC_LINK_INVALID` ou `MAGIC_LINK_EXPIRED` dispara `auth:session-expired`; o handler mostra "Sessão expirada, faça login novamente", chama `signOut()`, que dispara `auth:logout`, e o `handleLogout` faz `window.location.replace('/entrar')` (`:57`). A tela de erro de `magic/page.tsx:64-72`, com "Pedir um novo link", não fica na tela. Derruba a afirmação do handoff para o link reaberto e o critério (c) do plano | Corrigido (R1) |
| 🟡 | `apps/web/src/app/(painel)/(public)/entrar/page.tsx:161-167` | O botão "Receber link de acesso por e-mail" (e o `?acesso=link`) aparece sempre, com ou sem `TRIAL_SIGNUP_ENABLED`. Sem `SMTP_HOST` em produção (o §4 do `PRE-PRODUCTION.md` está aberto), o organizador recebe a confirmação "enviamos um link" e nenhum e-mail sai | Corrigido (R2) |
| 🟡 | `apps/api/src/module/event/useCases/event/createEvent/createEvent.service.ts:103-104,136-143` | `POST /event` com `isTrial=true` cria trial para qualquer conta logada mesmo com a flag desligada. A flag só barra o cadastro sem senha. Pela tela não dá para chegar lá (a home manda quem está logado ao cadastro pago), só por chamada direta à API | Aceito, vira follow-up (R3) |
| 🟡 | `apps/api/src/module/event/repositories/implementations/event.repository.ts:88,109` (carona `2990c49`) | Com o soft delete em `memory`, o `include: { memories: true }` da listagem traz memórias apagadas. O `totalMemories` do `EventCard` conta fotos apagadas, e o `toDTO` (`event.mapper.ts:104`) devolve essas memórias na resposta da lista | Corrigido (R4) |
| 🟢 | `apps/web/src/shared/hooks/useFindCurrentPlan.ts:2` | Importa o `client` direto, sem `useApi()` (desvio 1 do handoff). O `useApi()` devolve `Client \| EventClient` e o `EventClient` não tem `planService`. `useFindPlanById.ts` e `usePlanCrud.ts` fazem o mesmo. É hook, não componente | Aceito como está |
| 🟢 | `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/confirmar-pagamento/page.tsx:47-55` | `useMutation` declarado na página, fora de um hook em `(hooks)` ou `shared/hooks` | Registrado |
| 🟢 | `apps/web/src/app/(home)/components/TrialWizard/index.tsx:3,52`; `steps/EmailStep.tsx`, `steps/EventStep.tsx` | `Modal` do antd cru em vez de `shared/components/ui/modal`; formulários sem `FormContainer` | Registrado (código commitado em `cc00b36`) |
| 🟢 | `apps/api/src/module/auth/repositories/implementations/magicLink.repository.ts:26` | O token do magic link é gravado e buscado em texto puro. Vale 30 minutos e uma vez só, mas quem ler o banco consegue entrar com um link ainda válido. Guardar um hash (sha256) fecha isso | Follow-up |
| 🟢 | `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.controller.ts:26` | O e-mail sai dentro da transação. Se o commit falhar depois do envio, o link chega apontando para um `magic_link` que não existe | Registrado |
| 🟢 | `signUpPasswordless.service.ts:32-46` | Dois cadastros simultâneos com o mesmo e-mail passam pela checagem e o segundo cai na constraint única de `user.email` com 500, não 409 | Registrado |
| 🟢 | `apps/api/src/shared/interceptors/logRequest.interceptor.ts:69` | O corpo das rotas públicas de auth (`/auth/magic-link`, `/auth/sign-up-passwordless`) vai para a tabela `log` com o `email` em claro. O token é mascarado. Já acontece com `/auth/sign-in` na `main` | Registrado |
| 🟢 | `apps/api/src/module/auth/useCases/createMagicLink/createMagicLink.service.ts:16-19,28` | Comentário dizendo que a classe "é um use case" e JSDoc que repete o código (`.claude/rules/code-comments.md` §1) | Corrigido |
| 🟢 | `apps/api/src/module/auth/useCases/signInByToken/signInByToken.service.ts:32` | Comentário falava em "janela de acesso de 7 dias"; com a D4 a janela é `min(7, plan.accessDays)` | Corrigido |
| 🟢 | `apps/web/src/shared/types/dtos/event/event.ts:66-69` | JSDoc citava um contador "X / N" que não existe (fora do corte) e "acesso +7d" fixo | Corrigido (comentários removidos) |
| 🟢 | `docs/contrato-trial-funnel.md` | Documento de pedido ao backend, anterior à implementação; parte do texto está desatualizada (ex.: "400/401" no verify). Três specs e o plano apontam para ele | Mantido |

### ✅ OK

- Migration `20260615010715_trial_event_and_magic_link`: só adiciona. `is_trial BOOLEAN NOT NULL DEFAULT false`
  é alteração de catálogo no Postgres 11 ou mais novo, sem reescrever `event`; `magic_link` nasce vazia. A API
  antiga continua funcionando durante a troca de container (o Prisma dela não lê a coluna e o default cobre o
  `INSERT`). O arquivo não foi editado depois do commit `5db25ed`, e o `.prisma`, o mapper e o DTO acompanham.
- Guards: `JwtAuthGuard` em `POST /event/:id/convert-to-paid`, `GET /plan/current` e `POST /event`. As quatro rotas
  de auth sem senha e o status são públicas de propósito. O guard do convidado não mudou. O webhook segue sem
  guard, como na `main` (D5, documentado no `PRE-PRODUCTION.md` §2).
- Dono do recurso: a conversão responde 404 para evento de outra conta (`convertToPaid.service.ts:34`), admin
  isento.
- Erros: todos por `throw` de subclasse de `GenericErrors`, mensagem em pt-BR, `code` como segundo argumento;
  o filtro só inclui `code` quando existe (`httpException.filter.ts:65`).
- Consumo do magic link com `updateMany` condicional (`magicLink.repository.ts:31-40`): só uma de duas trocas
  simultâneas emite sessão.
- Contagens do trial pela relação a partir do pai (`event.repository.ts:163-171`, `memory.repository.ts:84-92`),
  ainda via `this.manager()`, com comentário curto explicando por que contam linhas apagadas.
- Download confere os eventos de todas as memórias pedidas (`downloadMemories.service.ts:69-78`).
- Stub de e-mail registra só o assunto; a falha de envio registra assunto, `code` e `responseCode`.
- Web: chamadas novas passam por service; hooks novos usam `useApi()` (exceto o 🟢 acima); formulário de
  `/entrar` em RHF + Yup + `HookFormInput`; telas novas com variantes `dark:`; botões de envio com `isPending`.
- Nenhum comentário cita o fluxo de agents. Sem `console.log` novo.

## Correções aplicadas

| Arquivo | Mudança |
|---------|---------|
| `apps/api/src/module/auth/useCases/createMagicLink/createMagicLink.service.ts` | Removidos o bloco que dizia que a classe é um use case e o JSDoc de `execute` |
| `apps/api/src/module/auth/useCases/signInByToken/signInByToken.service.ts` | Comentário passa a dizer "quando a janela de acesso já passou", sem o "de 7 dias" |
| `apps/web/src/shared/types/dtos/event/event.ts` | Removidos os JSDoc de `isTrial` e `trialMemoryLimit` |
| `apps/web/src/shared/components/auth/AuthInitializer.tsx` | R1: o handler de `auth:session-expired` retorna cedo em rota pública, e `isPublicRoute` entrou nas dependências do efeito |
| `apps/web/src/app/(painel)/(public)/entrar/page.tsx` | R2: o botão "Receber link de acesso por e-mail" e o modo aberto por `?acesso=link` só aparecem quando `useSignUpPasswordlessStatus` devolve `enabled: true` |
| `apps/api/src/module/event/repositories/implementations/event.repository.ts` | R4: `memories: { where: { deletedAt: null } }` no `include` de `list` (`:88`) e `listForAdmin` (`:109`) |

As três primeiras só mexem em comentários. R1, R2 e R4 mudam comportamento e foram aplicadas por decisão do
usuário em 2026-10-29.

R1 em detalhe. Antes, qualquer 401 do `client` numa página do `(painel)` mostrava "Sessão expirada", limpava a
sessão e mandava para `/entrar`. Agora, em rota pública (`/entrar`, `/entrar/magic`, `/cadastro`), o 401 fica com a
própria tela. O interceptor do `client` continua apagando os cookies no 401. Efeito em `/entrar`: senha errada
não recarrega mais a página, e o toast "E-mail ou senha inválidos" fica visível.

R2 em detalhe. Enquanto o status carrega, ou se a chamada falhar, `/entrar` mostra só o login por senha, mesmo com
`?acesso=link`. Quando o status volta `enabled: true`, o modo link abre.

## Raio de impacto

### Contrato API ↔ Web

| Rota ou erro (`/v1`) | Consumidor na Web | Situação |
|----------------------|-------------------|----------|
| `GET /auth/sign-up-passwordless/status` (nova) | `AuthService.getSignUpPasswordlessStatus` → `useSignUpPasswordlessStatus` → `Home.tsx` | Tipado (`SignUpPasswordlessStatusResponse`) |
| `POST /auth/sign-up-passwordless` (nova; 403 `PASSWORDLESS_SIGNUP_DISABLED`, 409 `EMAIL_ALREADY_EXISTS`) | `useAuth.signUpPasswordless` → wizard → `ErrorStep` | Decide por `code` |
| `POST /auth/magic-link` (nova) | `useRequestMagicLink` → `ErrorStep` e `MagicLinkRequestForm` | Tipado `{ data: { sent } }` |
| `POST /auth/magic-link/verify` (nova; 401 `MAGIC_LINK_*`) | `/entrar/magic` | Tipado; a reação ao 401 corrigida em R1 |
| `GET /plan/current` (nova) | `PlanService.findCurrent` → `useFindCurrentPlan` → `confirmar-pagamento` | Tipado (`PlanDTO`) |
| `POST /event` com `isTrial` (403 `TRIAL_WEEKLY_LIMIT_REACHED`) | wizard | Decide por `code` |
| `POST /event/:id/convert-to-paid` (nova; 400 `EVENT_NOT_CONVERTIBLE`, 404 para dono errado) | `confirmar-pagamento` | Mostra a mensagem |
| `EventDTO.isTrial`, `trialMemoryLimit` | `shared/types/dtos/event/event.ts` | Opcionais na Web, sempre presentes na API |
| `POST /memory` (403 `TRIAL_MEMORY_LIMIT_REACHED`) e `POST /memory/download` (403 `DOWNLOAD_NOT_ALLOWED_ON_TRIAL`, 400 com evento ausente) | frente do convidado e painel | Mostram a mensagem |
| `{ message, statusCode, code? }` | `FormattedError.code` (inclusive no ramo de blob) | Retrocompatível |

Ordem de deploy: nada foi removido do contrato que a Web publicada usa. Se a Vercel publicar antes da API, o
status do cadastro responde 404, `isEnabled` fica indefinido e a home leva a `/entrar`; o pedido de link em
`/entrar` mostra o erro. As duas situações duram só até a API subir.

### Migration

Uma só, a da branch (`20260615010715_trial_event_and_magic_link`), avaliada em ✅ OK. O delta do `/develop` não
trouxe migration. Pendência que não bloqueia: a FK `magic_link_user_id_fkey` com `ON DELETE RESTRICT` impede a
exclusão física de conta que tenha magic link (achado 3 da §6 do plano).

### Dependência da `web-seo-baseline`

O item §5 que o trial acrescenta ao `docs/PRE-PRODUCTION.md` aponta para
`apps/web/src/app/(home)/components/Faq/faqItems.ts`, que é da feature de SEO e ainda não está commitado. Os
hunks do trial em `Home.tsx` não dependem do `Faq`.

## Carona da branch

### `2990c49` (hardening da API)

Sem bloqueante. O que muda para quem usa:

- 🟡 Soft delete em `memory`: a listagem de eventos passava a contar fotos apagadas, corrigido em R4. O soft
  delete também é o pré-requisito do item (f), que precisa enxergar as fotos apagadas.
- 🟢 Soft delete em `eventConfig` e `eventAccess`: as duas tabelas têm chave única (`event_id` e `url`), então
  recriar a mesma chave depois de um soft delete colidiria. Hoje nenhum fluxo apaga config ou acesso (o
  `AddAccessToEvent` atualiza o acesso no lugar).
- 🟢 `SALT_ROUNDS` 2 → 12: hash novo fica mais lento (na ordem de centenas de ms). Hash antigo com custo 2 continua
  válido e não é refeito no login.
- 🟢 `signIn` responde o mesmo 401 para e-mail inexistente e senha errada. Em `/entrar`, esse 401 passa pelo mesmo
  `auth:session-expired` de R1 e recarregava a página; com R1, a página fica e mostra o erro.
- ✅ Webhook idempotente, sem rebaixar pagamento aprovado, com `paidAt` e em transação: pré-requisito do (b).
- ✅ Log de requisição mascara senha e tokens; `HttpExceptionFilter` não repassa o corpo de erro do serviço externo.
- ✅ A troca de semântica de `ValidatedFutureDate`/`ValidatedPastDate` não tem consumidor em `src/`.
- ✅ `updateBulkMemory` em transação, `Aggregate.removeFromUpdated` e o spread do `deleteBulkMemory` corrigidos.

### `b371bb2` (mobile e Tailwind dinâmico)

Sem bloqueante. `FormContainer` passa a gerar `md:grid-cols-N` de verdade, então `EventForm` e `PlanForm` mudam
de 1 para 2 colunas no desktop. `ResponsiveImage` passa o tamanho por `style`; o botão de galeria do
`PhotoSelector` volta a ter estilo; `mobileNavbar` respeita a safe area; o `EventCard` trunca o nome; o modal
tem padding responsivo. Tudo visual, vai para a lista do `/test`.

## Conformidade com a spec

- (a) A spec diz "só aceita evento trial em rascunho". A implementação aceita `draft` e `pending_payment`: com
  checkout aberto devolve o mesmo evento, com checkout vencido cria outro. É a regra do plano (§4.3), coerente
  com o (b). Divergência registrada, não é erro.
- (c) e (d) A spec pede o CTA da home escondido enquanto o e-mail não estiver ativo, e isso está feito pela flag
  (D1). Com R2, o pedido de link em `/entrar` segue a mesma flag.
- O resto do corte, de (e) a (n) e a D4, bate com o código lido.

## Verificar no `/test`

Herdados do handoff, com o veredito da leitura:

1. Pré-requisito: `TRIAL_SIGNUP_ENABLED=true` no `apps/api/.env` e API reiniciada. Sem isso a home leva a `/entrar`.
2. Wizard por `code`: a leitura confirma (`ErrorStep.tsx:34-57`). Repro: §8.2 fluxo 2 do plano, com e-mail que já tem conta.
3. "Tentar novamente" sem 409 e sem "Voltar" depois da conta criada: a leitura confirma (`useTrialOnboarding.ts:34`,
   `TrialWizard/index.tsx:72`). Repro: §8.1, capa com tipo recusado; depois remover a capa e tentar de novo.
4. Capa comprimida antes do envio: o código chama `compressImage` (`useTrialOnboarding.ts:38-40`). Medir o tamanho do
   campo `image` com uma foto acima de 5 MB.
5. `/entrar` modo link: a leitura confirma Yup, confirmação genérica, "Entrar com senha", `?acesso=link` e o botão
   desabilitado com `isPending`. Medir duplo clique (uma requisição só).
6. `/entrar/magic`: a chamada única no Strict Mode está garantida por `startedRef` (`magic/page.tsx:29-33`). Com R1, o
   link reaberto deve ficar na tela "Este link de acesso é inválido ou já foi usado" com "Pedir um novo link", sem o
   toast "Sessão expirada". Repro: abrir o mesmo link duas vezes em `pnpm dev`; repetir com link vencido
   (`expires_at` no passado).
7. Home com a flag desligada ou a API fora do ar leva a `/entrar`; logado (cookie `accessToken`, inclusive em visita
   direta a `/`) leva a `/painel/eventos/cadastrar`. A leitura confirma (`Home.tsx:37-51`).
8. `confirmar-pagamento`: preço do `event_basic` antes do clique num trial `draft`, botão bloqueado carregando ou com
   erro, aviso de checkout pendente com "Voltar ao evento". A leitura confirma (`page.tsx:38-44,151-197,210`). Simular a
   falha derrubando a API depois de abrir o painel.
9. Trial `pending_payment` no painel: `/acessos` e `/detalhes` sem redirect, `EventCard` leva aos detalhes, banner com
   "Concluir pagamento"; evento pago comum em `pending_payment` continua indo para `confirmar-pagamento`. A leitura
   confirma (`[id]/layout.tsx:45`, `EventCard/index.tsx:17`, `TrialBanner/index.tsx:25`).
10. Webhook simulado: `expired` num trial volta a `draft` e "Publicar evento" cria sessão nova; `completed` publica, zera
    `is_trial` e libera o download. A leitura confirma (`processPayment.service.ts:69-86`). A rota da API não tem guard,
    então dá para chamar com `curl` direto.
11. Log sem credencial: o stub registra só o assunto (`nodemailer.service.ts:32-35`). O e-mail do corpo das rotas de auth
    aparece na tabela `log` pelo `LogRequestInterceptor`; isso já acontece no `sign-in` e não reprova o (j).
12. Telas novas em light e dark a 375 px: formulário e confirmação de `/entrar`, erro de `/entrar/magic`, estados do
    `ErrorStep`, bloco de preço e aviso de checkout pendente.
13. `TRIAL_ACCESS_EXPIRED` no celular antes do redirect do `eventClient` (§8.3 do plano).

Novos desta revisão:

14. R2: com `TRIAL_SIGNUP_ENABLED` desligada (ou a API fora do ar), `/entrar` e `/entrar?acesso=link` mostram só o login
    por senha, sem o botão "Receber link de acesso por e-mail". Com a flag ligada, o botão aparece e `?acesso=link` abre
    direto no formulário do link.
15. R1, efeito colateral em `/entrar`: senha errada mantém a página (sem recarregar), mostra o toast "E-mail ou senha
    inválidos" e não mostra "Sessão expirada". Conferir também que um 401 numa página privada (cookie `accessToken`
    vencido ou adulterado em `/painel/eventos`) continua levando a `/entrar` com "Sessão expirada".
16. R3, comportamento aceito: `curl -X POST /v1/event` com token de conta comum e `isTrial=true`, com a flag desligada,
    responde 200. Só registrar.
17. R4: apagar uma foto em `/detalhes` e voltar a `/painel/eventos`; o número no card cai junto.
18. Carona `b371bb2`: `EventForm` e `PlanForm` em duas colunas no desktop; botão de galeria do convidado com estilo;
    `EventCard` com nome longo a 375 px.
19. Suíte e2e completa (`pnpm test:e2e`), que o `/develop` não rodou inteira.

## Lacunas de teste

| Lacuna | Veredito |
|--------|----------|
| e2e do webhook `processPayment` (handoff) | Aberta, prioridade baixa: o unitário cobre as transições |
| e2e do 403 do cadastro sem senha com a flag desligada (handoff) | Aberta, prioridade baixa: o unitário cobre, e o `ConfigService` lê a flag no boot |
| e2e de `POST /memory/download` com eventos misturados (handoff) | Aberta, prioridade baixa: o unitário cobre |
| e2e da janela D4 contra o banco (handoff) | Aberta, prioridade baixa: é cálculo puro, coberto no unitário |
| Suíte e2e completa não rodada (handoff) | Aberta: o `/test` roda |
| `signInByToken.service.spec.ts` sem caso para `TrialAccessExpired` | Aberta (nova) |
| `findEventByIdForGuest` sem `*.service.spec.ts`; o `throw` de `TrialAccessExpired` não tem teste | Aberta (nova) |
| `createMagicLink.service` sem spec (link com `FRONTEND_URL`, validade de 30 minutos, envio do e-mail) | Aberta (nova) |
| `listEvents` sem e2e com memória apagada (R4: `totalMemories` não conta a apagada) | Aberta (nova), prioridade baixa: o objeto do teste é a consulta Prisma |

As correções desta revisão não fecham nenhuma lacuna. R1 e R2 são da Web, que não tem teste automatizado; R4 é uma
consulta Prisma sem e2e (linha nova na tabela).

## Decisões

Tomadas pelo usuário em 2026-10-29, sobre as perguntas da primeira passada desta revisão.

| # | Tema | Decisão | Onde está |
|---|------|---------|-----------|
| R1 | Tela de erro de `/entrar/magic` | Corrigir agora: o `AuthInitializer` ignora `auth:session-expired` em rota pública | Correções aplicadas; item 15 do "Verificar no `/test`" |
| R2 | Pedido de link em `/entrar` sem e-mail ativo | Botão e `?acesso=link` só com `useSignUpPasswordlessStatus` em `enabled` | Correções aplicadas; item 14 |
| R3 | Trial pela API com a flag desligada | Aceitar e levar ao BACKLOG como follow-up | Follow-ups |
| R4 | Memórias apagadas na listagem de eventos | Corrigir neste PR, em commit `fix(api)` próprio logo depois do commit de contagem de envios | Correções aplicadas; commit 7 |

Ficam para o gate de commit, depois da revisão da `web-seo-baseline`. O plano abaixo já as trata como condicionais:

| # | Tema | Recomendação |
|---|------|--------------|
| R5 | Renomear a branch | `git branch -m api/feat/trial-event-and-passwordless-auth` antes do primeiro commit. Sem nome que passe no regex, não se commita |
| R6 | Remover `.claude/agents/api-code-reviewer.md` e `web-code-reviewer.md` | Remover. Vêm dos repositórios antigos, dizem que a app "não é front-end" ou que "não existem `apps/api` nem Turbo", e repetem o `code-reviewer`, que já aplica o `docs/review-checklist.md`. Nada no repo aponta para eles |
| R7 | Histórico com commits "wip" (`7c02660`, `cc00b36`) | Merge commit na PR, não squash. Squash juntaria também os merges `5179a9e` e `205c993`, que trazem o histórico dos repositórios antigos |

## Follow-ups para o BACKLOG

Quem registra no `specs/BACKLOG.md` é o `/spec --sync`.

1. Trial só com a flag ligada (R3). `POST /v1/event` com `isTrial=true` cria trial para qualquer conta logada mesmo
   com `TRIAL_SIGNUP_ENABLED` desligada (`createEvent.service.ts:103-104,136-143`). Pela tela não há caminho (a home
   manda quem está logado ao cadastro pago), e o trial tem 10 fotos, sem download e 1 por semana. Se a flag tiver de
   desligar a feature inteira, o `createEvent` passa a recusar `isTrial` com ela desligada.
2. Hash do token do magic link. Gravar e buscar o sha256 do token em `magic_link.token`, para que uma leitura do
   banco não dê acesso com um link ainda válido.

## Lint, typecheck e testes

Rodados de novo depois de R1, R2 e R4, sem forçar o cache:

| Gate | Comando | Resultado |
|------|---------|-----------|
| API lint | `pnpm --filter @qinstante/api lint` | 0 problemas |
| API typecheck | `pnpm --filter @qinstante/api typecheck` | ok |
| API unit | `pnpm --filter @qinstante/api test` | 32 suítes, 170 testes passando |
| Web lint | `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos antigos (`paginationTable`, `useQueryParams`) |
| Web typecheck | `pnpm --filter @qinstante/web typecheck` | ok |
| Tudo | `pnpm check` | lint, typecheck e test 6 de 6 tarefas; build 3 de 3 (API e Web); saída 0 |

E2e não rodado aqui; é do `/test`.

## Plano de commits

Cobre o que está fora do índice e pertence ao trial, mais os itens compartilhados. Antes do primeiro commit,
`git diff --cached --stat` tem de sair vazio, e depois de cada commit `git show --stat --oneline HEAD` tem de
bater com a lista. O `pre-commit` roda ESLint e Prettier nos arquivos preparados, inclusive nos parcialmente
preparados; se o hook falhar, corrija e repita, sem pular o hook. Onde o plano diz `git add -p`, só entram os
hunks listados.

Antes do commit 1 (R5, condicional): `git branch -m api/feat/trial-event-and-passwordless-auth`.

### API

1. `test(api): let e2e helpers create isolated users and reuse the event_basic plan`
   - `apps/api/src/shared/test/helpers/getAuthenticatedUser.ts`
   - `apps/api/src/module/billing/repositories/tests/entities/fakePlan.ts`
2. `fix(api): keep the trial flag when an event is updated`
   - `apps/api/src/module/event/useCases/event/updateEvent/updateEvent.service.ts`
   - `apps/api/src/module/event/useCases/event/updateEvent/updateEvent.service.spec.ts`
3. `feat(api): return trials with a failed checkout to draft and keep them open to guests`
   - `apps/api/src/module/event/domain/event/event.ts`
   - `apps/api/src/module/webhook/useCases/payment/processPayment/processPayment.service.ts`
   - `apps/api/src/module/webhook/useCases/payment/processPayment/processPayment.service.spec.ts` (novo)
   - `apps/api/src/module/event/domain/event/services/validateEventAccess/validateEventAccess.service.ts`
   - `apps/api/src/module/event/domain/event/services/validateEventAccess/validateEventAccess.service.spec.ts`
4. `feat(api): convert only trials that are not published yet`
   - `apps/api/src/module/event/useCases/event/convertToPaid/convertToPaid.error.ts`
   - `apps/api/src/module/event/useCases/event/convertToPaid/convertToPaid.service.ts`
   - `apps/api/src/module/event/useCases/event/convertToPaid/convertToPaid.service.spec.ts`
   - `apps/api/src/module/event/useCases/event/convertToPaid/convertToPaid.controller.e2e-spec.ts` (novo)
5. `feat(api): limit trials per week, cap their guest window by the plan and fit slug suffixes`
   - `apps/api/src/shared/utils/consts.ts`
   - `apps/api/src/module/event/domain/event/eventSlug.ts`
   - `apps/api/src/module/event/repositories/event.repository.interface.ts`
   - `apps/api/src/module/event/repositories/implementations/event.repository.ts` com `git add -p`: só o hunk
     `@@ -160,6 +160,16 @@` (`countTrialsByUserIdSince`). Ficam de fora `@@ -85,7 +85,7 @@` e `@@ -106,7 +106,7 @@` (commit 7).
   - `apps/api/src/module/event/repositories/tests/repositories/fakeEvent.repository.ts`
   - `apps/api/src/module/event/useCases/event/createEvent/createEvent.error.ts`
   - `apps/api/src/module/event/useCases/event/createEvent/createEvent.service.ts`
   - `apps/api/src/module/event/useCases/event/createEvent/createEvent.service.spec.ts`
   - `apps/api/src/module/event/useCases/event/createEvent/createEvent.controller.e2e-spec.ts`
   - `apps/api/src/module/auth/useCases/signInByToken/signInByToken.service.ts`
6. `feat(api): count every trial upload, including hidden and deleted photos`
   - `apps/api/src/module/event/repositories/memory.repository.interface.ts`
   - `apps/api/src/module/event/repositories/implementations/memory.repository.ts`
   - `apps/api/src/module/event/repositories/tests/repositories/fakeMemory.repository.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/createMemory.error.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/createMemory.service.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/createMemory.service.spec.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/createMemory.controller.e2e-spec.ts`
7. `fix(api): leave deleted memories out of the event lists` (R4)
   - `apps/api/src/module/event/repositories/implementations/event.repository.ts` (os hunks restantes,
     `@@ -85,7 +85,7 @@` e `@@ -106,7 +106,7 @@`)
8. `fix(api): check every requested memory before allowing a trial download`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.service.ts`
   - `apps/api/src/module/event/useCases/memory/downloadMemories/downloadMemories.service.spec.ts`
9. `fix(api): consume each magic link only once under concurrent requests`
   - `apps/api/src/module/auth/domain/magicLink/magicLink.ts`
   - `apps/api/src/module/auth/repositories/magicLink.repository.interface.ts`
   - `apps/api/src/module/auth/repositories/implementations/magicLink.repository.ts`
   - `apps/api/src/module/auth/repositories/implementations/magicLink.repository.e2e-spec.ts` (novo)
   - `apps/api/src/module/auth/repositories/tests/repositories/fakeMagicLink.repository.ts`
   - `apps/api/src/module/auth/useCases/verifyMagicLink/verifyMagicLink.service.ts`
   - `apps/api/src/module/auth/useCases/verifyMagicLink/verifyMagicLink.service.spec.ts`
   - `apps/api/src/module/auth/useCases/verifyMagicLink/verifyMagicLink.controller.e2e-spec.ts` (novo)
   - `apps/api/src/module/auth/useCases/createMagicLink/createMagicLink.service.ts`
10. `fix(api): log only the subject and error codes when an e-mail is not sent`
    - `apps/api/src/shared/services/mail/implementations/nodemailer/nodemailer.service.ts`
    - `apps/api/src/shared/services/mail/implementations/nodemailer/nodemailer.service.spec.ts` (novo)
11. `feat(api): put passwordless sign-up behind TRIAL_SIGNUP_ENABLED and expose its status`
    - `apps/api/src/shared/config/configuration.ts`
    - `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.error.ts`
    - `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.service.ts`
    - `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.service.spec.ts`
    - `apps/api/src/module/auth/useCases/getSignUpPasswordlessStatus/` (pasta nova inteira)
    - `apps/api/src/module/auth/useCases/auth.module.ts`
12. `chore(api): wire TRIAL_SIGNUP_ENABLED into the env example, prod compose and e2e setup`
    - `apps/api/.env.example`
    - `apps/api/docker-compose.prod.yml`
    - `apps/api/jest.globalSetup-e2e.ts`
13. `test(api): cover passwordless sign-up and the magic link request over http`
    - `apps/api/src/module/auth/useCases/signUpPasswordless/signUpPasswordless.controller.e2e-spec.ts` (novo)
    - `apps/api/src/module/auth/useCases/requestMagicLink/requestMagicLink.controller.e2e-spec.ts` (novo)
14. `feat(api): expose the current plan price at GET /v1/plan/current`
    - `apps/api/src/module/billing/useCases/plan/findCurrentPlan/` (pasta nova inteira)
    - `apps/api/src/module/billing/useCases/plan/plan.module.ts`
15. `chore(api): name the local compose project so db:down stays inside it`
    - `apps/api/docker-compose.db.yml`
16. `docs(api): describe the error code and the mailpit in the api guides`
    - `apps/api/CLAUDE.md`
    - `apps/api/README.md`

### Web

17. `feat(web): read the api error code and slugify trial event names`
    - `apps/web/src/shared/utils/helpers/formattedError.ts`
    - `apps/web/src/shared/consts/apiErrorCodes.ts` (novo)
    - `apps/web/src/shared/store/useAuth.ts`
    - `apps/web/src/shared/utils/helpers/slugify.ts` (novo)
    - `apps/web/src/shared/utils/helpers/index.ts`
    - `apps/web/src/shared/types/dtos/event/event.ts`
18. `feat(web): add services and hooks for magic link, sign-up status and current plan`
    - `apps/web/src/lib/services/auth/schema.ts`
    - `apps/web/src/lib/services/auth/service.ts`
    - `apps/web/src/lib/services/auth/types.ts`
    - `apps/web/src/lib/services/plan/service.ts`
    - `apps/web/src/lib/services/plan/types.ts`
    - `apps/web/src/shared/hooks/useRequestMagicLink.ts` (novo)
    - `apps/web/src/shared/hooks/useSignUpPasswordlessStatus.ts` (novo)
    - `apps/web/src/shared/hooks/useFindCurrentPlan.ts` (novo)
19. `fix(web): retry the trial wizard without signing up again`
    - `apps/web/src/app/(home)/components/TrialWizard/index.tsx`
    - `apps/web/src/app/(home)/components/TrialWizard/useTrialOnboarding.ts`
    - `apps/web/src/app/(home)/components/TrialWizard/steps/EventStep.tsx`
    - `apps/web/src/app/(home)/components/TrialWizard/steps/ErrorStep.tsx` (novo)
    - `apps/web/src/app/(home)/components/TrialWizard/steps/SuccessStep.tsx`
    - `apps/web/src/shared/store/useMemory.ts`
20. `feat(web): request a magic link from the sign-in page when e-mail is on` (inclui R2)
    - `apps/web/src/app/(painel)/(public)/entrar/page.tsx` (todos os hunks são do trial)
    - `apps/web/src/app/(painel)/(public)/entrar/(components)/MagicLinkRequestForm/index.tsx` (novo)
    - `apps/web/src/app/(painel)/(public)/entrar/magic/page.tsx`
21. `fix(web): stop treating a 401 on a public page as an expired session` (R1)
    - `apps/web/src/shared/components/auth/AuthInitializer.tsx`
22. `feat(web): show the price before publishing and keep pending trials usable`
    - `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/confirmar-pagamento/page.tsx`
    - `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/layout.tsx`
    - `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/acessos/page.tsx`
    - `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/page.tsx`
    - `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(components)/EventCard/index.tsx`
    - `apps/web/src/shared/components/common/TrialBanner/index.tsx`
    - `apps/web/src/shared/components/common/TrialLimitsNotice/index.tsx`
23. `feat(web): open the trial wizard only when passwordless sign-up is on`
    - `apps/web/src/app/(home)/components/Home.tsx` com `git add -p`. O primeiro hunk (`@@ -6,13 +6,16 @@`) precisa de
      `s`: entra o pedaço com os três imports novos (`useClientRouter`, `useSignUpPasswordlessStatus`, `getCookie`);
      fica de fora o pedaço `-import { Collapse } from 'antd'` / `+import Faq from './Faq'`. Entra o hunk de
      `handleCreateEvent`. Fica de fora o hunk do bloco do FAQ (troca do `Collapse` por `<Faq />`).
24. `docs(web): describe the error code in the web guide`
    - `apps/web/CLAUDE.md` com `git add -p`: só o hunk `@@ -66,7 +66,7 @@` (linha do `FormattedError` com `code`). Os
      hunks `@@ -12`, `@@ -29`, `@@ -42` e `@@ -98` são da `web-seo-baseline`.

### Docs, tooling e artefatos

25. `docs(repo): document the trial event, magic link, error code and e-mail`
    - `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/GLOSSARY.md` (inteiros; todos os hunks são do trial)
    - `docs/feature-analysis-guide.md` com `git add -p`: hunks `@@ -120,10 +120,10 @@` e `@@ -168,8 +168,8 @@`. Fica de
      fora `@@ -182,7 +182,9 @@` (SEO).
    - `docs/review-checklist.md` com `git add -p`: hunks `@@ -74,11 +74,11 @@` e `@@ -252,7 +254,7 @@`. Fica de fora
      `@@ -147,7 +147,9 @@` (SEO).
    - `docs/PRE-PRODUCTION.md` com `git add -p`: hunks `@@ -39,21 +39,23 @@` (§2), `@@ -78,7 +80,7 @@` (§4) e
      `@@ -89,11 +91,31 @@` (§5 novo e renumeração do "Arquivar" para §6). Fica de fora `@@ -103,3 +125,29 @@` (§7, SEO).
26. `chore(claude): remove the per-app reviewer agents replaced by code-reviewer` (condicional a R6)
    - `git rm .claude/agents/api-code-reviewer.md .claude/agents/web-code-reviewer.md`
27. `docs(specs): add the trial and seo baseline specs and refresh the backlog`
    - `specs/BACKLOG.md`
    - `specs/trial-event-and-passwordless-auth.md` (novo)
    - `specs/web-seo-baseline.md` (novo)
    - `specs/research/seo-platform-requirements.md` (novo)
28. `docs(features): trial-event-and-passwordless-auth`
    - `docs/features/trial-event-and-passwordless-auth/` (`STATE.md`, `analyze/plan.md`, `develop/handoff.md`,
      `review/review.md`). Não inclui `docs/features/web-seo-baseline/`.

A varredura de segredo em `docs/features/trial-event-and-passwordless-auth/` e nos quatro arquivos de `specs/` não
achou senha, token, chave nem e-mail de pessoa real. Screenshots e `test/e2e/` estão no `.gitignore`.

Ficam no working tree para a revisão da `web-seo-baseline`: `apps/web/.env.example`, `apps/web/public/images/shared/qinstante-192.png`,
`apps/web/src/app/(home)/page.tsx`, `apps/web/src/app/(home)/components/Faq/`, os hunks de SEO de `Home.tsx`,
`apps/web/src/app/(event)/(private)/evento/[slug]/layout.tsx`, `entrar/layout.tsx`, `entrar/magic/layout.tsx`,
`cadastro/layout.tsx`, `apps/web/src/app/manifest.ts`, `apps/web/src/shared/seo/metadata.ts`,
`apps/web/src/shared/seo/structuredData.ts`, os hunks de SEO dos quatro arquivos de docs acima e
`docs/features/web-seo-baseline/`.

PR sugerida, para a `main`: `feat(api): trial event with passwordless sign-up, magic link and web seo baseline`,
com o check `CI ok` verde como condição de merge e merge commit (R7, condicional). A sincronização com o remoto só
acontece depois do último commit aprovado e do "sim" do usuário, com upstream em
`origin/api/feat/trial-event-and-passwordless-auth`.

## Commits realizados

Em 2026-10-29 o usuário aprovou o plano e pediu a execução em sequência, com conferência de cada commit (`git show --stat`) contra a lista do plano. Nenhum divergiu. A branch foi renomeada antes do primeiro commit para `api/feat/trial-event-and-passwordless-auth` (R5 aprovada). Na mesma rodada entraram também os 8 commits da `web-seo-baseline` (S1 a S8), intercalados na ordem do plano.

| hash | mensagem |
|------|----------|
| `61f01e6` | `test(api): let e2e helpers create isolated users and reuse the event_basic plan` |
| `20cbd83` | `fix(api): keep the trial flag when an event is updated` |
| `20cd02f` | `feat(api): return trials with a failed checkout to draft and keep them open to guests` |
| `96ea80f` | `feat(api): convert only trials that are not published yet` |
| `947d959` | `feat(api): limit trials per week, cap their guest window by the plan and fit slug suffixes` |
| `4f1218d` | `feat(api): count every trial upload, including hidden and deleted photos` |
| `69f3fb7` | `fix(api): leave deleted memories out of the event lists` |
| `23b193c` | `fix(api): check every requested memory before allowing a trial download` |
| `ada984c` | `fix(api): consume each magic link only once under concurrent requests` |
| `6a353ba` | `fix(api): log only the subject and error codes when an e-mail is not sent` |
| `7053484` | `feat(api): put passwordless sign-up behind TRIAL_SIGNUP_ENABLED and expose its status` |
| `fe1889c` | `chore(api): wire TRIAL_SIGNUP_ENABLED into the env example, prod compose and e2e setup` |
| `58018cd` | `test(api): cover passwordless sign-up and the magic link request over http` |
| `c224ae0` | `feat(api): expose the current plan price at GET /v1/plan/current` |
| `dc5564d` | `chore(api): name the local compose project so db:down stays inside it` |
| `5d72385` | `docs(api): describe the error code and the mailpit in the api guides` |
| `57d6374` | `feat(web): read the api error code and slugify trial event names` |
| `0fd5cdf` | `feat(web): add services and hooks for magic link, sign-up status and current plan` |
| `dbf3060` | `fix(web): retry the trial wizard without signing up again` |
| `9c52dd8` | `feat(web): request a magic link from the sign-in page when e-mail is on` |
| `381a626` | `fix(web): stop treating a 401 on a public page as an expired session` |
| `f3b3597` | `feat(web): show the price before publishing and keep pending trials usable` |
| `17c6aa9` | `feat(web): open the trial wizard only when passwordless sign-up is on` |
| `23576d5` | `docs(web): describe the error code in the web guide` |
| `7c0e038` | `docs(repo): document the trial event, magic link, error code and e-mail` |
| `dfb9e64` | `chore(claude): remove the per-app reviewer agents replaced by code-reviewer` |
| `931d4f5` | `docs(specs): add the trial and seo baseline specs and refresh the backlog` |

O commit `docs(features)` desta feature ficou para o fim do `/test`, por decisão do usuário, para levar os artefatos de teste junto. Os commits estão **só locais**: o push será perguntado depois desse último commit.

## Revisão da rodada de correção (pós-`/test`)

- **Data:** 2026-10-29
- **Branch:** `api/feat/trial-event-and-passwordless-auth` (regex `branch OK`), com os 35 commits do plano anterior.
- **Escopo:** só o working tree. Entram a rodada de correção do `/develop` (seção "Rodada de correção (pós-`/test`)"
  do [`handoff.md`](../develop/handoff.md)) e os testes que o `/test` deixou sem commit (§"Testes criados ou
  alterados" do [`report.md`](../test/report.md)). Nenhum arquivo da `web-seo-baseline` mudou nesta rodada.

### Achados

| Sev. | Arquivo:linha | Problema | Ação |
|------|---------------|----------|------|
| 🟡 | `apps/web/src/shared/context/EventContext.tsx:117-134`; `apps/api/src/module/auth/useCases/signInByToken/signInByToken.service.ts:50`; `apps/api/src/module/event/domain/event/services/validateEventAccess/validateEventAccess.service.ts:40` | A frase "O período de acesso deste evento de demonstração terminou." só aparece quando o convidado abre o link com `?t=`, porque é o `signInByToken` que confere o trial antes do `validateEventAccess`. Quem volta por `/evento/<slug>` (o `?t=` sai da URL depois do primeiro acesso) não recebe o `code`: o `eventToken` e o cookie vencem em `availableUntil`, e o `JwtEventAuthGuard` recusa com 401 sem `code` no mesmo instante em que o `findEventByIdForGuest` lançaria `TRIAL_ACCESS_EXPIRED` (`findEventByIdForGuest.service.ts:23-26`). Esse ramo do service não chega ao HTTP. O critério do `/test` fala em "abrir o link do trial" e passa pelo caminho do `?t=`; o item do handoff que espera a frase também pelo cookie não vai se confirmar | Follow-up 9; item 3 do "Verificar no `/test`" corrigido |
| 🟢 | `deleteMemory.controller.e2e-spec.ts`, `deleteBulkMemory.controller.e2e-spec.ts` | A troca das asserções para soft delete (feita pelo `/test`) e o evento do próprio usuário nos casos de sucesso (feito pelo `/develop`) estão nos mesmos hunks. Não dá para separar em dois commits sem que um deles quebre | Os dois arquivos entram inteiros nos commits de posse |
| 🟢 | branch, antes desta rodada | Os dois e2e de delete ainda conferiam exclusão física (`toBeNull()`, `toHaveLength(0)`). Desde o soft delete em `memory` (`2990c49`), o job `api-e2e` do CI falharia nessa branch. Os commits 5 e 6 abaixo fecham isso | Registrado; depende dos commits desta rodada |
| 🟢 | `apps/web/src/app/(painel)/(public)/entrar/page.tsx:167` | O `Button` é o do antd, que fixa a altura pelo tamanho. A quebra em duas linhas a 320 px (`whitespace-normal`) só fica dentro da borda se a altura acompanhar; não dá para confirmar lendo | Item 2 do "Verificar no `/test`" |
| 🟢 | `apps/web/src/shared/utils/helpers/formattedError.ts:19,90` | `isNetworkError` vale para qualquer erro do axios sem resposta: queda de rede, timeout e requisição cancelada. Nenhuma tela cancela requisição hoje (as `queryFn` não repassam `signal`), então o efeito é só o texto em pt-BR | Registrado |

Nenhum bloqueante.

### ✅ OK

- Posse no delete: `DELETE /memory/:id` e `POST /memory/delete-bulk` seguem com `@UseGuards(JwtAuthGuard)`. `userId` e
  `isAdmin` vêm do `@GetUser()`; o `ValidatedBody` usa `whitelist: true` e descarta os dois se vierem no corpo
  (`deleteBulkMemory.dto.ts` só valida `memoryIds`). Recurso alheio responde 404 nas duas rotas, com a mesma mensagem
  de recurso inexistente. No lote, uma memória de outro dono recusa o lote inteiro antes de apagar arquivo no S3
  (`deleteBulkMemory.service.ts:44-46`). Admin não passa pela checagem. Evento apagado conta como não encontrado.
- Erros: `DeleteMemoryErrors.MemoryNotFound` (novo) e `DeleteBulkMemoryErrors.MemoriesNotFound` estendem
  `GenericErrors.NotFound`, mensagens em pt-BR. `DownloadMemoriesErrors.MemoriesNotFound` é outra classe e continua 400.
- Contrato: o 400 do lote com memória inexistente virou 404. O único consumidor na Web é
  `useMemoryCrud.deleteBulkMemoryMutation` (`apps/web/src/shared/hooks/useMemoryCrud.ts:32-39`), que mostra
  `handleClientError(error)` num toast e não olha o status. `DELETE /memory/:id` não tem tela consumidora. Nenhum tipo
  da Web muda.
- Helper compartilhado: só o ramo "erro do axios sem resposta" de `FormattedError.formatMessage` e de
  `handleClientError` mudou. Nenhum código compara o texto da mensagem (`grep` por `Network Error`, `ERR_NETWORK`,
  `.message ===`, `message.includes`). Os dois clientes axios (`client.ts`, `event.ts`) já rejeitam com
  `FormattedError`, então a frase em pt-BR passa a valer no painel, no convidado e no wizard.
- Trial vencido pelo `?t=`: o `code` chega pelo `FormattedError` do `eventClient`; o toast e o `EventRedirect` usam a
  frase própria; os outros erros mantêm o texto genérico (`DEFAULT_MESSAGE` igual ao anterior).
- Contraste: o texto de `/entrar/magic`, de `MagicLinkRequestForm` e do aviso da galeria ganhou superfície própria
  (`bg-white` no claro, `matte-black` no escuro), com variantes `dark:` dos tokens do tema e sem cor crua. O comentário
  em `MagicLinkRequestForm` explica o porquê (fundo dourado médio no escuro), como manda o
  `.claude/rules/code-comments.md`.
- Testes do `/test`: unitários com fakes e o e2e de `listEvents` cobrindo a consulta Prisma do R4. Nenhum segredo nos
  arquivos de teste (a URL `https://app.qinstante.test` é fictícia).

### Correções aplicadas

Nenhuma. O diff não trouxe problema claro para corrigir nesta revisão; o achado 🟡 depende de mudar o guard do
convidado e ficou como follow-up.

### Verificar no `/test` (rodada de correção)

1. Contraste a 375 px, claro e escuro, com `getComputedStyle`: erro de `/entrar/magic` (link vencido e link
   reaberto), descrição e confirmação de `/entrar?acesso=link`, aviso "Evento de demonstração" na galeria de um trial.
   Valores esperados na tabela de contraste do handoff.
2. "Receber link de acesso por e-mail" a 375 px e a 360 px: uma linha, dentro da borda. A 320 px: duas linhas e as
   duas dentro do botão. Se o texto vazar por cima ou por baixo, falta `h-auto` no botão.
3. Trial vencido pelo link com `?t=` (`available_until` no passado): toast e tela com "O período de acesso deste
   evento de demonstração terminou." e a contagem até a home. Pelo cookie (`/evento/<slug>` sem `?t=`), o esperado é o
   texto genérico (achado 🟡, follow-up 9); não reprova o critério, que fala em abrir o link.
4. Erro de rede no wizard: bloquear `POST /api/v1/event` no navegador (offline ou requisição abortada, não derrubar a
   API). Esperado: "Não foi possível criar seu evento agora. Verifique sua conexão e tente novamente." e "Tentar
   novamente".
5. Erro de rede fora do wizard, do mesmo jeito: uma requisição do painel e um envio de foto do convidado. Esperado:
   toast "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente." Com a API derrubada, o
   proxy da Web responde 500 com "fetch failed" e esse texto não aparece (follow-up 2).
6. "Publicar evento" com `/plan/current` falhando: opacidade 0.5 no claro e no escuro, e o clique não gera requisição.
7. Confirmação do wizard com "Se existir uma conta com …".
8. Apagar fotos em `/detalhes` como dono: 204 e a contagem cai. Como admin, num evento de outra conta: 204. Por
   `curl`, com token de outra conta: 404 e nada apagado (o e2e já cobre).
9. Suíte e2e completa em série (`--runInBand`), já com os dois e2e de delete atualizados.

### Follow-ups para o BACKLOG

Somam-se aos dois da primeira passada. Quem registra no `specs/BACKLOG.md` é o `/spec --sync`.

1. Contraste dos tokens do design system abaixo de 4.5:1: texto do botão primário (`snow-white` sobre `soft-gold`,
   2.32:1 no claro e 3.35:1 no escuro), texto do botão secundário (`soft-gold` sobre branco, 2.42:1) e título e rótulos
   sobre `champagne-dark` (3.12:1). Aparecem em todas as telas públicas e no painel. Decisão do usuário.
2. Proxy da Web com a API fora do ar: `apps/web/src/app/api/v1/[...path]/route.ts` responde 500 com a mensagem do
   Node ("fetch failed"), que chega em inglês às telas porque há resposta e o `isNetworkError` não se aplica.
3. Rotas de memória do organizador sem checagem de dono: `PUT /memory/:id`, `PUT /memory/bulk` e `GET /memory/:id`.
4. `POST /memory/download` sem guard (`TODO(security)` no controller; `docs/PRE-PRODUCTION.md` §3).
5. Editar evento pelo painel responde 400 "usuário informado não é válido" para organizador comum, também em evento
   pago. Reproduzir na `main` antes de corrigir.
6. `EventForm` deriva o slug sem tirar acento (`toLowerCase().replace(/ /g, '-')`); o `slugify` do wizard resolve.
7. Avisos de hidratação em dev: id do embed do Instagram na home e `<div>` dentro de `<p>` no `subTitle` do
   `Container` em `/acessos`.
8. "1 fotos" no `EventCard`.
9. Frase do trial vencido também para quem volta por `/evento/<slug>`. Hoje o `JwtEventAuthGuard` recusa com 401
   sem `code` antes do `findEventByIdForGuest`, e o `eventToken` vence em `availableUntil`. Uma saída é o
   `validateEventAccess` (ou o guard) responder `TRIAL_ACCESS_EXPIRED` para trial fora da janela.

### Lint, typecheck e testes

`pnpm check`, sem `--force`, sobre o working tree desta rodada:

| Gate | Resultado |
|------|-----------|
| `@qinstante/api` lint e typecheck | ok (do cache do turbo, mesmo tree da última rodada do `/develop`) |
| `@qinstante/api` test | 34 suítes, 190 testes passando |
| `@qinstante/web` lint | 0 erros, 2 avisos antigos (`paginationTable`, `useQueryParams`) |
| `@qinstante/web` typecheck | ok |
| `turbo run lint typecheck test` | 6 de 6 tarefas (5 do cache) |
| `turbo run build` | 3 de 3 tarefas (2 do cache), saída 0 |

E2e não rodado aqui; é do `/test`. O `/develop` registrou 47 de 47 em série.

### Plano de commits (rodada de correção)

`git diff --cached --stat` sai vazio. Todos os arquivos entram inteiros; nenhum precisa de `git add -p`. Os commits
`docs(features)` das duas features continuam para o fim, depois do re-teste.

API:

1. `test(api): cover the expired trial window on guest sign-in by token`
   - `apps/api/src/module/auth/useCases/signInByToken/signInByToken.service.spec.ts`
2. `test(api): cover the guest event lookup and its expired trial window`
   - `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.service.spec.ts` (novo)
3. `test(api): cover magic link creation, expiry and e-mail`
   - `apps/api/src/module/auth/useCases/createMagicLink/createMagicLink.service.spec.ts` (novo)
4. `test(api): prove the event lists leave deleted memories out`
   - `apps/api/src/module/event/useCases/event/listEvents/listEvents.controller.e2e-spec.ts` (novo)
5. `fix(api): let only the event owner or an admin delete a memory`
   - `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.controller.ts`
   - `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.service.ts`
   - `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.module.ts`
   - `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.error.ts` (novo)
   - `apps/api/src/module/event/useCases/memory/deleteMemory/dto/deleteMemory.dto.ts` (novo)
   - `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.service.spec.ts`
   - `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.controller.e2e-spec.ts`
6. `fix(api): delete memories in bulk only from events the user owns`
   - `apps/api/src/module/event/useCases/memory/deleteBulkMemory/deleteBulkMemory.controller.ts`
   - `apps/api/src/module/event/useCases/memory/deleteBulkMemory/deleteBulkMemory.service.ts`
   - `apps/api/src/module/event/useCases/memory/deleteBulkMemory/deleteBulkMemory.module.ts`
   - `apps/api/src/module/event/useCases/memory/deleteBulkMemory/deleteBulkMemory.error.ts`
   - `apps/api/src/module/event/useCases/memory/deleteBulkMemory/dto/deleteBulkMemory.dto.ts`
   - `apps/api/src/module/event/useCases/memory/deleteBulkMemory/deleteBulkMemory.service.spec.ts`
   - `apps/api/src/module/event/useCases/memory/deleteBulkMemory/deleteBulkMemory.controller.e2e-spec.ts`

Web:

7. `fix(web): show a portuguese message when a request gets no response`
   - `apps/web/src/shared/utils/helpers/formattedError.ts`
   - `apps/web/src/shared/utils/helpers/handleClientError.ts`
8. `fix(web): keep the trial wizard copy on network errors and align the link confirmation`
   - `apps/web/src/app/(home)/components/TrialWizard/useTrialOnboarding.ts`
   - `apps/web/src/app/(home)/components/TrialWizard/steps/ErrorStep.tsx`
9. `fix(web): tell guests when the access period of a demo event has ended`
   - `apps/web/src/shared/consts/apiErrorCodes.ts`
   - `apps/web/src/shared/context/EventContext.tsx`
   - `apps/web/src/shared/components/common/eventRedirect/index.tsx`
10. `fix(web): raise text contrast on the magic link screens and the guest demo notice`
    - `apps/web/src/app/(painel)/(public)/entrar/magic/page.tsx`
    - `apps/web/src/app/(painel)/(public)/entrar/(components)/MagicLinkRequestForm/index.tsx`
    - `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx`
11. `fix(web): fit the magic link button on small phones`
    - `apps/web/src/app/(painel)/(public)/entrar/page.tsx`
12. `fix(web): dim the publish button while it is disabled`
    - `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/confirmar-pagamento/page.tsx`

Depois do re-teste: `docs(features): trial-event-and-passwordless-auth` e `docs(features): web-seo-baseline`. Antes
desses dois, varrer `docs/features/**` por segredo. Hoje os únicos e-mails nos artefatos de teste são de contas de QA
no domínio fictício `qinstante.test`. Screenshots e `test/e2e/` estão no `.gitignore`.

### Commits realizados (rodada de correção)

(preenchido pelo orquestrador do `/review`)

### Commits da rodada de correção

Em 2026-10-29 o usuário aprovou os 12 commits da rodada e pediu a execução em sequência, com conferência de cada um (`git show --stat`) contra a lista do plano. Nenhum divergiu.

| hash | mensagem |
|------|----------|
| `c1f900c` | `test(api): cover the expired trial window on guest sign-in by token` |
| `40b77eb` | `test(api): cover the guest event lookup and its expired trial window` |
| `110f051` | `test(api): cover magic link creation, expiry and e-mail` |
| `ef0c29d` | `test(api): prove the event lists leave deleted memories out` |
| `473dd7a` | `fix(api): let only the event owner or an admin delete a memory` |
| `286bc6e` | `fix(api): delete memories in bulk only from events the user owns` |
| `cb38b01` | `fix(web): show a portuguese message when a request gets no response` |
| `5113f8a` | `fix(web): keep the trial wizard copy on network errors and align the link confirmation` |
| `789efe4` | `fix(web): tell guests when the access period of a demo event has ended` |
| `1577773` | `fix(web): raise text contrast on the magic link screens and the guest demo notice` |
| `8c8f9b5` | `fix(web): fit the magic link button on small phones` |
| `34dcefd` | `fix(web): dim the publish button while it is disabled` |

Commits só locais. O `docs(features)` das duas features e a pergunta do push ficam para depois do reteste.
