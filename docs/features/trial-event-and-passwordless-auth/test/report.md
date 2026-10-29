# Relatório do `/test`: evento trial e conta sem senha

- **Data:** 2026-10-29
- **Branch:** `api/feat/trial-event-and-passwordless-auth` (os commits da feature já estão nela; nenhum commit nem branch nesta etapa)
- **Entradas:** [`../review/review.md`](../review/review.md) (lista "Verificar no `/test`" e lacunas), [`../develop/handoff.md`](../develop/handoff.md), §8 e §9 de [`../analyze/plan.md`](../analyze/plan.md)
- **Critérios:** [`criterios-aceite.md`](criterios-aceite.md)
- **Veredito:** testes automatizados verdes. Três critérios falharam: contraste no tema escuro com botão vazando a 360 px, mensagem do trial vencido no celular e "Network Error" em inglês no wizard. Outros cinco ficaram parciais ou sem cobertura, por depender de upload real ou de um bug anterior à feature. `test = blocked` no `STATE.md`.

## Cobertura automatizada

| Gate | Comando | Resultado |
|------|---------|-----------|
| API unit | `pnpm --filter @qinstante/api test` | 34 suítes, 182 testes passando (antes desta etapa: 32 e 170) |
| API typecheck | `pnpm --filter @qinstante/api typecheck` | ok |
| API lint | `pnpm --filter @qinstante/api lint` | 0 problemas (inclui os arquivos de teste novos) |
| API e2e, paralelo | `pnpm test:e2e` (rodada 1) | 9 de 23 suítes passaram; 19 de 45 testes falharam (17 por timeout de 5 s, 2 por asserção desatualizada, ver abaixo) |
| API e2e, paralelo | `pnpm test:e2e` (rodada 2, sem mudança) | 8 suítes falharam: 8 testes por timeout e 1 por asserção desatualizada (`deleteMemory`) |
| API e2e, paralelo | `pnpm test:e2e` (rodada 3, depois de corrigir os dois specs) | 19 de 23 suítes passaram; os 4 testes que falharam foram todos por timeout de 5 s, em arquivos diferentes das rodadas anteriores |
| API e2e, em série | `pnpm --filter @qinstante/api test:e2e --runInBand` | 23 suítes, 45 testes passando em 33 s |
| Web lint | dentro do `pnpm check` | 0 erros, 2 avisos antigos (`paginationTable`, `useQueryParams`) |
| Web typecheck | dentro do `pnpm check` | ok |
| Tudo | `pnpm check` (sem `--force`) | saída 0. Lint, typecheck e test: 6 de 6 tarefas (2 do cache: lint e typecheck da Web). Build: 3 de 3 (o build da Web veio do cache) |

Os acertos de cache da Web são legítimos: nenhum arquivo de `apps/web` mudou desde o `pnpm check` verde do `/review`.

**Por que o e2e em paralelo falhou.** Durante as três rodadas, o load average da máquina ficou entre 13 e 34 em 8 núcleos (navegador, WindowServer e outros processos do usuário). Os timeouts caíram em testes diferentes a cada rodada, inclusive no `GET /health-check`. O pico de conexões no Postgres foi 40 de 100, sem erro de "too many clients" no log. Isolados ou em série, os mesmos arquivos passam. O jest também avisou "A worker process has failed to exit gracefully", sinal de handle aberto (o `PrismaClient` de `@database/index` não é desconectado entre arquivos). Fica como follow-up acompanhar o job `api-e2e` do CI (4 vCPU, 3 workers).

**Specs desatualizados pela carona `2990c49`.** `deleteMemory.controller.e2e-spec.ts` esperava `findFirst` nulo, e `deleteBulkMemory.controller.e2e-spec.ts` esperava zero linhas depois de apagar. Com o soft delete em `memory`, as linhas continuam no banco com `deleted_at`. As duas falhas eram determinísticas (na rodada 1 estavam escondidas atrás dos timeouts) e reprovariam o job `api-e2e` do CI nesta branch. Corrigi as asserções: o spec agora confere `deletedAt` preenchido e, no `delete-bulk`, `file_id` nulo nas memórias e os arquivos removidos (a FK `memory_file_id_fkey` é `ON DELETE SET NULL`).

### Testes criados ou alterados (working tree, sem commit)

| Arquivo | Nível | Casos |
|---------|-------|-------|
| `apps/api/src/module/auth/useCases/signInByToken/signInByToken.service.spec.ts` | unit (3 casos novos) | trial com janela vencida lança `TrialAccessExpired` com `code` `TRIAL_ACCESS_EXPIRED` sem chamar `validateEventAccess` nem gerar token; trial dentro da janela entra; evento pago fora da janela não recebe o erro de trial |
| `apps/api/src/module/event/useCases/event/findEventByIdForGuest/findEventByIdForGuest.service.spec.ts` | unit (novo, 5 casos) | evento encontrado; `NotFound`; trial dentro da janela; trial vencido lança `TrialAccessExpired`; evento pago fora da janela não é barrado por este service |
| `apps/api/src/module/auth/useCases/createMagicLink/createMagicLink.service.spec.ts` | unit (novo, 4 casos) | grava link de 64 caracteres hexadecimais para o usuário, não consumido, vencendo em 30 minutos; token diferente a cada pedido; e-mail com assunto "Seu acesso ao Qinstante" e link para `${frontendUrl}/entrar/magic` com o token na query, citando "válido por 30 minutos"; sem gravar o link, o e-mail não sai |
| `apps/api/src/module/event/useCases/event/listEvents/listEvents.controller.e2e-spec.ts` | e2e (novo, 2 casos) | `GET /v1/event` do dono e do admin (filtrado por `term`) devolve `totalMemories` 2 e `memories` sem a memória apagada, com uma oculta contando |
| `apps/api/src/module/event/useCases/memory/deleteMemory/deleteMemory.controller.e2e-spec.ts` | e2e (asserção corrigida) | soft delete: `deletedAt` preenchido |
| `apps/api/src/module/event/useCases/memory/deleteBulkMemory/deleteBulkMemory.controller.e2e-spec.ts` | e2e (asserções corrigidas) | soft delete das memórias, `file_id` nulo e arquivos removidos |

Para provar que os três unitários novos pegam regressão, troquei temporariamente a condição do trial em `signInByToken.service.ts` e em `findEventByIdForGuest.service.ts` por `false`, e o caminho `/entrar/magic` de `createMagicLink.service.ts` por `/entrar`. As três suítes falharam (3 testes) e o código voltou com `git checkout` em seguida.

## Decisões de custo de teste

