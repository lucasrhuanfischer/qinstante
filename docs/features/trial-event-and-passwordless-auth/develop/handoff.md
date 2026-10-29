# Handoff do `/develop`: evento trial e conta sem senha

- **Plano:** [`../analyze/plan.md`](../analyze/plan.md)
- **Data:** 2026-10-22 (rodada 2 em 2026-10-29: projeto do compose e consumo atômico do magic link; rodada de correção pós-`/test` em 2026-10-29, na última seção)
- **Escopo:** só o delta do plano, de (a) a (n) mais a D4. O caminho feliz que o plano marca como "Na branch" foi conferido, não reescrito.
- **Working tree:** nada commitado, nenhuma branch criada.

## Incidente no ambiente local (resolvido)

Para rodar os e2e eu subi o Postgres com `pnpm db:up` e, no fim, derrubei com `pnpm db:down`. Esse script roda `docker compose -f docker-compose.db.yml down --remove-orphans`, e o compose da API não declarava `name:`, então o projeto se chamava `api` (nome da pasta). Três containers de outro repositório estavam no mesmo projeto `api` (`comanda10-database`, `comanda10-redis` e `comanda10-rabbitmq`, criados a partir de um workspace do comanda10 que já não existe), e o `--remove-orphans` apagou os três. Instrumento: `docker events --filter event=destroy`.

Como ficou:

- O orquestrador recriou os três containers. O Postgres voltou ligado ao bind mount, com os dados; RabbitMQ e Redis voltaram vazios.
- `apps/api/docker-compose.db.yml` ganhou `name: qinstante`. `docker compose -f apps/api/docker-compose.db.yml config` mostra `name: qinstante`. Na rodada 2, `pnpm db:up` e `pnpm db:down` criaram e removeram só `events_mvp-database`, `events_mvp-mailpit` e a rede `qinstante_default`; `docker ps -a` depois do `down` mostra os três containers do comanda10 de pé.
- O volume anônimo `9608fa6c…`, do meu `events_mvp-database` da rodada 1, continua órfão; é só o banco descartável do e2e.

## Blueprint → arquivos

### API

| Item | O que mudou | Arquivos |
|------|-------------|----------|
| `Event.endTrial` | Desliga `isTrial` e, com `accessDays > 0`, recalcula `availableUntil`. O setter `isTrial` saiu; quem tira o trial passa por `endTrial` | `module/event/domain/event/event.ts` |
| (n) | `updateEvent` repassa `isTrial` ao recriar o `Event` | `useCases/event/updateEvent/updateEvent.service.ts` (+ spec) |
| (a) | Conversão só de trial em `draft` ou `pending_payment`; evento alheio responde 404 (`NotEventOwner` removida); checkout aberto = pagamento `pending` com `paymentUrl`; plano gratuito publica e chama `endTrial` | `useCases/event/convertToPaid/convertToPaid.{service,error}.ts` (+ spec reescrita, + e2e novo) |
| (b) | Webhook devolve trial a `draft` em `expired` e `async_payment_failed`; aprovação usa `endTrial`. `validateEventAccess` aceita trial em `draft` e `pending_payment` | `module/webhook/.../processPayment.service.ts` (+ spec nova); `domain/event/services/validateEventAccess/validateEventAccess.service.ts` (+ spec) |
| (e) | 1 trial por conta comum em 7 dias, contando apagados; admin isento | `createEvent.service.ts`, `createEvent.error.ts` (`TrialWeeklyLimitReached`), `shared/utils/consts.ts` (`TRIAL_CREATION_WINDOW_DAYS`, `MAX_TRIALS_PER_WINDOW`), `event.repository{.interface,}.ts` (`countTrialsByUserIdSince`), `fakeEvent.repository.ts` |
| D4 | Janela do trial = fim do dia de `endAt + min(7, plan.accessDays)`; sem plano ou `accessDays` nulo ou < 1, 7 | `createEvent.service.ts` (`resolveTrialAccessDays`) |
| (f) | `countByEventId` virou `countUploadsByEventId`, contado pela relação a partir do evento (inclui apagadas e ocultas); mensagem do teto em linguagem de convidado | `memory.repository{.interface,}.ts`, `fakeMemory.repository.ts`, `createMemory.{service,error}.ts` (+ spec, + caso e2e) |
| (h) | Sufixo do slug cabe nos 50 caracteres, sem `-`/`_` antes do sufixo; `EVENT_SLUG_MAX_LENGTH` exportado | `createEvent.service.ts` (`withSuffix`), `domain/event/eventSlug.ts` |
| (k) | Download busca os eventos distintos das memórias com `findByIds`; evento faltando = `MemoriesNotFound`; qualquer trial = 403 | `downloadMemories.service.ts` (+ spec) |
| (j) | Stub do e-mail registra só o assunto; falha de envio registra assunto, `code` e `responseCode` | `shared/services/mail/implementations/nodemailer/nodemailer.service.ts` (+ spec nova) |
| (d) | Flag `trial.signupEnabled` (`TRIAL_SIGNUP_ENABLED === 'true'`); cadastro sem senha recusa com 403; use case novo de status | `shared/config/configuration.ts`, `signUpPasswordless.{service,error}.ts` (+ spec), `useCases/getSignUpPasswordlessStatus/*` (novo, com spec), `useCases/auth.module.ts` |
| (g) | `GET /v1/plan/current` devolve o `event_basic` habilitado | `billing/useCases/plan/findCurrentPlan/*` (novo, com spec e e2e), `plan.module.ts` (registrado antes do `FindPlanByIdModule`) |
| (l) e2e | Cinco arquivos novos e dois casos novos (lista em Validação) | ver Validação |
| Ambiente | `TRIAL_SIGNUP_ENABLED=true` no exemplo e `pnpm db:up` corrigido; variável mapeada no compose de produção; flag forçada no e2e | `apps/api/.env.example`, `apps/api/docker-compose.prod.yml`, `apps/api/jest.globalSetup-e2e.ts` |
| Magic link de uso único | A troca do token marca o link como usado com um `UPDATE` condicional (`consumed_at IS NULL` e `expires_at` no futuro) e só emite a sessão se a contagem afetada for 1. Quem perde a corrida recebe `MAGIC_LINK_INVALID` (ou `MAGIC_LINK_EXPIRED`, se o link venceu no meio). O método `consume()` da entidade saiu: o consumo só acontece no repositório | `auth/repositories/magicLink.repository.interface.ts` (`consumeIfAvailable`), `auth/repositories/implementations/magicLink.repository.ts` (+ `magicLink.repository.e2e-spec.ts` novo), `auth/repositories/tests/repositories/fakeMagicLink.repository.ts`, `auth/domain/magicLink/magicLink.ts`, `useCases/verifyMagicLink/verifyMagicLink.service.ts` (+ spec) |
| Compose local | `name: qinstante` para o `pnpm db:down` não alcançar containers de outro repositório | `apps/api/docker-compose.db.yml` |
| Helpers de teste | `getAuthenticatedUser(userId?)` cria usuário próprio quando recebe um id; `upsertEventBasicPlan()` cria ou reaproveita o `event_basic` (tipo único, schema compartilhado entre arquivos e2e) | `shared/test/helpers/getAuthenticatedUser.ts`, `billing/repositories/tests/entities/fakePlan.ts` |

### Web

| Item | O que mudou | Arquivos |
|------|-------------|----------|
| Base (i) | `FormattedError.code` (inclusive no ramo de blob); `API_ERROR_CODES`; `useAuth.signUpPasswordless` relança o erro original | `shared/utils/helpers/formattedError.ts`, `shared/consts/apiErrorCodes.ts` (novo), `shared/store/useAuth.ts` |
| (h) | `slugify()` com NFKD, `&` → `e`, base de até 40 caracteres e reserva `evento` | `shared/utils/helpers/slugify.ts` (novo), `helpers/index.ts`, `TrialWizard/useTrialOnboarding.ts` |
| (i) | Nova tentativa não refaz o cadastro; capa comprimida com `useMemory.compressImage`; estado de erro decidido por `code` | `TrialWizard/useTrialOnboarding.ts`, `TrialWizard/index.tsx`, `TrialWizard/steps/ErrorStep.tsx` (novo), `TrialWizard/steps/EventStep.tsx` ("Voltar" some depois da conta criada) |
| (c) | Texto da tela de sucesso; modo "link" em `/entrar` (também por `?acesso=link`); formulário com Yup; `/entrar/magic` chama a verificação uma vez e traduz `MAGIC_LINK_*` com "Pedir um novo link" | `steps/SuccessStep.tsx`, `entrar/page.tsx`, `entrar/(components)/MagicLinkRequestForm/index.tsx` (novo), `entrar/magic/page.tsx`, `lib/services/auth/{service,types,schema}.ts`, `shared/hooks/useRequestMagicLink.ts` (novo) |
| (d) | Home consulta o status e só abre o wizard com a flag ligada; senão `push('/entrar')` | `(home)/components/Home.tsx` (só imports e `handleCreateEvent`), `shared/hooks/useSignUpPasswordlessStatus.ts` (novo), `lib/services/auth/{service,types}.ts` |
| (g) | Preço do plano vigente em trial `draft`; botão bloqueado carregando ou com erro; aviso de checkout pendente com "Voltar ao evento" | `confirmar-pagamento/page.tsx`, `shared/hooks/useFindCurrentPlan.ts` (novo), `lib/services/plan/{service,types}.ts` |
| (b) | Trial em `pending_payment` não é mandado para `confirmar-pagamento`; `EventCard` leva aos detalhes; banner com "Concluir pagamento" | `eventos/(pages)/[id]/layout.tsx`, `eventos/(components)/EventCard/index.tsx`, `shared/components/common/TrialBanner/index.tsx`, `[id]/acessos/page.tsx`, `[id]/detalhes/page.tsx` |
| (f) | "Até 10 fotos enviadas no total" | `shared/components/common/TrialLimitsNotice/index.tsx` |

### Docs (m)

`docs/GLOSSARY.md` (trial, conta sem senha, magic link, `availableUntil`, status, `code` do erro, `x-api-secret`), `docs/ARCHITECTURE.md` (públicos, domínio `auth`, `code`, webhook sem guard, fluxo do trial com coluna na tabela do webhook, Mailpit, e-mail SMTP, `TRIAL_SIGNUP_ENABLED`), `docs/PRE-PRODUCTION.md` (§2 corrigido, §4 reescrito, §5 novo "Ligar o evento trial" com as caixas do FAQ e do `access_days`, "Arquivar" passou a §6), `AGENTS.md`, `CLAUDE.md`, `README.md`, `apps/api/README.md`, `apps/api/CLAUDE.md`, `apps/web/CLAUDE.md` (linha do erro), `docs/feature-analysis-guide.md` (linhas 123-125 e 172) e `docs/review-checklist.md` (linhas 77-80 e a nota do Mailpit).

## Migration

Nenhuma. O delta usa `is_trial`, `created_at` e `deleted_at`, que já existem; `20260615010715_trial_event_and_magic_link` não foi tocada. Nada aplicado no banco local de dev (o e2e cria e apaga um schema próprio).