| Use case | Decisão | Motivo |
|----------|---------|--------|
| `signInByToken` | unit | a regra da janela do trial é do service; fakes bastam |
| `findEventByIdForGuest` | unit | mesmo motivo; o guard do convidado não mudou |
| `createMagicLink` | unit | validade, formato do token e envio são do service; o repositório já tem e2e próprio (`magicLink.repository.e2e-spec.ts`) |
| `listEvents` (R4) | e2e | o objeto do teste é o `include: { memories: { where: { deletedAt: null } } }` do Prisma em `list` e `listForAdmin`; um fake devolveria o que recebesse e passaria com ou sem o filtro |
| `processPayment` (webhook) | sem teste novo | o unitário cobre as transições; o `curl` contra o banco real desta rodada provou rota sem guard, transação e status gravados |
| `signUpPasswordless` com a flag desligada | sem teste novo | um e2e precisaria de outra instância do app com outra config, porque o `globalSetup` liga a flag no processo inteiro; o `curl` com a API reiniciada em `TRIAL_SIGNUP_ENABLED=false` provou o 403 |
| `downloadMemories` com eventos misturados | sem teste novo | o unitário cobre; o `curl` provou o 403 nas três combinações sem tocar no S3 |
| `createEvent` (janela D4) | sem teste novo | cálculo puro coberto no unitário; o banco desta rodada confirmou `available_until` |
| `convertToPaid`, `findCurrentPlan`, `requestMagicLink`, `verifyMagicLink`, `signUpPasswordless`, `createMemory`, `updateEvent` | sem teste novo | já tinham unitário e e2e do `/develop`; rodaram na suíte completa |

Os e2e que enviam arquivo (`createEvent`, `updateEvent`, `createMemory`, `updateMemory`, `deleteBulkMemory`, `downloadMemories`) fazem `jest.spyOn` em `S3StorageService.prototype`, e os que criam cobrança espionam `StripePaymentGateway.prototype.createPaymentLink`. Conferi os outros (`deleteMemory`, `deleteEvent`, `updateEventConfig`, `deleteUser`) e eles não chegam ao serviço de arquivos. A suíte não tocou no bucket.

## Verificar no `/test`: veredito por item

| # | Item | Veredito | O que mediu |
|---|------|----------|-------------|
| 1 | Flag ligada no processo da API | Confirmado, com ressalva | `GET /v1/auth/sign-up-passwordless/status` respondeu `{ "enabled": true }`. Ressalva: `TRIAL_SIGNUP_ENABLED=true pnpm dev:api` não leva a variável à API, porque o turbo roda em `envMode: strict` e o `dev` não declara a variável (só `CI` e `NODE_ENV` passam). Subi a API com `pnpm --filter @qinstante/api dev` |
| 2 | Wizard por `code` | Confirmado | e-mail com conta mostrou "Já existe uma conta com este e-mail. Peça um link de acesso para entrar."; limite semanal e cadastro desligado também mostraram o estado de cada `code` |
| 3 | "Tentar novamente" sem 409 e sem "Voltar" | Confirmado, com achado | Produzi a falha abortando `POST /api/v1/event` no navegador (a capa recusada exigiria upload). O cadastro foi chamado uma vez, a nova tentativa respondeu 201, "Voltar" sumiu e nome e datas ficaram. Achado: a mensagem do erro foi "Network Error", em inglês |
| 4 | Capa comprimida | 🔒 não verificável | sem upload real no navegador, por decisão do usuário (o `.env` local aponta para o bucket de produção) |
| 5 | `/entrar` modo link | Confirmado | e-mail vazio e inválido não geraram requisição; confirmação genérica; "Entrar com senha" volta; `?acesso=link` abre direto; duplo clique gerou um `POST /auth/magic-link`. O texto do erro do Yup fica num tooltip que não abriu com hover sintético; a mensagem citada vem do schema |
| 6 | `/entrar/magic` | Confirmado | uma chamada a `/auth/magic-link/verify` em `pnpm dev`, ida para `/painel`; link reaberto ficou na tela de erro (navegação no mesmo documento, nenhum toast capturado); link vencido mostrou a mensagem de expirado; sem `token`, voltou a `/entrar` |
| 7 | Home com a flag desligada, API fora, logado | Confirmado | flag desligada e API parada levaram a `/entrar` sem abrir o modal; logado foi para `/painel/eventos/cadastrar` (medido só com a flag ligada; o código checa o cookie antes da flag) |
| 8 | `confirmar-pagamento` | Confirmado, exceto o carregamento | R$ 200,00 antes do clique, igual à sessão da Stripe; com `/plan/current` abortado, "Não foi possível carregar o valor agora. Tente de novo em instantes." e botão com `disabled`, clique sem requisição; aviso de checkout pendente com "Voltar ao evento". O estado de carregamento não foi medido, porque o roteamento do `agent-browser` aborta ou responde, mas não atrasa |
| 9 | Trial em `pending_payment` no painel | Confirmado | `/acessos` e `/detalhes` abriram sem redirecionar; `EventCard` levou a `/detalhes`; banner com "Concluir pagamento"; evento pago comum em `pending_payment` foi levado a `confirmar-pagamento` a partir de `/acessos` e de `/detalhes` |
| 10 | Webhook simulado | Confirmado | `expired` deixou o trial em `draft` com pagamento `expired`, e "Publicar evento" criou outra sessão; `completed` publicou com `is_trial = false`, `paid_at` e `available_until` no fim do dia de `endAt + 30`. O download liberado ficou 🔒 (leitura do S3) |
| 11 | Log sem credencial | Confirmado | com `SMTP_HOST` vazio, o log do processo teve só `[MAIL:STUB] subject="Seu acesso ao Qinstante"`; nenhuma linha com os dois tokens gerados, com `/entrar/magic` ou com o e-mail. A tabela `log` guarda o e-mail do corpo (2 linhas), como a revisão já registrou |
| 12 | Telas novas em light e dark a 375 px | Derrubado | contraste no escuro abaixo de 4.5:1 em quatro telas novas e botão vazando a 360 px (ver "Achados") |
| 13 | `TRIAL_ACCESS_EXPIRED` no celular | Derrubado em parte | a API respondeu 401 `TRIAL_ACCESS_EXPIRED`, mas o celular mostrou a mensagem genérica (ver "Achados") |
| 14 | R2 | Confirmado | flag desligada: `/entrar` e `/entrar?acesso=link` só com senha; flag ligada: botão presente e `?acesso=link` no formulário do link |
| 15 | R1 | Confirmado | senha errada: toast "E-mail ou senha inválidos", página sem recarregar (marcador em `window` preservado) e campos mantidos; página privada com JWT forjado: toast "Sessão expirada, faça login novamente" capturado por `MutationObserver` e ida para `/entrar` |
| 16 | R3 | Confirmado (comportamento aceito) | com a flag desligada, `POST /v1/event` com `isTrial=true` e token de conta comum respondeu 201 com `isTrial: true` e `draft` |
| 17 | R4 | Confirmado | depois de apagar a única foto de um evento, o `EventCard` deixou de mostrar "1 fotos"; o e2e novo cobre a consulta |
| 18 | Carona `b371bb2` | Confirmado, com correção | `EventForm` em 2 colunas no desktop; `PlanForm` em 3 colunas (`md:grid-cols-3`), não 2 como dizia a revisão; nome longo truncado com reticências no `EventCard` a 375 px; botão "Carregar fotos" do convidado com estilo |
| 19 | Suíte e2e completa | Confirmado, com ressalva | 45 de 45 em série; em paralelo, timeouts por carga da máquina; dois specs desatualizados corrigidos |