## Contrato

| Rota (`/v1`) | Mudança | Consumidor na Web |
|--------------|---------|-------------------|
| `GET /auth/sign-up-passwordless/status` (pública) | Nova; `{ data: { enabled } }` | `AuthService.getSignUpPasswordlessStatus` → `useSignUpPasswordlessStatus` → `Home.tsx` |
| `POST /auth/sign-up-passwordless` | 403 `PASSWORDLESS_SIGNUP_DISABLED` com a flag desligada | wizard (`ErrorStep`) |
| `POST /auth/magic-link` | Sem mudança na API; a Web passou a tipar `{ data: { sent } }` | `useRequestMagicLink` (wizard e `/entrar`) |
| `GET /plan/current` (`JwtAuthGuard`) | Nova; `PlanDTO` | `PlanService.findCurrent` → `useFindCurrentPlan` → `confirmar-pagamento` |
| `POST /event` | 403 `TRIAL_WEEKLY_LIMIT_REACHED`; `availableUntil` do trial pela D4 | wizard |
| `POST /event/:id/convert-to-paid` | 400 `EVENT_NOT_CONVERTIBLE`; dono errado passa de 401 a 404 | `confirmar-pagamento` (só mostra a mensagem) |
| `POST /memory` | Mensagem do 403 `TRIAL_MEMORY_LIMIT_REACHED`; conta envios apagados e ocultos | frente do convidado (mostra a mensagem) |
| `POST /memory/download` | 400 `MemoriesNotFound` quando falta evento; 403 com qualquer trial | painel e galeria (mostram a mensagem) |
| `POST /webhook/payment/process-payment` | Trial volta a `draft` em `expired`/`async_payment_failed` | nenhum |

## Erros novos

| Classe | HTTP | `code` | Mensagem | Reação na Web |
|--------|------|--------|----------|---------------|
| `SignUpPasswordlessErrors.SignUpDisabled` | 403 | `PASSWORDLESS_SIGNUP_DISABLED` | O cadastro só com e-mail não está disponível no momento. | wizard mostra "O teste grátis está indisponível agora." e "Entrar" |
| `CreateEventErrors.TrialWeeklyLimitReached` | 403 | `TRIAL_WEEKLY_LIMIT_REACHED` | Você já criou um evento de teste nos últimos 7 dias. | wizard mostra o aviso e "Ir para o painel" |
| `ConvertToPaidErrors.EventNotConvertible` | 400 | `EVENT_NOT_CONVERTIBLE` | Este evento já foi publicado ou não é um evento de teste. | toast com a mensagem |
| `FindCurrentPlanErrors.PlanNotFound` | 404 | | Nenhum plano disponível no momento | `confirmar-pagamento` diz que não carregou o valor e bloqueia o botão |
| `CreateMemoryErrors.TrialMemoryLimitReached` (mensagem nova) | 403 | `TRIAL_MEMORY_LIMIT_REACHED` | Este evento de teste já recebeu o limite de 10 fotos. | mensagem da API no envio |

`ConvertToPaidErrors.NotEventOwner` foi removida.

## Desvios em relação ao plano

1. **`useFindCurrentPlan` importa o `client` direto, sem `useApi()`.** O `useApi()` devolve `Client | EventClient`, e o `EventClient` não tem `planService`, então o tipo não fecha. Segui o padrão de `useFindPlanById.ts`. Os outros hooks novos usam `useApi()`.
2. **Log de falha de envio sem `error.message`.** O plano mantinha a mensagem do erro, mas o servidor SMTP costuma repetir o endereço do destinatário nela (ex.: `550 ... <email>`). O log leva só `code` e `responseCode`.
3. **`jest.globalSetup-e2e.ts` força `TRIAL_SIGNUP_ENABLED = 'true'`** em vez de `??=`. Com `??=`, um `.env` local com `false` derrubaria o e2e do cadastro.
4. **Home trata cookie `accessToken` como sessão.** A home não roda o `AuthInitializer`, então `isAuthenticated` é falso para quem abre `/` já logado; sem isso, o critério "logado vai para `/painel/eventos/cadastrar`" não vale na visita direta, e o wizard abriria para quem já tem conta.
5. **`useMemory.compressImage` ganhou `img.onerror`.** Sem ele, uma imagem que o navegador não decodifica (HEIC fora do Safari) deixava a promessa pendente para sempre e o wizard preso em "Criando seu evento". Agora segue com o arquivo original, e a API recusa com 400 se o tipo não for aceito. O store é o mesmo da frente do convidado, que também deixa de travar nesse caso.
6. **Setter `isTrial` removido da entidade `Event`.** Ninguém mais usa; tirar o trial passa só por `endTrial`.
7. **Wizard usa `useRequestMagicLink`** em vez do `requestMagicLink` local do `useTrialOnboarding` (o plano deixava opcional). A confirmação de envio é a mesma frase genérica de `/entrar`, porque a API responde igual exista ou não a conta.
8. **Caso e2e do (f) é HTTP**, não de repositório: o teste assina o `event-token` com `JWT_EVENT_SECRET` no próprio arquivo. O helper `getAuthenticatedEvent` assina com `JWT_SECRET`, que a estratégia do convidado não aceita; é por isso que o caso antigo do arquivo continua comentado.

## Conferência do que estava "Na branch"

Conferi os itens 1 a 11 da §1.2 contra o código citado. Batem com o plano, exceto o que virou delta. Achados além do plano:

- `verifyMagicLink` lia e consumia o token sem condição no `UPDATE`; duas chamadas simultâneas com o mesmo token passavam as duas. Corrigido na rodada 2 (linha "Magic link de uso único" acima).
- `pnpm db:down` com `--remove-orphans` e projeto `api` (incidente acima, corrigido com `name: qinstante`).

## Validação

| Gate | Comando | Resultado |
|------|---------|-----------|
| API lint | `pnpm --filter @qinstante/api lint` | 0 problemas |
| API typecheck | `pnpm --filter @qinstante/api typecheck` | ok |
| API unit | `pnpm --filter @qinstante/api test` (dentro do `pnpm check` da rodada 2) | 32 suítes, 170 testes passando (antes do delta: 28 suítes, 123 testes) |
| API e2e (só os arquivos novos e alterados) | `pnpm exec jest --config jest.config-e2e.ts signUpPasswordless requestMagicLink verifyMagicLink convertToPaid findCurrentPlan createEvent.controller createMemory.controller` com Postgres local | 7 suítes, 19 testes passando |
| e2e do magic link (rodada 2) | `pnpm exec jest --config jest.config-e2e.ts magicLink.repository verifyMagicLink` com Postgres local | 2 suítes, 5 testes passando |
| Prova do `UPDATE` condicional | tirei temporariamente `consumedAt: null` do `where` de `consumeIfAvailable` e rodei `magicLink.repository` | o caso das duas trocas simultâneas falhou; código restaurado em seguida |
| Prova dos e2e de contagem | troquei temporariamente `countUploadsByEventId` e `countTrialsByUserIdSince` por `manager().count(...)` (que filtra `deleted_at`) e rodei `createEvent.controller` e `createMemory.controller` | os 2 casos novos falharam; código restaurado em seguida |
| Web lint | `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos antigos (`paginationTable`, `useQueryParams`) |
| Web typecheck | `pnpm --filter @qinstante/web typecheck` | ok |
| `pnpm check` (rodada 2) | `pnpm check` | sai com 0. Lint, typecheck e test: 6 de 6 tarefas; build: 3 de 3 (API e Web). O build da Web passou depois que o orquestrador reinstalou as dependências com pnpm rodando em Node arm64 (`lightningcss-darwin-arm64` presente). Na rodada 1 o build da Web tinha falhado com `Cannot find module '../lightningcss.darwin-arm64.node'` |

E2e novos: `signUpPasswordless.controller.e2e-spec.ts` (200 com sessão e `magic_link` gravado; 409 com `code`; 400; status público `{ enabled: true }`), `requestMagicLink.controller.e2e-spec.ts` (mesma resposta para e-mail conhecido e desconhecido; só o conhecido ganha link), `verifyMagicLink.controller.e2e-spec.ts` (troca uma vez, segunda vez 401 `MAGIC_LINK_INVALID`, vencido 401 `MAGIC_LINK_EXPIRED`, desconhecido 401), `convertToPaid.controller.e2e-spec.ts` (sem token 401, outro dono 404, publicado 400 sem chamar a Stripe nem ligar `payment`, trial `draft` abre checkout e a segunda chamada devolve a mesma `paymentUrl` com uma só chamada à Stripe), `findCurrentPlan.controller.e2e-spec.ts` (com token devolve o plano, sem token 401, `current` não cai no `/:id`). Casos novos: `createEvent.controller.e2e-spec.ts` (trial apagado nesta semana → 403 `TRIAL_WEEKLY_LIMIT_REACHED`) e `createMemory.controller.e2e-spec.ts` (10 envios com 1 oculto e 1 apagado → 11º recusado com 403 e a mensagem nova).

Postgres e Mailpit: subidos por mim com `pnpm db:up` e derrubados com `pnpm db:down` nas duas rodadas (ver incidente). As portas 3000 e 4000 estavam livres e não subi API nem Web: não houve smoke no navegador.

Por que o consumo atômico tem e2e: a garantia vem do Postgres, que reavalia o `WHERE` de um `UPDATE` quando outra transação alterou a mesma linha, e não do service. O unitário com fake prova só que o service respeita a resposta do repositório (das duas trocas simultâneas, uma passa e a outra recebe `MAGIC_LINK_INVALID`). O e2e de repositório roda o `updateMany` real contra o banco. Um e2e HTTP com duas requisições em paralelo não serviria de prova, porque passaria também com o código antigo se as requisições fossem atendidas em série.

## A verificar no `/test`

Nada da Web foi executado. Toda afirmação de tela abaixo é leitura de código.

- **Flag no `.env` local.** O `apps/api/.env` do usuário não tem `TRIAL_SIGNUP_ENABLED`; sem ela, "Criar meu evento" leva a `/entrar`. Para os fluxos do trial, acrescentar `TRIAL_SIGNUP_ENABLED=true` e reiniciar a API.
- **Wizard por `code`.** E-mail com conta → "Já existe uma conta com este e-mail" e "Receber link de acesso por e-mail" (botão com `loading` enquanto envia, depois a frase de confirmação); "Usar outro e-mail" volta ao primeiro passo. Repro: §8.2 fluxo 2 do plano.
- **"Tentar novamente" sem 409** e sem "Voltar" depois da conta criada. Repro: §8.1, capa com tipo recusado; depois remover a capa e tentar de novo.
- **Capa grande do celular comprimida** antes do envio (foto acima de 5 MB). Medir pelo tamanho do campo `image` na requisição.
- **`/entrar` modo link**: Yup sem chamar a API com e-mail vazio ou inválido; confirmação genérica; "Entrar com senha" volta; `/entrar?acesso=link` abre direto no modo link; duplo clique não manda duas requisições.
- **`/entrar/magic` em `pnpm dev`** (Strict Mode): uma única chamada a `/auth/magic-link/verify` e ida para `/painel`; link reaberto mostra "inválido ou já foi usado" e "Pedir um novo link" leva a `/entrar?acesso=link`.
- **Home com a flag desligada ou API fora do ar**: o botão leva a `/entrar`. Logado (cookie `accessToken`, inclusive em visita direta a `/`): leva a `/painel/eventos/cadastrar`.
- **`confirmar-pagamento`**: preço em reais antes do clique num trial `draft`, igual ao `price` do `event_basic`; botão bloqueado enquanto `GET /plan/current` carrega e quando falha (simular derrubando a API depois de abrir o painel); trial em `pending_payment` com o aviso e "Voltar ao evento".
- **Trial em `pending_payment` no painel**: `/acessos` e `/detalhes` abrem sem redirecionar; `EventCard` leva aos detalhes; banner com "Concluir pagamento". Evento pago comum em `pending_payment` continua indo para `confirmar-pagamento`.
- **Webhook simulado** (§8.1 do plano): `expired` num trial → `draft` e "Publicar evento" cria sessão nova; `completed` → `published`, `is_trial = false`, download liberado, banner some.
- **Log sem credencial**: com `SMTP_HOST` vazio, pedir link e cadastrar; procurar o token, `/entrar/magic?token=` e o e-mail no log da API. O teste unitário do `NodemailerService` cobre a frase do log, não o log real do processo.
- **Telas novas em light e dark a 375 px**: formulário e confirmação de `/entrar`, erro de `/entrar/magic`, estados do `ErrorStep`, bloco de preço e aviso de checkout pendente.
- **`TRIAL_ACCESS_EXPIRED` no celular** antes do redirect do `eventClient` (item herdado do plano, §8.3).

## Lacunas de teste conhecidas

- Sem e2e para o webhook (`processPayment`), para o 403 de `POST /sign-up-passwordless` com a flag desligada (o e2e liga a flag no processo inteiro) nem para `POST /memory/download` com eventos misturados; os três têm unitário com fakes.
- Sem e2e da janela D4 contra o banco (o cálculo é coberto no `createEvent.service.spec.ts`).
- A suíte e2e completa não foi rodada; só os sete arquivos da rodada 1 e o `magicLink.repository.e2e-spec.ts` da rodada 2.

## Decisões em aberto

Nenhuma. As três da rodada 1 foram resolvidas pelo usuário: containers do comanda10 recriados pelo orquestrador, `name: qinstante` no compose e consumo atômico do magic link, os dois últimos implementados na rodada 2.

## Rodada de correção (pós-`/test`)

Entrada: seção "Achados" de [`../test/report.md`](../test/report.md), os três critérios que falharam em [`../test/criterios-aceite.md`](../test/criterios-aceite.md) e o item 3 de "Fora do escopo" do report (apagar memória sem checar o dono), que o usuário trouxe para esta PR. Nada commitado, nenhuma branch criada. Os testes que o `/test` deixou no working tree continuam lá; só os dois e2e de delete foram editados por cima.

### Blueprint → arquivos

| # | Achado | O que mudou | Arquivos |
|---|--------|-------------|----------|
| 1 | Contraste no escuro em `/entrar/magic` e no link dourado do claro | A mensagem e o link ficam num cartão `Box` (branco no claro, `matte-black` no escuro) com borda. O link passou a ter a cor do texto (`matte-black` / `snow-white`), sublinhado em dourado (`decoration-soft-gold`, `decoration-soft-gold-dark` no escuro) | `apps/web/src/app/(painel)/(public)/entrar/magic/page.tsx` |
| 1 | Contraste da descrição e da confirmação de `MagicLinkRequestForm` | Os dois parágrafos ganharam uma superfície própria (`bg-white` / `dark:bg-matte-black`, `text-gray-700` / `dark:text-gray-300`) | `apps/web/src/app/(painel)/(public)/entrar/(components)/MagicLinkRequestForm/index.tsx` |
| 1 | Aviso "Evento de demonstração" na galeria do convidado | O bloco do aviso tem fundo `matte-black` e borda `soft-gold-dark/50` no escuro. `TrialLimitsNotice` não mudou: o `gray-400` dele passa nas outras duas superfícies onde aparece (banner do painel e modal do wizard, ver tabela de contraste) | `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx` |
| 2 | Botão "Receber link de acesso por e-mail" vazando a 360 px | `text-base` abaixo de 640 px (`sm:text-lg` acima), `px-2`, `whitespace-normal` e `leading-tight`. Em 320 px o rótulo quebra em duas linhas dentro dos 50 px de altura do botão | `apps/web/src/app/(painel)/(public)/entrar/page.tsx` |
| 3 | Trial vencido no celular | `EventContext` lê o `code` do `FormattedError` no erro de `signInByToken` e de `findByIdForGuest`. Com `TRIAL_ACCESS_EXPIRED`, o toast e a tela de redirecionamento mostram "O período de acesso deste evento de demonstração terminou."; nos outros erros, o texto genérico de antes. `EventRedirect` aceita `message`. `src/lib/clients/event.ts` não precisou mudar: o interceptor já rejeita com o `FormattedError` e o `code` | `apps/web/src/shared/context/EventContext.tsx`, `apps/web/src/shared/components/common/eventRedirect/index.tsx`, `apps/web/src/shared/consts/apiErrorCodes.ts` |
| 4 | "Network Error" no wizard | `FormattedError` ganhou `isNetworkError` (erro do axios sem `response`) e, nesse caso, `message` vira "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente." (`CONNECTION_ERROR_MESSAGE`). `handleClientError` usa a mesma frase para `AxiosError` cru sem resposta. O wizard mostra o `GENERIC_ERROR` dele quando `isNetworkError` é verdadeiro | `apps/web/src/shared/utils/helpers/formattedError.ts`, `apps/web/src/shared/utils/helpers/handleClientError.ts`, `apps/web/src/app/(home)/components/TrialWizard/useTrialOnboarding.ts` |
| 5 | "Publicar evento" desabilitado com cara de ativo | `opacity-50` (e `hover:opacity-50`, para o `hover:opacity-80` do botão primário não devolver a cor) quando o botão está `disabled` | `.../eventos/(pages)/[id]/confirmar-pagamento/page.tsx` |
| 6 | "Se houver" × "Se existir" | O wizard passou a dizer "Se existir uma conta com …", igual a `/entrar` | `apps/web/src/app/(home)/components/TrialWizard/steps/ErrorStep.tsx` |
| 7 | `DELETE /v1/memory/:id` e `POST /v1/memory/delete-bulk` sem checar o dono | Os controllers passam `userId` e `isAdmin` (`UserTypeEnum.ADMIN`) do `@GetUser()`. Os services buscam o evento de cada memória e recusam quando o usuário comum não é o dono; admin não passa pela checagem | `deleteMemory/{deleteMemory.controller,deleteMemory.service,deleteMemory.module,deleteMemory.error}.ts`, `deleteMemory/dto/deleteMemory.dto.ts` (novo), `deleteBulkMemory/{deleteBulkMemory.controller,deleteBulkMemory.service,deleteBulkMemory.module,deleteBulkMemory.error}.ts`, `deleteBulkMemory/dto/deleteBulkMemory.dto.ts`, os dois `*.service.spec.ts` e os dois `*.controller.e2e-spec.ts` (todos em `apps/api/src/module/event/useCases/memory/`) |

### Quem chama as rotas de delete (item 7)

As duas rotas têm `@UseGuards(JwtAuthGuard)`: só aceitam o JWT de usuário, de organizador comum ou de admin. O `event-token` do convidado não passa nesse guard, e a frente `(event)` não tem chamada a elas. Na Web, o único consumidor é `useMemoryCrud.deleteBulkMemoryMutation`, usado em `painel/(pages)/eventos/(pages)/[id]/detalhes/page.tsx`. O `deleteMemoryMutation` (rota individual) existe no hook, mas nenhuma tela o usa. Por isso a regra ficou sem ambiguidade: organizador apaga memória dos próprios eventos, admin apaga de qualquer evento, convidado não apaga.

### Contraste calculado

Fórmula de luminância relativa do WCAG 2.1 sobre os hex dos tokens em `apps/web/src/app/globals.css`. Para cores com transparência (`soft-gold/5`, `soft-gold/10`), compus a cor em sRGB sobre o fundo de baixo; o Tailwind 4 mistura em oklab, então o número medido no browser pode variar um pouco. O fundo das telas públicas no celular é `champagne` (`#F7E7CE`) no claro e `champagne-dark` (`#A68A64`) no escuro.