## Lacunas herdadas

| Lacuna (handoff e revisão) | Veredito |
|----------------------------|----------|
| e2e do webhook `processPayment` | Fechada por `curl` contra o banco real; continua sem e2e automatizado, por decisão de custo |
| e2e do 403 do cadastro com a flag desligada | Fechada por `curl` com a API reiniciada; sem e2e (precisaria de outra instância do app) |
| e2e de `POST /memory/download` com eventos misturados | Fechada por `curl` (403 nas três combinações, 400 com evento apagado); sem e2e |
| e2e da janela D4 contra o banco | Fechada por observação no banco: trial criado pela tela com `available_until` no fim do dia de `endAt + 7`; depois do `completed`, `endAt + 30` |
| Suíte e2e completa não rodada | Fechada |
| `signInByToken.service.spec.ts` sem `TrialAccessExpired` | Fechada (3 casos) |
| `findEventByIdForGuest` sem spec | Fechada (5 casos) |
| `createMagicLink.service` sem spec | Fechada (4 casos) |
| `listEvents` sem e2e com memória apagada (R4) | Fechada (2 casos e2e) |

## Critérios de aceite: status por item

| Critério | Status | Meio |
|----------|--------|------|
| Visitante cria conta e evento de teste pela home | PASS (sem capa) | browser 375 px, banco, Mailpit |
| Nome de evento pt-BR gera link válido | não coberto em parte | browser: "Casamento Ana & João" virou `casamento-ana-e-joao` e "Jô" virou `jo-evento`. "Festa da Lúcia", 120 caracteres e só emoji não foram criados |
| Slug repetido ganha sufixo dentro do limite | PASS | unit (`createEvent.service.spec.ts`) |
| Capa grande do celular não derruba a criação | 🔒 não coberto | depende de upload ao S3 de produção |
| "Tentar novamente" não repete o cadastro | PASS | browser com `POST /event` abortado, contagem de requisições |
| E-mail já cadastrado leva ao pedido de link | PASS | browser, Mailpit (+1 mensagem), duplo clique com 1 requisição |
| Tela de sucesso explica o link | PASS | browser |
| Pedido de link em /entrar | PASS | browser, `curl`, banco (`magic_link` só ganhou linha para o e-mail com conta) |
| Magic link entra uma vez | PASS | browser, Mailpit, log da API (200 e depois 401), banco (`expires_at` no passado) |
| CTA de trial segue o cadastro sem senha | PASS | browser, `curl` (status e 403), API parada |
| Pedido de link em /entrar segue a flag | PASS | browser com a flag ligada e desligada |
| Um trial por conta a cada 7 dias | PASS | `curl` (403 no segundo e depois de apagar o primeiro), unit (admin e mais de 7 dias), e2e |
| Teto de 10 envios conta apagadas e ocultas | PASS na API, 🔒 no celular | e2e com S3 espionado; a mensagem no celular depende de upload |
| Preço aparece antes de publicar | PASS (carregamento não medido) | browser, sessão da Stripe em modo teste |
| Conversão só de trial não publicado | PASS | `curl` (400, 404, 401, mesma `paymentUrl`, contagem de `payment`), unit para os demais status |
| Checkout aberto não derruba o trial | PASS (envio de foto 🔒) | browser como organizador e como convidado, sessão de outra conta |
| Checkout expirado ou recusado devolve o trial | PASS | `curl` no webhook, banco, browser |
| Pagamento aprovado tira os limites | PASS em parte | `curl` e banco: status, `is_trial`, `paid_at` e janela; browser: o banner some e `confirmar-pagamento` vai a `/acessos`. Download e 11º envio 🔒 |
| Editar o trial não tira o trial | não coberto pela Web | `PUT` por `curl` manteve `is_trial = true`; unit cobre. Pela tela, salvar respondeu 400 "usuário informado não é válido" também em evento pago (bug anterior à feature, ver "Fora do escopo") |
| Download do trial bloqueado para qualquer combinação | PASS (download pago 🔒) | `curl` |
| Log sem credencial | PASS | log do processo e tabela `log` |
| Convidado de trial vencido entende o que houve | FALHOU | `curl` (401 `TRIAL_ACCESS_EXPIRED`) e browser 375 px |
| Telas novas nos dois temas e no celular | FALHOU | browser, contraste calculado com `getComputedStyle` |
| 401 em página pública não vira "Sessão expirada" | PASS | browser, `MutationObserver` nos toasts |
| Memória apagada fica fora da contagem | PASS | e2e novo, browser |
| Formulários e cartões do painel no desktop e no celular | PASS | browser 1280 px e 375 px |
| Erro de rede no wizard em português | FALHOU | browser com `POST /event` abortado |

## Achados

| Sev. | Onde | O que acontece | Correção sugerida (para o `/develop`) |
|------|------|----------------|---------------------------------------|
| 🟡 | `apps/web/src/app/(painel)/(public)/entrar/magic/page.tsx` | No tema escuro, a mensagem de erro do link fica cinza (`152,162,179`) sobre o fundo `champagne-dark` (`166,138,100`): contraste de 1.27:1. "Pedir um novo link" fica em 1.07:1, praticamente invisível | usar no escuro a mesma cor clara de texto que a tela já usa (o "Não tem conta? Cadastre-se" usa branco com 90% de opacidade) |
| 🟡 | `apps/web/src/app/(painel)/(public)/entrar/(components)/MagicLinkRequestForm/index.tsx` | A confirmação "Se existir uma conta com..." fica em 2.21:1 no escuro (`208,213,221` sobre `166,138,100`). A descrição do formulário segue a mesma cor | idem |
| 🟡 | `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx` e `shared/components/common/TrialLimitsNotice` | O aviso "Evento de demonstração" da galeria do convidado tem os itens em `dark:text-gray-400` sobre `champagne-dark` com 5% de dourado: 1.24:1 | dar ao aviso um fundo escuro próprio ou texto claro no tema escuro |
| 🟡 | `apps/web/src/app/(painel)/(public)/entrar/page.tsx` | "Receber link de acesso por e-mail" (18 px, negrito, sem quebra) mede 318 px. Num celular de 360 px (emulação Galaxy S25), o botão tem 312 px e o texto passa 3 px da borda dos dois lados. A 375 px reais cabe, mas sem respiro | reduzir a fonte no celular ou permitir quebra de linha |
| 🟡 | `apps/web/src/app/(home)/components/TrialWizard/useTrialOnboarding.ts` | Falha de rede na criação do evento mostra "Network Error": `handleClientError` devolve a mensagem do axios, e o `GENERIC_ERROR` em pt-BR nunca é usado nesse caso | usar o `GENERIC_ERROR` quando o erro não tem resposta da API |
| 🟡 | `apps/web/src/shared/components/common/eventRedirect` e `src/lib/clients/event.ts` | Trial vencido: a API responde 401 `TRIAL_ACCESS_EXPIRED`, mas o celular mostra o toast "Não foi possível acessar o evento" e "Infelizmente o evento em que você está tentando acessar não está mais disponível no momento ou você não tem permissão para acessá-lo.", com contagem de 20 s até a home. O convidado não fica sabendo que o teste acabou | ler o `code` do `FormattedError` e mostrar uma frase própria para `TRIAL_ACCESS_EXPIRED` |
| 🟢 | `confirmar-pagamento/page.tsx` | Com o preço indisponível, "Publicar evento" fica `disabled` com opacidade 1 e o mesmo dourado do botão ativo. Só o cursor muda, e no celular não há cursor | estilo de desabilitado |
| 🟢 | wizard (`ErrorStep`) e `/entrar` | A mesma confirmação tem redação diferente: "Se houver uma conta" no wizard, "Se existir uma conta" em `/entrar` | unificar o texto |
| 🟢 | `entrar/magic/page.tsx` (tema claro) | "Pedir um novo link" em dourado sobre `champagne`: 1.99:1. É o padrão de link dourado da marca nas telas públicas | avaliar junto com o contraste do escuro |

## Fora do escopo (anterior à feature, para o BACKLOG)

1. **Editar evento pelo painel responde 400 "usuário informado não é válido"** para organizador comum, também em evento pago. `editar/page.tsx`, o `update` do `EventService` e o `userId` do `CreateEventDTO` não mudaram nesta branch em relação à `origin/main`. Isso impede o critério "Editar o trial não tira o trial" pela tela. Vale reproduzir na `main` antes de abrir a correção.
2. **`EventForm` deriva o slug sem tirar acento** (`toLowerCase().replace(/ /g, '-')`). Renomear "Jô" gera um slug com "ô", que a API recusa. O `slugify` criado para o wizard resolve.
3. **`DELETE /v1/memory/:id` e `POST /v1/memory/delete-bulk` não conferem o dono.** O próprio e2e apaga a memória de um evento de outra conta e recebe 204. Como o teto do trial conta fotos apagadas, outra conta pode consumir o teto de um trial alheio.
4. **Avisos de hidratação em dev:** id do embed do Instagram na home e `<div>` dentro de `<p>` no `subTitle` do `Container` em `/acessos`.
5. **"1 fotos"** no `EventCard`.

## Evidências do navegador

Os prints estão em `test/e2e/`, que o `.gitignore` descarta. O que cada um mostrou está escrito abaixo, e esse texto é a prova.

| Print | Viewport e tema | O que mostrou |
|-------|-----------------|---------------|
| `01-wizard-email-mobile-light.png` | 375 px, claro | "Criar meu evento" abriu o modal com "Seu e-mail" e "Continuar" (flag ligada) |
| `02-wizard-evento-mobile-light.png` | 375 px, claro | passo do evento com "Casamento Ana & João", de 29/10/2026 a 30/10/2026, e "Voltar" presente antes de a conta existir |
| `03-wizard-sucesso-mobile-light.png` | 375 px, claro | "Seu evento de teste está pronto!", link de 30 minutos e uso único, lista de limites. O banco gravou `casamento-ana-e-joao`, `draft`, `is_trial = true` e `available_until` às 23:59:59.999 de 06/11/2026 (horário de Brasília) |
| `04-acessos-trial-mobile-light.png` | 375 px, claro | banner "Este é um evento de teste" com "Publicar evento", "Disponível até: 06/11/2026", QR code e link `/evento/casamento-ana-e-joao` |
| `05-convidado-trial-mobile-light.png` | 375 px, claro | convidado entrou pelo link do QR no trial em `draft`; "Tirar uma foto" e "Carregar fotos" com estilo |
| `06-galeria-convidado-trial-mobile-light.png` | 375 px, claro | galeria com "0 fotos" e o aviso "Evento de demonstração" com os três limites |
| `07-galeria-convidado-trial-mobile-dark.png` | 375 px, escuro | tema persistiu depois do reload (`theme-store` em `dark`); itens do aviso em 1.24:1 |
| `08-confirmar-pagamento-preco-mobile-light.png` | 375 px, claro | "Valor do Pagamento" de R$ 200,00 antes do clique |
| `09-confirmar-pagamento-preco-falhou-mobile-light.png` | 375 px, claro | `/plan/current` abortado: "Não foi possível carregar o valor agora. Tente de novo em instantes."; botão visualmente igual ao ativo |
| `10-stripe-checkout-teste-mobile.png` | 375 px | checkout da Stripe em sandbox ("New business sandbox", "Área restrita") cobrando R$ 200,00 pelo "Casamento Ana & João" |
| `11-lista-eventos-trial-pendente-mobile-light.png` | 375 px, claro | lista com o trial em "Aguardando pagamento" |
| `12-painel-eventcard-trial-pendente-mobile-light.png` | 375 px, claro | `EventCard` do trial pendente em "Próximo evento" |
| `13-detalhes-trial-pendente-banner-mobile-light.png` | 375 px, claro | clique no `EventCard` abriu `/detalhes`; banner com "Concluir pagamento" |
| `14-confirmar-pagamento-checkout-pendente-mobile-light.png` | 375 px, claro | "Aguardando confirmação do pagamento...", "Seu evento de teste continua funcionando..." e "Voltar ao evento" |
| `15-confirmar-pagamento-apos-expired-mobile-light.png` | 375 px, claro | depois do `expired`, o trial voltou a mostrar o preço e "Publicar evento" |
| `16-publicado-acessos-sem-banner-mobile-light.png` | 375 px, claro | depois do `completed`, `confirmar-pagamento` redirecionou a `/acessos`, sem banner, com "Disponível até: 29/11/2026" |
| `17-entrar-flag-on-mobile-light.png` | 375 px, claro | `/entrar` com "Receber link de acesso por e-mail" |
| `18-entrar-botao-link-galaxy-360.png` | 360 px (Galaxy S25), claro | o rótulo do botão passa da borda dos dois lados |
| `19-entrar-link-yup-invalido-mobile-light.png` | 375 px, claro | "nao-e-email" com o campo em erro e nenhuma requisição |
| `20-entrar-link-confirmacao-mobile-light.png` | 375 px, claro | confirmação genérica para e-mail sem conta, com "Enviar de novo" e "Entrar com senha" |
| `21-magic-link-entrou-painel-mobile-light.png` | 375 px, claro | link do Mailpit levou ao `/painel` |
| `22-magic-link-reaberto-erro-mobile-light.png` | 375 px, claro | "Este link de acesso é inválido ou já foi usado. Cada link funciona uma vez." e "Pedir um novo link", sem toast |
| `23-magic-link-vencido-mobile-light.png` | 375 px, claro | "Este link de acesso expirou. Cada link vale por 30 minutos." |
| `24-magic-link-vencido-mobile-dark.png` | 375 px, escuro | mensagem em 1.27:1 e link em 1.07:1 |
| `25-entrar-link-form-mobile-dark.png` | 375 px, escuro | formulário do link no tema escuro |
| `26-entrar-link-confirmacao-mobile-dark.png` | 375 px, escuro | confirmação em 2.21:1 |
| `27-entrar-senha-errada-mobile-light.png` | 375 px, claro | toast "E-mail ou senha inválidos", campos preenchidos, sem recarregar |
| `28-painel-token-adulterado-sessao-expirada-mobile-light.png` | 375 px, claro | `/entrar` depois do 401 na página privada |
| `29-wizard-email-existente-mobile-light.png` | 375 px, claro | "Já existe uma conta com este e-mail..." com os dois botões |
| `30-wizard-link-enviado-mobile-light.png` | 375 px, claro | "Se houver uma conta com qa-trial-01@qinstante.test, enviamos um link de acesso..." |
| `31-wizard-erro-generico-tentar-novamente-mobile-light.png` | 375 px, claro | "Network Error" com "Tentar novamente" |
| `32-wizard-retry-sem-voltar-mobile-light.png` | 375 px, claro | passo do evento sem "Voltar", com "Jô" e 29/10/2026 preservados |
| `33-wizard-limite-semanal-mobile-light.png` | 375 px, claro | "Você já tem um evento de teste criado nesta semana." e "Ir para o painel" |
| `34-wizard-evento-mobile-dark.png` | 375 px, escuro | modal do antd acompanhando o tema escuro |
| `35-wizard-erro-generico-mobile-dark.png` | 375 px, escuro | "Network Error" no tema escuro |
| `36-wizard-sucesso-apos-retry-mobile-dark.png` | 375 px, escuro | sucesso depois da nova tentativa, legível no escuro |
| `37-wizard-cadastro-desligado-mobile-light.png` | 375 px, claro | "O teste grátis está indisponível agora." e "Entrar"; nenhum usuário criado |
| `38-entrar-flag-off-acesso-link-mobile-light.png` | 375 px, claro | `?acesso=link` com a flag desligada mostrou só e-mail, senha e "Entrar" |
| `39-convidado-trial-vencido-mobile-light.png` | 375 px, claro | toast "Não foi possível acessar o evento" e o texto genérico com "Você será redirecionado em 18..." |
| `40-painel-contagem-apos-apagar-mobile-light.png` | 375 px, claro | "QA evento pago" sem contagem depois de apagar a única foto |
| `41-eventform-desktop-light.png` | 1280 px, claro | `EventForm` em duas colunas |
| `42-eventform-desktop-dark.png` | 1280 px, escuro | tema persistiu depois do reload; `RangePicker` com fundo `28,27,25` |
| `43-confirmar-pagamento-desktop-dark.png` | 1280 px, escuro | bloco de preço de R$ 200,00 legível |
| `44-detalhes-banner-trial-desktop-dark.png` | 1280 px, escuro | banner do trial com "Publicar evento" |
| `45-eventcard-nome-longo-mobile-dark.png` | 375 px, escuro | nome de 64 caracteres truncado como "Casamento d..." |
| `46-planform-desktop-light.png` | 1280 px, claro | `PlanForm` em três colunas (admin do seed) |
| `47-entrar-link-desktop-light.png` | 1280 px, claro | formulário do link no desktop |