| Tela e elemento | Tema | Texto sobre fundo | Antes | Agora |
|-----------------|------|-------------------|-------|-------|
| `/entrar/magic`, mensagem de erro | escuro | `gray-300` sobre `matte-black` | 1.27 | 11.67 |
| `/entrar/magic`, "Pedir um novo link" | escuro | `snow-white` sobre `matte-black` | 1.07 | 16.49 |
| `/entrar/magic`, mensagem de erro | claro | `gray-700` sobre branco | (`gray-600` sobre `champagne`: 6.32) | 10.46 |
| `/entrar/magic`, "Pedir um novo link" | claro | `matte-black` sobre branco | 1.99 | 17.21 |
| `MagicLinkRequestForm`, descrição e confirmação | escuro | `gray-300` sobre `matte-black` | 2.21 | 11.67 |
| `MagicLinkRequestForm`, descrição e confirmação | claro | `gray-700` sobre branco | (`gray-700` sobre `champagne`: 8.61) | 10.46 |
| Galeria, itens do aviso | escuro | `gray-400` sobre `matte-black` | 1.24 | 6.68 |
| Galeria, "Evento de demonstração" | escuro | `snow-white` sobre `matte-black` | | 16.49 |
| Galeria, itens do aviso (sem mudança) | claro | `gray-600` sobre `soft-gold/5` em `champagne` | 6.15 | 6.15 |
| `TrialBanner` no painel (sem mudança) | escuro | `gray-400` sobre `soft-gold/5` em `matte-black` | 6.17 | 6.17 |
| `TrialBanner` no painel (sem mudança) | claro | `gray-600` sobre `soft-gold/10` em branco | 7.12 | 7.12 |
| Wizard, `TrialLimitsNotice` e `ErrorStep` (sem mudança) | escuro | `gray-400` sobre `#1C1B19` (`colorBgElevated` do antd) | 6.68 | 6.68 |