Nenhuma tela rolou na horizontal a 375 px. A única sobra medida foi de 1 px em `confirmar-pagamento`, com a barra de rolagem clássica do Chrome headless, que não existe no celular.

Fluxos feitos por `curl` (a rota do webhook não tem guard, como na `main`), sem segredo no corpo:

```
POST /v1/webhook/payment/process-payment
{ "type": "checkout.session.expired" | "checkout.session.completed" | "checkout.session.async_payment_failed",
  "data": { "object": { "id": "<integrator_id do pagamento, lido do banco>" } } }
```

## Ambiente

- **Subido por mim:** Postgres e Mailpit com `POSTGRES_VOLUME_PATH=/tmp/qinstante-e2e-pgdata pnpm db:up` (projeto `qinstante`, conferido em `docker compose ... config`), `pnpm db:migrate` (todas as migrations, inclusive `20260615010715_trial_event_and_magic_link`) e `pnpm --filter @qinstante/api seed:run` (`event_basic` de R$ 200,00 e 30 dias, mais as contas de exemplo admin e John Doe). API com `pnpm --filter @qinstante/api dev` em três configurações: `TRIAL_SIGNUP_ENABLED=true NEW_RELIC_ENABLED=false`, depois `TRIAL_SIGNUP_ENABLED=false`, depois a flag ligada com `SMTP_HOST` vazio. Web com `pnpm dev:web`. Nada no `.env` foi editado.
- **Reutilizado do usuário:** nada. As portas 3000, 4000, 5438, 8025 e 1025 estavam livres.
- **Derrubado:** API e Web por PID (a árvore de cada `pnpm`), sessões do `agent-browser` fechadas, `pnpm db:down` (removeu `events_mvp-database`, `events_mvp-mailpit` e a rede `qinstante_default`), o volume anônimo `7f236e99…` que o meu container criou e o diretório `/tmp/qinstante-e2e-pgdata`. No fim, as portas 3000, 4000, 5438, 8025, 1025 e 5555 estavam livres e `comanda10-database`, `comanda10-redis` e `comanda10-rabbitmq` continuavam de pé.
- **Contas de QA:** de `qa-trial-01@qinstante.test` a `qa-trial-03@qinstante.test` (criadas pelo wizard; entram por magic link) e as contas de exemplo do seed. O banco foi descartado no fim, e nenhuma senha foi gravada aqui.

## Estado de dev alterado

- Banco local novo, criado e descartado nesta rodada. O banco de dev do usuário não foi tocado.
- Stripe, chave de teste: cinco sessões de checkout em sandbox (duas do trial "Casamento Ana & João", uma do trial "Jô" e duas de eventos pagos de teste), nenhuma paga. Sessões de sandbox vencem sozinhas e não cobram nada; por isso não entraram no `docs/PRE-PRODUCTION.md`.
- S3: nenhum envio. Nenhum evento foi criado com capa, nenhuma foto foi enviada pelo convidado, e as memórias usadas nos testes de download foram inseridas por SQL, sem arquivo.
- Os arquivos de teste novos e alterados ficam no working tree para o commit do `/review`.

## Follow-ups

1. **`POSTGRES_VOLUME_PATH` do `apps/api/.env` aponta para `/var/lib/postgresql/data`**, o mesmo caminho do Postgres do comanda10 na VM do Docker. Além disso, o `docker-compose.db.yml` monta o bind em `/var/lib/postgresql3/data`, caminho que o Postgres não usa: os dados vão para um volume anônimo em `/var/lib/postgresql`, e por isso cada `db:down` deixa um volume órfão. Sugestão: um `POSTGRES_VOLUME_PATH` próprio do projeto no `.env.example` e o destino do bind corrigido, numa mudança de infra local separada.
2. **Turbo em `envMode: strict`:** variável passada na linha de comando de `pnpm dev:api` não chega à API. Documentar que a flag vai no `.env`, ou acrescentar `TRIAL_SIGNUP_ENABLED` e `NEW_RELIC_ENABLED` ao `passThroughEnv` do `dev`.
3. **e2e em paralelo:** acompanhar o job `api-e2e`. Se falhar por timeout, usar `--runInBand` ou um `testTimeout` maior em `jest.config-e2e.ts`, e desconectar o `PrismaClient` de `@database/index` no `afterAll`.
4. Os itens de "Fora do escopo" acima.

## Reteste (rodada de correção, 2026-10-29)

- **Escopo:** os 12 commits da rodada de correção (`c1f900c` a `34dcefd`) e a lista "Verificar no `/test` (rodada de correção)" de [`../review/review.md`](../review/review.md), itens 1 a 9. Rodei na mesma sessão de ambiente e navegador do reteste da `web-seo-baseline`.
- **Branch:** `api/feat/trial-event-and-passwordless-auth`, que não é protegida nem do Conductor. Não criei commit nem branch, e nenhum arquivo de código ou de teste mudou nesta etapa.
- **Veredito:** os três critérios que tinham falhado passaram: contraste e botão nas telas novas, frase do trial vencido e erro de rede em pt-BR no wizard. A posse no delete de memória responde como a revisão descreveu. `test = done` no `STATE.md`.

### Gates

| Gate | Comando | Resultado |
|------|---------|-----------|
| API unit | `pnpm --filter @qinstante/api test` | 34 suítes, 190 testes passando, em 155 s (load average da máquina entre 10 e 36) |
| API e2e, em série | `pnpm --filter @qinstante/api test:e2e --runInBand` | 23 suítes, 47 testes passando em 41,7 s; o schema `test_<uuid>` foi apagado no fim |
| Tudo | `pnpm check` (sem `--force`) | saída 0. Lint, typecheck e test: 6 tarefas, 5 do cache (só `api:generate` rodou); build: 3 tarefas, 2 do cache. Nenhum arquivo de `apps/` mudou desde o `pnpm check` do `/review`, então o cache vale |
| Web lint | dentro do `pnpm check` | 0 erros, os 2 avisos antigos (`paginationTable`, `useQueryParams`) |
| Web typecheck | dentro do `pnpm check` | ok |
| Web build | `pnpm --filter @qinstante/web build`, fora do turbo, para o `next start` do reteste de SEO | saída 0, 15 páginas estáticas |

Não criei teste. Os unitários e os e2e da rodada (posse no delete individual e em lote, `TrialAccessExpired`, magic link, `listEvents`) rodaram dentro da suíte completa.

### Verificar no `/test` da rodada: veredito por item

| # | Item | Veredito | O que medi |
|---|------|----------|------------|
| 1 | Contraste a 375 px, claro e escuro | Confirmado | Todos os textos novos ficaram acima de 4.5:1; o menor valor foi 6.09:1, nos itens do aviso da galeria no claro. Números na tabela abaixo |
| 2 | "Receber link de acesso por e-mail" a 320, 360 e 375 px | Confirmado, com achado 🟢 | A 360 px (emulação Galaxy S25): uma linha, rótulo de 282,3 px num botão de 312 px, 14,8 px de folga de cada lado. A 375 px: uma linha, 282,3 px num botão de 327 px. A 320 px: duas linhas, bloco de texto de 40 px dentro do botão de 50 px (5 px acima e 5 px abaixo), sem rolagem horizontal. A quebra cai no hífen: "Receber link de acesso por e-" na primeira linha e "mail" sozinho na segunda |
| 3 | Trial vencido pelo `?t=` e pelo cookie | Confirmado | Pelo `?t=`, a frase própria apareceu no toast e na tela. Pelo cookie, apareceu o texto genérico, o que a revisão já esperava (follow-up 9). Detalhes abaixo |
| 4 | Erro de rede no wizard | Confirmado | Com `POST /api/v1/event` abortado no navegador: "Não foi possível criar seu evento agora. Verifique sua conexão e tente novamente.", "Tentar novamente" e "Receber link de acesso por e-mail", no claro e no escuro (6.68:1 no escuro). O cadastro foi chamado uma vez (200); a nova tentativa, sem a rota abortada, respondeu 201, o passo do evento não mostrou "Voltar" e manteve "Retest Rede" e as datas de 29/10/2026 a 30/10/2026 |
| 5 | Erro de rede fora do wizard | Confirmado no painel; convidado 🔒 | Com `POST /api/v1/event/<id>/convert-to-paid` abortado, o clique em "Publicar evento" mostrou o toast "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente." (capturado por `MutationObserver`). Nenhuma linha em `payment` e nenhuma sessão na Stripe. O envio de foto do convidado não foi feito: o bucket do `.env` é o de produção |
| 6 | "Publicar evento" com `/plan/current` falhando | Confirmado | No claro: "Não foi possível carregar o valor agora. Tente de novo em instantes.", botão `disabled` com `opacity` 0.5 (classes `opacity-50 hover:opacity-50`) e cursor `not-allowed`. No escuro: `opacity` 0.5 sobre o fundo `168,132,50`, e o hover manteve 0.5. Nos dois temas o clique não gerou requisição a `convert-to-paid`. Sem a rota abortada, o botão voltou habilitado com `opacity` 1 |
| 7 | Confirmação do wizard | Confirmado | Wizard com um e-mail que já tem conta, depois "Receber link de acesso por e-mail": "Se existir uma conta com qa-retest-01@qinstante.test, enviamos um link de acesso…", o mesmo começo de frase de `/entrar` |
| 8 | Apagar fotos | Confirmado | Detalhes abaixo |
| 9 | Suíte e2e completa em série | Confirmado | 47 de 47 |

**Contraste.** Medi com `getComputedStyle` no texto e em cada ancestral, compondo as cores num canvas de 1 px na ordem do DOM. O canvas resolve o `oklch` e o alpha do Tailwind 4, e a razão sai pela fórmula da WCAG 2.1. As mensagens têm 14 px; o link, 16 px em semibold; o aviso da galeria, 12 px.

| Tela e texto | Tema | Texto sobre fundo (RGB medido) | Medido | Esperado no handoff |
|--------------|------|--------------------------------|--------|---------------------|
| `/entrar/magic`, link vencido: "Este link de acesso expirou. Cada link vale por 30 minutos." | claro | `52,64,84` sobre `255,255,255` | 10.46 | 10.46 |
| `/entrar/magic`, "Pedir um novo link" | claro | `28,27,25` sobre `255,255,255` | 17.21 | 17.21 |
| `/entrar/magic`, link vencido | escuro | `208,213,221` sobre `28,27,25` | 11.67 | 11.67 |
| `/entrar/magic`, "Pedir um novo link" | escuro | `250,250,250` sobre `28,27,25` | 16.49 | 16.49 |
| `/entrar/magic`, link reaberto: "Este link de acesso é inválido ou já foi usado. Cada link funciona uma vez." | claro / escuro | as mesmas cores do link vencido | 10.46 / 11.67; o link, 17.21 / 16.49 | 10.46 / 11.67 |
| `/entrar?acesso=link`, descrição | claro / escuro | `52,64,84` sobre branco / `208,213,221` sobre `28,27,25` | 10.46 / 11.67 | 10.46 / 11.67 |
| `/entrar?acesso=link`, confirmação "Se existir uma conta com…" | claro / escuro | idem | 10.46 / 11.67 | 10.46 / 11.67 |
| Galeria do convidado, "Evento de demonstração" | claro / escuro | `28,27,25` sobre `244,227,198` / `250,250,250` sobre `28,27,25` | 13.65 / 16.49 | 16.49 no escuro |
| Galeria do convidado, itens do aviso | claro / escuro | `71,84,103` sobre `244,227,198` / `152,162,179` sobre `28,27,25` | 6.09 / 6.68 | 6.15 / 6.68 |
| Wizard, erro de rede | escuro | `152,162,179` sobre `28,27,25` | 6.68 | 6.68 |
| Wizard, confirmação do link | claro | `71,84,103` sobre branco | 7.69 | não listado |