Por que não segui a sugestão do report (branco a 90% no escuro): sobre `#A68A64`, o branco puro chega a 3.26:1 e o branco a 90%, a 2.95:1. Nenhum texto claro alcança 4.5:1 nesse fundo, e o texto escuro (`matte-black`, 5.28:1) destoaria do título e dos rótulos claros da mesma tela. A saída foi dar ao texto uma superfície própria, e o comentário em `MagicLinkRequestForm` registra esse motivo.

### Decisões tomadas nesta rodada

- **Erro de rede no helper compartilhado, não só no wizard.** `FormattedError` traduz qualquer erro do axios sem resposta, então todo toast que usava `handleClientError` (painel, convidado, wizard) deixa de mostrar "Network Error", "timeout of …" ou "Request aborted" e passa a mostrar a frase em pt-BR. A queda de rede é mais comum na frente `(event)`, no celular do convidado durante a festa, e o texto em inglês aparecia lá também. Antes de mudar, procurei comparações com a mensagem (`grep` por `Network Error`, `ERR_NETWORK`, `.message ===`, `message.includes`) e não achei nenhuma. Os dois clientes axios (`client.ts` e `event.ts`) já embrulham o erro em `FormattedError`. O wizard continua com o próprio `GENERIC_ERROR` ("Não foi possível criar seu evento agora. …"), que é o texto do critério.
- **Posse no delete individual responde 404** com a mensagem que a rota já usava para memória inexistente ("Memória não encontrada"), agora como `DeleteMemoryErrors.MemoryNotFound`. É o mesmo padrão do `convertToPaid`: evento de outro dono não se distingue de evento que não existe.
- **Posse no delete em lote responde 404 `MemoriesNotFound`** (decisão do usuário: 404 em toda checagem de posse). Para não distinguir "não existe" de "não é seu", `DeleteBulkMemoryErrors.MemoriesNotFound` passou de `GenericErrors.InvalidParam` (400) a `GenericErrors.NotFound` (404), com a mesma mensagem ("Algumas memórias não foram encontradas, atualize a página e tente novamente"). Assim, memória inexistente no lote também passa de 400 a 404. Basta uma memória de outro dono na seleção para recusar o lote inteiro, sem apagar nada nem chamar o S3.
- **`DownloadMemoriesErrors.MemoriesNotFound` não mudou.** É outra classe, com a mesma mensagem, em `downloadMemories.error.ts`; nenhum outro use case reutiliza a classe do lote (`grep` por `MemoriesNotFound` em `apps/api/src` e `apps/web/src`). O download continua respondendo 400 para memória ou evento faltando, como diz o critério "Download do trial bloqueado para qualquer combinação".
- **Evento apagado conta como não encontrado.** Se o evento da memória já foi apagado (o repositório filtra `deleted_at`), o usuário comum recebe a mesma resposta de posse; admin apaga.
- **Estilo de desabilitado só em "Publicar evento".** O `Button` compartilhado aplica `opacity-50` só com `loading`. Levar isso a todo botão `disabled` mudaria o visual de botões da frente do convidado (`CameraButton`, `GalleryButton`) e do painel. Ficou na tela apontada pelo report; o "Pagar" da mesma tela, desabilitado fora de `pending_payment`, ficou como estava.
- **Texto do trial vencido** usa "evento de demonstração", o mesmo termo que o convidado vê no aviso da galeria, em vez de "trial" (a mensagem da API).

### Contrato

| Rota (`/v1`) | Mudança | Consumidor na Web |
|--------------|---------|-------------------|
| `DELETE /memory/:id` | Memória de evento de outro dono: era 204, agora 404 "Memória não encontrada". Dono e admin: sem mudança | nenhuma tela usa (`useMemoryCrud.deleteMemoryMutation` sem consumidor) |
| `POST /memory/delete-bulk` | Lote com memória de evento de outro dono: era 204, agora 404 `MemoriesNotFound`, nada apagado. Lote com memória inexistente: era 400, agora 404, mesma mensagem. O corpo continua só `memoryIds`; `userId` e `isAdmin` vêm do token (o `whitelist` do `ValidatedBody` descarta os dois se vierem no corpo) | `detalhes/page.tsx` via `useMemoryCrud.deleteBulkMemoryMutation`, que mostra a mensagem num toast; o organizador só seleciona fotos do próprio evento |

A Web não precisou de mudança de tipo nem de service para o item 7. Nenhum erro novo com `code`. Conferi se a Web depende do status 400 do lote: o único consumidor é `useMemoryCrud.deleteBulkMemoryMutation`, cujo `onError` mostra `handleClientError(error)` num toast, e nenhum código da Web compara status além de 401 (interceptors), 204/205 (proxy) e 413 (`FormattedError`). A troca de 400 para 404 só muda o status; a mensagem do toast é a mesma.

### Validação