Na galeria, o tema escuro continuou depois do reload (`theme-store` em `dark`).

**Trial vencido.** Usei o trial `retest-rede`, com `available_until` um dia no passado:

- Pelo link com `?t=`: `POST /api/v1/auth/sign-in-by-token` respondeu 401 e, por `curl`, o corpo foi `{"message":"O período de acesso do evento trial expirou","statusCode":401,"code":"TRIAL_ACCESS_EXPIRED"}`. O celular a 375 px mostrou o toast "O período de acesso deste evento de demonstração terminou.", a mesma frase como título da tela, "Você será redirecionado em 20..." e "Voltar para a página inicial". O texto genérico não apareceu e o `?t=` saiu da URL.
- Pelo cookie: entrei com a janela aberta, o cookie `eventToken` ficou gravado, e só então movi `available_until` para o passado. Ao abrir `/evento/retest-rede` sem `?t=`, `GET /api/v1/event/guest/<id>` respondeu 401, e a tela mostrou o toast "Não foi possível acessar o evento" com o texto genérico. Por `curl`, com o mesmo token no cabeçalho `event-token`, a resposta foi 401 `{"message":"Event authentication failed"}`, sem `code`. Ou seja, mesmo com o JWT ainda válido, o guard recusa antes do `findEventByIdForGuest`. O follow-up 9 cobre também este caso: a janela termina antes do token.
- O caso natural, com o cookie já vencido, não medi. Pelo código, o cookie e o token vencem em `availableUntil`; sem cookie, o `EventContext` chama `handleFailedAuthentication()` sem erro e mostra o texto genérico.

**Apagar fotos.** Inseri por SQL 5 memórias sem arquivo no trial de `qa-retest-01@qinstante.test`.

- Conta comum do seed, que é outro organizador: `DELETE /v1/memory/:id` respondeu 404 "Memória não encontrada". `POST /v1/memory/delete-bulk` com duas memórias respondeu 404 "Algumas memórias não foram encontradas, atualize a página e tente novamente", e o mesmo com `isAdmin: true` e `userId` no corpo (o `whitelist` descarta os dois). Sem token, 401. As 5 memórias continuaram com `deleted_at` nulo.
- Conta admin do seed, no mesmo evento alheio: `DELETE /v1/memory/:id` 204 e `delete-bulk` com uma memória 204, as duas com `deleted_at` preenchido.
- Dono, em `/detalhes` a 375 px no escuro: contador em "3 Fotos". Usei "Selecionar", marquei uma foto e toquei na lixeira; o modal perguntou "Tem certeza que deseja deletar 1 fotos selecionadas?". Depois de "Confirmar", `POST /api/v1/memory/delete-bulk` respondeu 204, a lista recarregou, o contador foi a 2 e a memória ficou com `deleted_at`.
- Nenhuma chamada ao S3: as memórias não têm arquivo, e o log da API não tem envio nem remoção de objeto.

### Critérios de aceite: o que mudou

| Critério | Antes | Agora | Meio |
|----------|-------|-------|------|
| Convidado de trial vencido entende o que houve | FALHOU | PASS pelo link com `?t=`; pelo cookie, texto genérico (follow-up 9) | browser 375 px, `curl` |
| Telas novas nos dois temas e no celular | FALHOU | PASS nos textos que a rodada mudou; os tokens do design system continuam abaixo de 4.5:1 por decisão do usuário (follow-up 1 da revisão) | browser 320, 360 e 375 px, contraste medido |
| Erro de rede no wizard em português | FALHOU | PASS | browser, claro e escuro, com `POST /event` abortado |
| Só o dono ou o admin apaga memória (novo) | não existia | PASS | `curl` com outra conta e com admin, browser como dono, banco |

Os outros critérios continuam como na rodada anterior. Os que ficaram sem cobertura (capa grande, teto no celular, download pago, editar o trial pela tela, nomes pt-BR que faltaram) dependem de upload ao S3 de produção ou de um bug anterior à feature, e esta rodada não mexeu neles.

### Lacunas da rodada

| Lacuna | Veredito |
|--------|----------|
| Contraste medido no browser, não só calculado dos tokens (handoff) | Fechada: os números medidos batem com a tabela do handoff, com diferença de até 0.06 nos itens do aviso no claro (mistura em oklab) |
| Largura do rótulo a 16 px, estimada pelo handoff em 283 px | Fechada: 282,3 px medidos |
| Erro de rede no envio de foto do convidado | Continua aberta: precisa de upload, e o bucket do `.env` é o de produção |
| Frase do trial vencido pelo cookie | Saiu de escopo: follow-up 9 da revisão |

### Achados

| Sev. | Onde | O que medi | Sugestão |
|------|------|------------|----------|
| 🟢 | `apps/web/src/app/(painel)/(public)/entrar/page.tsx` | A 320 px o rótulo quebra no hífen de "e-mail" e deixa "mail" sozinho na segunda linha. Fica dentro do botão; é só tipografia | Hífen inseparável (`e&#8209;mail`) ou `whitespace-nowrap` em "por e-mail" |
| 🟢 | `PhotoGrid` (galeria do convidado e do painel), anterior à feature | No escuro, "Nenhuma foto encontrada" fica em `152,162,179` sobre `166,138,100` (1.27:1) e "As fotos aparecerão aqui quando forem adicionadas ao evento", em 1.53:1. O texto vem da `main`, mas todo trial começa com a galeria vazia, logo abaixo do aviso de demonstração | Juntar ao follow-up de contraste dos tokens do design system |
| 🟢 | modal de exclusão em `/detalhes`, anterior à feature | "Tem certeza que deseja deletar 1 fotos selecionadas?" | Juntar ao follow-up do "1 fotos" |

Nota para quem repetir: o glob `**/api/v1/event` do `network route` do `agent-browser` não interceptou a requisição; só a URL exata funcionou (`http://localhost:3000/api/v1/event`). A primeira tentativa criou o trial de `qa-retest-02@qinstante.test` sem erro.

### Evidências do navegador