| Gate | Comando | Resultado |
|------|---------|-----------|
| API lint | `pnpm --filter @qinstante/api lint` | 0 problemas (depois de `eslint --fix` no spec do lote, que estava fora do Prettier) |
| API typecheck | `pnpm --filter @qinstante/api typecheck` | ok |
| API unit | `pnpm --filter @qinstante/api test` | 34 suítes, 190 testes passando (antes: 34 e 182) |
| API e2e, só delete | `pnpm exec jest --config jest.config-e2e.ts --runInBand deleteMemory.controller deleteBulkMemory.controller` | 2 suítes, 6 testes passando |
| API e2e completo | `pnpm exec jest --config jest.config-e2e.ts --runInBand` | 23 suítes, 47 testes passando (antes: 45) |
| API e2e depois do 404 no lote | `pnpm exec jest --config jest.config-e2e.ts --runInBand deleteBulkMemory.controller deleteMemory.controller downloadMemories.controller` | 3 suítes, 7 testes passando |
| Prova dos unitários de posse | troquei temporariamente a condição `!isAdmin` dos dois services por `false` | 7 testes falharam; código restaurado em seguida |
| Prova dos e2e de posse | troquei temporariamente o `isAdmin` dos dois controllers por `… \|\| true` | os 2 casos novos de outro dono falharam; código restaurado em seguida |
| Web lint | `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos antigos (`paginationTable`, `useQueryParams`) |
| Web typecheck | `pnpm --filter @qinstante/web typecheck` | ok |
| Tudo | `pnpm check` (sem `--force`) | saída 0. Lint, typecheck e test: 6 de 6 tarefas; build: 3 de 3; nada do cache |
| Tudo, depois do 404 no lote | `pnpm check` (sem `--force`) | saída 0, 190 testes unit. Lint, typecheck e test: 6 de 6 (2 do cache: lint e typecheck da Web); build: 3 de 3 (o da Web do cache). Nenhum arquivo da Web mudou entre as duas rodadas do `check` |

Casos novos nos unitários: `deleteMemory.service.spec.ts` (dono apaga, memória inexistente, evento de outro usuário, evento apagado, admin apaga sem consultar o evento, repositório não apaga) e `deleteBulkMemory.service.spec.ts` (lote todo de outro dono, lote misturado, evento apagado, admin; os casos antigos passaram a usar memórias de evento do próprio usuário). Nos e2e, os casos de sucesso agora criam o evento do usuário autenticado, e cada arquivo ganhou um caso de outra conta: 404 com `deleted_at` nulo no individual, 404 com as duas memórias intactas no lote.

Ambiente: subi Postgres e Mailpit com `POSTGRES_VOLUME_PATH=/tmp/qinstante-dev-pgdata pnpm db:up` (conferi `name: qinstante` e que os containers do comanda10 não têm rótulo de projeto do compose). Derrubei com `pnpm db:down`, apaguei o volume anônimo `c9d680ab…` que o container criou e o diretório `/tmp/qinstante-dev-pgdata`. Os três containers do comanda10 seguiram de pé. Não subi API nem Web e não fiz smoke no navegador.

### A verificar no `/test`

Nada da Web foi executado nesta rodada. Os números de contraste acima saem dos tokens, não do browser.

- **Contraste a 375 px, claro e escuro**, com `getComputedStyle` como na rodada anterior: erro de `/entrar/magic` (link vencido e link reaberto), descrição e confirmação do formulário de link em `/entrar?acesso=link`, aviso "Evento de demonstração" na galeria de um trial. Valores esperados na tabela de contraste.
- **Botão "Receber link de acesso por e-mail"** a 360 px (Galaxy S25) e a 375 px: o rótulo em uma linha, dentro da borda. A 320 px, duas linhas dentro do botão. A largura de 283 px do rótulo em 16 px é estimativa minha, escalada dos 318 px que o report mediu em 18 px.
- **Trial vencido no celular**: abrir `/evento/<slug>?t=<acesso>` de um trial com `available_until` no passado. Esperado: toast e tela com "O período de acesso deste evento de demonstração terminou." e a contagem até a home. Repetir com o cookie `eventToken` já gravado (caminho do `findByIdForGuest`). Um evento pago inexistente ou fora da janela ainda mostra o texto genérico.
- **Erro de rede no wizard**: abortar `POST /api/v1/event` como no report. Esperado: "Não foi possível criar seu evento agora. Verifique sua conexão e tente novamente." e "Tentar novamente".
- **Erro de rede fora do wizard**: abortar uma requisição do painel (salvar evento, por exemplo) e uma do convidado (envio de foto). Esperado: toast "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente."
- **"Publicar evento" desabilitado** com `/plan/current` abortado: o botão aparece apagado (opacidade 0.5) em claro e escuro, e o clique não gera requisição.
- **Confirmação do wizard** com "Se existir uma conta com …".
- **Apagar fotos pelo painel** como dono: seleção em `/detalhes` e "Excluir" continuam respondendo 204 e a contagem cai. Como admin, num evento de outra conta: também 204. O caso de outra conta (404, nada apagado) está coberto pelo e2e; pela tela, o organizador só vê as fotos do próprio evento.

### Pendências e follow-ups (fora desta rodada)

- **Tokens do design system abaixo de 4.5:1.** Ficaram como estavam, mas o critério "Telas novas nos dois temas" pode pegá-los numa nova medição: texto do botão primário (`snow-white` sobre `soft-gold`) em 2.32:1 no claro e 3.35:1 no escuro; texto do botão secundário (`soft-gold` sobre branco) em 2.42:1 no claro; título "Qinstante" e rótulos dos campos (`snow-white` sobre `champagne-dark`) em 3.12:1 no escuro do celular. Aparecem em todas as telas públicas e no painel. O usuário decidiu tratar como follow-up de design system, para o BACKLOG; o reteste do `/test` mede só os textos novos desta feature (tabela de contraste acima).
- **API fora do ar atrás do proxy da Web.** O proxy `apps/web/src/app/api/v1/[...path]/route.ts` responde 500 com `message` igual à mensagem do erro do Node (ex.: "fetch failed"). Como há resposta, esse caso não passa por `isNetworkError` e o wizard mostra o texto em inglês do proxy. Não mexi: o proxy é compartilhado e o achado do report era o erro sem resposta.
- **Outras rotas de memória do organizador também não conferem o dono**: `PUT /memory/:id`, `PUT /memory/bulk`, `GET /memory/:id` (todas só com `JwtAuthGuard`) e `POST /memory/download`, que nem guard tem (há um `TODO(security)` no controller). Vale um item no BACKLOG.
- A rejeição do `mutateAsync` dentro do `useEffect` do `EventContext` continua sem `catch` (comportamento anterior); o toast e a tela saem pelo `onError`.

### Decisões em aberto

Nenhuma. As duas desta rodada foram resolvidas pelo usuário em 2026-10-29: o contraste dos tokens do design system virou follow-up (o reteste mede só os textos novos), e a posse no delete em lote passou a responder 404, junto com a ausência de memória na mesma rota.