Os prints ficam em `test/e2e/`, que o `.gitignore` descarta; o texto abaixo é a prova. Nenhum print mostra pessoa: a galeria e os detalhes não têm foto.

| Print | Viewport e tema | O que mostrou |
|-------|-----------------|---------------|
| `r1-01-wizard-erro-rede-mobile-light.png` | 375 px, claro | erro de rede em pt-BR com "Tentar novamente" e "Receber link de acesso por e-mail" |
| `r1-02-wizard-erro-rede-mobile-dark.png` | 375 px, escuro | o mesmo passo no escuro, com o modal do antd acompanhando o tema |
| `r1-03-entrar-botao-link-galaxy-360-light.png` | 360 px (Galaxy S25), claro | o rótulo numa linha, com folga dos dois lados |
| `r1-04-entrar-botao-link-320-light.png` | 320 px, claro | o rótulo em duas linhas dentro da borda, quebrado em "e-" / "mail" |
| `r1-05-entrar-link-form-mobile-light.png` | 375 px, claro | descrição do formulário num cartão branco |
| `r1-06-entrar-link-confirmacao-mobile-light.png` | 375 px, claro | confirmação "Se existir uma conta com…" |
| `r1-07-entrar-link-confirmacao-mobile-dark.png` | 375 px, escuro | confirmação num cartão `matte-black` sobre o fundo dourado, com "Enviar de novo" e "Entrar com senha" |
| `r1-08-entrar-link-form-mobile-dark.png` | 375 px, escuro | descrição do formulário no escuro, depois do reload |
| `r1-09-magic-link-vencido-mobile-dark.png` | 375 px, escuro | cartão escuro com a mensagem de link vencido e "Pedir um novo link" em branco, sublinhado em dourado |
| `r1-10-magic-link-vencido-mobile-light.png` | 375 px, claro | o mesmo cartão em branco |
| `r1-11-magic-link-reaberto-mobile-dark.png` | 375 px, escuro | link já usado: "Este link de acesso é inválido ou já foi usado. Cada link funciona uma vez." |
| `r1-12-galeria-aviso-demo-mobile-light.png` | 375 px, claro | aviso "Evento de demonstração" com os três limites |
| `r1-13-galeria-aviso-demo-mobile-dark.png` | 375 px, escuro | aviso num bloco `matte-black` com borda dourada; abaixo, "Nenhuma foto encontrada" quase sumindo no fundo dourado |
| `r1-14-convidado-trial-vencido-link-mobile-light.png` | 375 px, claro | toast e título com "O período de acesso deste evento de demonstração terminou.", contagem em 20 e "Voltar para a página inicial" |
| `r1-15-publicar-desabilitado-mobile-light.png` | 375 px, claro | "Publicar evento" apagado abaixo da mensagem de preço indisponível |
| `r1-16-publicar-desabilitado-mobile-dark.png` | 375 px, escuro | o mesmo no escuro |
| `r1-17-painel-erro-rede-toast-mobile-dark.png` | 375 px, escuro | `confirmar-pagamento` com R$ 200,00 e "Publicar evento" habilitado, depois do clique com `convert-to-paid` abortado. O toast já tinha sumido quando o print saiu; o texto dele veio do `MutationObserver` |
| `r1-18-detalhes-apos-apagar-mobile-dark.png` | 375 px, escuro | `/detalhes` com o contador em 2 depois de apagar uma foto |

### Ambiente

Uma sessão só, compartilhada com o reteste da `web-seo-baseline`. As portas 3000, 4000, 5438, 8025 e 5555 estavam livres no início. A 1025 tinha só uma conexão de saída do `identityservicesd` do macOS, sem processo escutando; não era ambiente do usuário.

| Serviço | Como subi | Como derrubei |
|---------|-----------|---------------|
| Postgres e Mailpit | conferi `name: qinstante` no `docker compose config`; `POSTGRES_VOLUME_PATH=/tmp/qinstante-retest-pgdata pnpm db:up`, `pnpm db:migrate` (todas as migrations, até `20260615010715_trial_event_and_magic_link`) e `pnpm --filter @qinstante/api seed:run` | `pnpm db:down` (removeu `events_mvp-database`, `events_mvp-mailpit` e a rede `qinstante_default`); apaguei o volume anônimo `d1fc6b35…` que o container criou e o diretório `/tmp/qinstante-retest-pgdata` |
| API | `TRIAL_SIGNUP_ENABLED=true NEW_RELIC_ENABLED=false pnpm --filter @qinstante/api dev`; `GET /v1/auth/sign-up-passwordless/status` respondeu `{ "enabled": true }` | `kill` nos PIDs da árvore; o `node` da API e o `nest start` não saíram com SIGTERM e levaram `kill -9`, os dois da minha árvore |
| Web, desenvolvimento | `pnpm dev:web`, para os fluxos do trial | `kill` nos PIDs da árvore; o `next-server` levou um segundo `kill` |
| Web, produção | `pnpm --filter @qinstante/web start`, só depois de derrubar o `next dev`, para o SEO | `kill` nos PIDs da árvore; o `next-server` levou `kill -9` |
| Navegador | sessões `agent-browser` nomeadas, comandos em sequência | fechei cada sessão pelo nome |

No fim, as portas 3000, 4000, 5438, 8025, 1025 e 5555 estavam sem processo escutando, nenhum processo do workspace continuava de pé, e `comanda10-database`, `comanda10-redis` e `comanda10-rabbitmq` continuavam rodando. Os arquivos temporários com links e tokens de QA em `/tmp` foram apagados.

### Estado de dev alterado

- Banco local criado e descartado nesta rodada. O banco de dev do usuário não foi tocado.
- Contas de QA: `qa-retest-01@qinstante.test` a `qa-retest-03@qinstante.test`, criadas pelo wizard e sem senha; entraram por magic link do Mailpit. As contas do seed (admin e John Doe) foram usadas no `curl`; a senha delas é a do seed e não está neste relatório.
- Mudanças por SQL no banco descartado: `available_until` dos trials, `expires_at` de um magic link, 5 memórias sem arquivo e uma linha em `file` apontando para uma imagem pública da própria web (usada no SEO).
- Stripe: nenhuma sessão de checkout. O único `convert-to-paid` foi abortado no navegador, e a tabela `payment` terminou vazia.
- S3: nenhum envio nem remoção.
- `apps/web/.next` ficou com o build de produção desta rodada. Não é versionado.

### Follow-ups

Quem registra no `specs/BACKLOG.md` é o `/spec --sync`.

1. Quebra de "e-mail" no hífen a 320 px (achado 🟢 acima).
2. Contraste de "Nenhuma foto encontrada" e do subtítulo na galeria vazia no escuro, junto com o follow-up 1 da revisão (tokens do design system).
3. "1 fotos" também no modal de exclusão de `/detalhes`, junto com o follow-up 8 da revisão.
4. Follow-up 9 da revisão, agora com a medição: o guard do convidado recusa com 401 sem `code` mesmo quando o JWT ainda vale e a janela do trial já terminou.
5. Erro de rede no envio de foto do convidado: medir quando houver um bucket de teste.
