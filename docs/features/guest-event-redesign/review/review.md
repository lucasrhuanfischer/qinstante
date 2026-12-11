# Revisão — Novo layout da experiência do convidado (início, galeria e ranking)

Escopo: working tree da branch `api/feat/guest-event-redesign` contra `api/feat/guest-challenges-ranking`
(nenhum commit próprio ainda; `git diff api/feat/guest-challenges-ranking...HEAD` sai vazio). 21 arquivos
alterados e 9 novos na API; 23 alterados ou apagados e 12 novos na Web; spec nova e `BACKLOG.md`; artefatos em
`docs/features/guest-event-redesign/`. Sem migration.

## Branch

- Nome: `api/feat/guest-event-redesign`, reutilizada. Saiu de `api/feat/guest-challenges-ranking` e não tem
  upstream (`git rev-parse --abbrev-ref @{u}` falha), então não foi pushada.
- Validação pelo regex do padrão `<project>/<type>/<title>`: **passou** (`branch OK`). Não houve rename.
- O `project` é `api` porque o slice começa na API e atravessa as duas apps, como manda a
  `git-commits.md`.

## Resultado

Nada bloqueante. Quatro pontos corrigidos na Web e um no `BACKLOG.md`; os gates estáticos passam nas duas
apps, inclusive o `next build`.

### 🔴 Bloqueante

- Nenhum.

### 🟡 Atenção

- `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/RankingSheet/index.tsx:126-127` — o pódio era
  `top.slice(0, 3)` e o estilo vinha de `PODIUM_STYLES[entry.position]`, que só tem as chaves 1, 2 e 3. A API
  filtra do `top` quem não tem nome encontrado (`getGuestChallengeRanking.service.ts:43-45`, convidado
  apagado); se isso acontecer com alguém do pódio, o 4º colocado cai na terceira coluna e `style.column` lança
  `TypeError` dentro da folha. **Corrigido**: pódio e lista separados por `position <= PODIUM_SIZE`.
- `RankingSheet/index.tsx` — a folha tinha `role="dialog"` e `aria-modal`, mas o foco ficava no botão que a
  abriu, atrás do véu. **Corrigido**: o foco vai para o botão de fechar quando a folha fica visível e volta
  para quem estava focado ao fechar.
- `RankingButton/index.tsx:36` — o `onClose` era uma arrow function nova a cada render. Como o efeito da
  folha depende de `onClose`, qualquer re-render do pai (o `RankingCard` re-renderiza quando a query do
  ranking volta) desmontava e remontava o listener e a trava de scroll; com a devolução de foco acima, também
  tiraria o foco da folha. **Corrigido** com `useCallback`.
- `GalleryHeader/index.tsx:57` — `aria-label="Ver ranking"` fixo sobrescrevia o texto visível "12º" (o leitor
  de tela perdia a posição e o nome acessível não continha o rótulo visível). **Corrigido**: com posição, o
  rótulo é "Ranking, você está em 12º lugar"; sem posição, "Ver ranking".
- `specs/BACKLOG.md:108` e `:124` — a spec nova entrou como #6 e empurrou a fila, mas duas referências cruzadas
  continuavam com os números antigos ("as #6 e a #7" e "Logo depois da #6"), agora apontando para a spec
  errada. **Corrigido** para #7/#8 e #7.

### 🟢 Sugestão / nit

- `RankingSheet/index.tsx`, degrau do pódio — `aria-label` num `span` genérico é ignorado pelos leitores de
  tela. **Corrigido**: o número ganhou um `sr-only` "º lugar".
- `apps/web/src/shared/types/dtos/memory/memory.ts:9` — `challengeId?: string | null` é opcional, mas o
  `toDTO` sempre manda o campo. Bater exato seria `challengeId: string | null`. Não mudei: é inofensivo e
  qualquer objeto `MemoryDTO` montado à mão na Web passaria a precisar do campo.
- `CameraButton` — sem o `Button` do antd, o estado `loading={isCapturing}` ("Acessando câmera...") sumiu do
  dock e do cartão do desafio. O `isCapturing` continua no store e o `finally` o zera; só falta o retorno
  visual. Fica como observação para o `/test`.
- `specs/BACKLOG.md:58-70` — os contadores já estavam defasados antes deste diff ("10 specs", `proposed` 3);
  pelo frontmatter hoje são 6 `proposed`, 3 `approved`, 3 `in-progress`, 1 `deferred`. A linha da #1 ainda diz
  "A #3 a #6 esperam por ela". Fica para o `/spec --sync`.
- Janela de deploy: no merge, a API e a Web publicam separadas. Se a Vercel publicar antes do container da
  API subir, `mine`/`fromChallenge` são descartados pelo `whitelist` (lista sem filtro), o painel mostra "–"
  e a linha fixa da folha mostraria "Você · undefined" por alguns minutos. Nenhum campo foi removido, então a
  Web antiga continua funcionando com a API nova.

### ✅ OK

- **Autorização de "Minhas"**: `listMemories.controller.ts:33` passa `session?.guestId`, que vem do
  `eventSession` gravado pelo `JwtEventStrategy`. O `guestId` da query não tem decorator de validação e cai no
  `whitelist: true` do `ValidatedQuery`; mesmo que passasse, a chave é sobrescrita depois do spread. O service
  (`listMemories.service.ts:22-33`) só aplica `guestId` com `mine`, lança `GuestNotIdentified` (400) para
  anônimo e descarta `mine`/`guestId` no caminho do organizador. `hidden: false` continua forçado para o
  convidado.
- **`guest-count`**: `JwtAuthGuard` no controller, posse ou admin conferidos no service, evento alheio e
  inexistente respondem 404 com a mesma mensagem. `countByEvent` usa `this.manager()`, então o soft delete é
  respeitado. Módulo registrado em `eventGuest.module.ts`; o `EventRepositoryFactory` já provê
  `IEventGuestRepositorySymbol`.
- **Convidado nunca recebe contagem de convidados/participantes**: nenhuma rota do convidado devolve esse
  número (`GuestChallengeRankingDTO` tem só `top`, `me`, `prize`, `state`, `enabled`), e nenhuma tela do
  `(event)` mostra. O único total na galeria é o de fotos (`meta.total`). A contagem só é chamada pelo
  `EventHeader` do painel.
- **`pointsToPodium`** é função pura em `domain/challenge/services/`, sem infra. A regra bate com a spec
  (3º colocado − convidado + 1; nulo no pódio ou com menos de 3 pontuando). O único comentário novo do diff
  (`pointsToPodium.ts:11`) explica o desempate, que é regra não evidente.
- **Contrato API ↔ Web**: `MemoryDTO.challengeId`, `GuestRankingSelfDTO` (`name`, `pointsToPodium`),
  `EventGuestCountDTO` e `ListPaginatedMemoryRequest` (`fromChallenge`, `mine`) espelhados na Web.
  `EventGuestService.countByEvent` já está registrado nos dois clients. Os outros consumidores de
  `GET /v1/memory` (galeria e apresentação do painel) não leem o campo novo.
- **Leveza da frente do convidado**: nenhuma dependência nova (`package.json` e lockfile intactos). A folha
  continua atrás de `next/dynamic` com `ssr: false`, carregada só no primeiro toque; no build, o texto da
  folha está em chunks separados dos que têm o código da página. O ranking não tem `refetchInterval`
  (`useGuestChallengeRanking.ts`, só `staleTime: 30_000`). Os componentes novos e reescritos não importam
  `@ant-design/icons` nem o `Modal`/`Button` do antd; só `MemoryPreview` e `GuestIdentityForm`, que não
  mudaram, ainda usam.
- **Capa**: `ProgressiveImage` → `next/image` com `fill`, `priority` e
  `sizes="(max-width: 768px) 100vw, 768px"`. Miniatura da galeria com `sizes="52px"` e grade com
  `sizes="(max-width: 768px) 33vw, 256px"`.
- **Dock e safe area**: dock `fixed` com `bottom: calc(14px + env(safe-area-inset-bottom))`; o `main` do layout
  reserva `pb-[calc(7rem+env(safe-area-inset-bottom))]` enquanto o dock existe e `pb-8` com evento encerrado.
  O CSS gerado no build tem `calc(7rem + env(safe-area-inset-bottom))`, então o Tailwind tratou o operador.
  A folha (`z-[60]`) fica acima do dock (`z-50`) e a prévia de envio (`z-[9999]`) acima de tudo.
- **Botões só com ícone**: tema (`Alternar tema`), atualizar e fechar ranking, selo de foto de desafio
  (`role="img"` + `aria-label`), células da grade (`Abrir foto…`). Filtros com `aria-pressed`, botão do ranking
  com `aria-haspopup="dialog"`.
- **Dark mode**: todo componente novo declara variante `dark:` com os tokens do tema (`matte-black`,
  `matte-black-contrast`, `soft-gold`, `soft-gold-dark`, `champagne`, `snow-white`), seguindo o mapa da
  seção 5.4 do plano. A única cor fora dos tokens é a sombra do dock em `rgba`, que não muda com o tema.
- **Arquivos apagados**: `PhotoSelector`, `mobileNavbar` e `RankingModal` não têm mais nenhum import
  (`rg` em `apps/` e nos docs). O `apps/web/CLAUDE.md` foi atualizado.
- **Comentários**: nenhum comentário novo na Web; nenhuma referência a artefato do fluxo no código.
- **Spec**: o que foi entregue cobre os cinco itens do corte de MVP e as regras de negócio de
  `specs/guest-event-redesign.md`. Não há divergência a registrar.
- **Segredo**: a varredura em `docs/features/guest-event-redesign/` e na spec só acha as palavras
  `event-token`/`token` em texto descritivo; nenhum valor. Os protótipos são HTML estático sem foto nem
  e-mail real.

### 👁 Verificar no `/test`

Nenhuma tela foi aberta num navegador pelo `/develop`, e a revisão não abre. Em ordem de risco:

1. **"Minhas" só traz as fotos de quem está no token.** É a regra de segurança do corte. Repro: dois
   convidados identificados no mesmo evento, cada um envia uma foto; com o token de A,
   `GET /v1/memory?eventId=<id>&mine=true&guestId=<B>` deve trazer só as de A. O e2e cobre; rodar a suíte e
   repetir com `curl` contra a API local.
2. **O convidado não vê contagem de convidados ou participantes.** Percorrer início, galeria (os três
   filtros) e folha do ranking, anônimo e identificado; nenhum texto com número de pessoas. Com o
   `event-token`, `GET /v1/event/<id>/guest-count` deve dar 401.
3. **Fim da página e da grade não ficam atrás do dock**, em 375 px, com e sem safe area (iPhone com home
   indicator). Rolar até a última linha da grade e até o fim do início.
4. **Folha do ranking**: abre por `RankingCard` e pelo chip da galeria; fecha no X, no véu e no Esc; trava o
   scroll do `body`; o foco vai para o botão de fechar e volta ao gatilho ao fechar; o botão de fechar não
   ganha anel de foco visível em toque. Conferir no DevTools que o chunk da folha só baixa no primeiro toque.
5. **Pódio** com 1, 2 e 3 pontuando e com mais de 3; a linha fixa mostra "Você · <nome>" e "faltam N para o
   pódio" só fora do pódio completo (tabela de estados da seção 5.3 do plano, inclusive desclassificado e
   evento encerrado).
6. **"Fotografar desafio"** manda `challengeId` no payload; "Tirar foto" e "Da galeria" do dock não mandam.
   Depois do envio pela galeria, a foto aparece na grade sem recarregar.
7. **Troca de filtro**: esqueleto e "Carregando fotos…" durante a troca, total do cabeçalho acompanha o
   filtro, estados vazios por filtro, "Desafios" some com desafios desligados, "Minhas" some para anônimo.
8. **Depois de "Participar"**, o cartão escuro some e entram `RankingCard` + `ChallengeCard` sem recarregar
   (depende da query key com `guestId`).
9. **Capa**: largura pedida ao `/_next/image` no celular corresponde a 100vw; capa sem foto com o degradê
   champagne; claro e escuro.
10. **Dock com câmera lenta**: sem o "Acessando câmera..." de antes, conferir se toques repetidos em "Tirar
    foto" durante a captura abrem duas vezes a câmera.
11. **Painel**: "N Convidados identificados" no `EventHeader`, "–" enquanto carrega, quebra de linha em 375 px.

### Lacunas de teste

| Lacuna (do handoff) | Veredito |
|---------------------|----------|
| Web sem teste automatizado; comportamento de UI fica com o `/test` | continua aberta (por desenho do repo) |
| "Minhas" para anônimo só provado na API; a Web depende do `GalleryFilters` | continua aberta; item 7 acima |
| `web build` não rodado | **fechada**: `pnpm --filter @qinstante/web build` passou nesta revisão |

API: todo use case novo ou alterado tem `*.service.spec.ts` com o caminho feliz e cada `throw`
(`countEventGuests`, `listMemories`, `getGuestChallengeRanking`) e `pointsToPodium` tem spec própria. Os
e2e cobrem guard (401 com `event-token` no `guest-count`), `whitelist` do `guestId` e a consulta Prisma dos
filtros. Nenhuma lacuna nova.

## Correções aplicadas

| Arquivo | O que mudou |
|---------|-------------|
| `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/RankingSheet/index.tsx` | pódio e lista por `position` em vez de `slice`; foco no botão de fechar ao abrir e devolução ao fechar; `sr-only` "º lugar" no degrau no lugar do `aria-label` |
| `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/RankingButton/index.tsx` | `onClose` estável com `useCallback` |
| `apps/web/src/app/(event)/(private)/evento/[slug]/(utils)/ranking.ts` | `PODIUM_SIZE` exportado para a folha |
| `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GalleryHeader/index.tsx` | `aria-label` do chip inclui a posição |
| `specs/BACKLOG.md` | referências cruzadas renumeradas (#7/#8 e #7) |

## Raio de impacto

- `GET /v1/memory`: dois parâmetros opcionais e `challengeId` no DTO. Consumidores: galeria do convidado
  (usa), galeria e apresentação do painel (ignoram). `POST /v1/memory` passa a devolver `challengeId`, sem
  consumidor.
- `GET /v1/challenge/ranking`: `me.name` e `me.pointsToPodium`. Consumidores: `RankingCard`,
  `GalleryHeader`, `RankingSheet`.
- `GET /v1/event/:eventId/guest-count`: rota nova. Consumidor: `EventHeader` via `useEventGuestCount`. Não
  colide com `GET /v1/event/:id` (número de segmentos diferente).
- `useInfiniteMemoryQuery` (do painel) agora também é invalidado pelo envio do convidado; no painel isso só
  antecipa um refetch que o polling de 1 minuto já fazia.
- `ThemeToggleButton` ganhou `type="icon"`; as variantes `primary`/`secondary` usadas na home, no onboarding
  e no layout público não mudaram.
- Migration: nenhuma.

## Decisões em aberto

- **Destino da PR.** A branch saiu de `api/feat/guest-challenges-ranking`, que ainda não está na `main`.
  PR direto para a `main` carregaria os commits da feature anterior. Recomendação: abrir a PR contra
  `api/feat/guest-challenges-ranking` enquanto ela não for mergeada, ou esperar o merge dela e abrir contra a
  `main`.

## Lint, typecheck e build

| Comando | Resultado |
|---------|-----------|
| `pnpm --filter @qinstante/api lint` | 0 problemas |
| `pnpm --filter @qinstante/api typecheck` | ok |
| `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos antigos (`paginationTable`, `useQueryParams`) |
| `pnpm --filter @qinstante/web typecheck` | ok (rodado depois das correções, separado do build) |
| `pnpm --filter @qinstante/web build` | ok; `/evento/[slug]` e `/evento/[slug]/fotos` compilam |

Suíte Jest não rodada aqui (é do `/test`); o handoff registra 349 unit e 129 e2e passando antes das correções,
que não tocaram a API.

## Plano de commits

Ordem: API → Web → `docs(specs)` → `docs(features)`. Para os arquivos apagados, usar `git add -A -- <caminho>`
(ou `git rm`). Os commits intermediários da Web não compilam sozinhos (o `RankingButton` passa a exigir
`children` no commit 5 e os últimos chamadores antigos só mudam nos commits 6 e 7); o estado final passa em
todos os gates.

1. `feat(api): add challenge and own-photo filters to the memory list`
   - `apps/api/src/module/event/dto/memory.dto.ts`
   - `apps/api/src/module/event/mappers/memory.mapper.ts`
   - `apps/api/src/module/event/repositories/memory.repository.interface.ts`
   - `apps/api/src/module/event/repositories/implementations/memory.repository.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/dto/listMemories.dto.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.controller.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.error.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.service.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.service.spec.ts`
   - `apps/api/src/module/event/useCases/memory/listMemories/listMemories.controller.e2e-spec.ts`
   - `apps/api/src/module/event/useCases/memory/createMemory/createMemory.controller.e2e-spec.ts`
2. `feat(api): tell the guest how many points are missing for the podium`
   - `apps/api/src/module/event/domain/challenge/challenge.consts.ts`
   - `apps/api/src/module/event/domain/challenge/services/pointsToPodium.ts`
   - `apps/api/src/module/event/domain/challenge/services/pointsToPodium.spec.ts`
   - `apps/api/src/module/event/dto/challengeRanking.dto.ts`
   - `apps/api/src/module/event/useCases/challenge/getGuestChallengeRanking/getGuestChallengeRanking.service.ts`
   - `apps/api/src/module/event/useCases/challenge/getGuestChallengeRanking/getGuestChallengeRanking.service.spec.ts`
   - `apps/api/src/module/event/useCases/challenge/getGuestChallengeRanking/getGuestChallengeRanking.controller.e2e-spec.ts`
3. `feat(api): count identified guests of an event for the organizer`
   - `apps/api/src/module/event/dto/eventGuest.dto.ts`
   - `apps/api/src/module/event/repositories/eventGuest.repository.interface.ts`
   - `apps/api/src/module/event/repositories/implementations/eventGuest.repository.ts`
   - `apps/api/src/module/event/repositories/tests/repositories/fakeEventGuest.repository.ts`
   - `apps/api/src/module/event/useCases/eventGuest/eventGuest.module.ts`
   - `apps/api/src/module/event/useCases/eventGuest/countEventGuests/` (7 arquivos: controller, e2e-spec,
     error, module, service, service.spec, `dto/countEventGuests.dto.ts`)
4. `feat(web): mirror memory filters, podium gap and guest count contracts`
   - `apps/web/src/shared/types/dtos/memory/memory.ts`
   - `apps/web/src/shared/types/dtos/event/challenge.ts`
   - `apps/web/src/shared/types/dtos/event/eventGuest.ts`
   - `apps/web/src/lib/services/memory/types.ts`
   - `apps/web/src/lib/services/eventGuest/types.ts`
   - `apps/web/src/lib/services/eventGuest/service.ts`
   - `apps/web/src/shared/hooks/useEventGuestCount.ts`
   - `apps/web/src/shared/hooks/index.ts`
   - `apps/web/src/shared/hooks/useGuestChallengeRanking.ts`
   - `apps/web/src/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(components)/EventHeader/index.tsx`
5. `feat(web): open the guest ranking in a bottom sheet`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestIcons/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(utils)/ranking.ts`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/RankingSheet/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/RankingButton/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/RankingModal/index.tsx` (apagado)
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/RankingCard/index.tsx`
6. `feat(web): redesign the guest home with cover and bottom dock`
   - `apps/web/src/app/(event)/(private)/evento/layout.tsx`
   - `apps/web/src/shared/components/ui/themeToggleButton/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestDock/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestUpload/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(hooks)/useGuestUpload.ts`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/CameraButton/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GalleryButton/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestCover/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/ChallengeCard/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestIdentity/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestChallenges/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/page.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/PhotoSelector/index.tsx` (apagado)
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/mobileNavbar/index.tsx` (apagado)
   - `apps/web/CLAUDE.md`
7. `feat(web): add filters and challenge badge to the guest gallery`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(pages)/fotos/page.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GalleryHeader/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GalleryFilters/index.tsx`
   - `apps/web/src/app/(event)/(private)/evento/[slug]/(components)/GuestPhotoGrid/index.tsx`
8. `docs(specs): add guest-event-redesign to the backlog`
   - `specs/guest-event-redesign.md`
   - `specs/BACKLOG.md`
9. `docs(features): guest-event-redesign`
   - `docs/features/guest-event-redesign/STATE.md`
   - `docs/features/guest-event-redesign/analyze/plan.md`
   - `docs/features/guest-event-redesign/develop/handoff.md`
   - `docs/features/guest-event-redesign/review/review.md`
   - `docs/features/guest-event-redesign/mockups/` (9 arquivos: `d.css`, `g.css`, `e.html`, `e-dark.html`,
     `e-anon.html`, `gal.html`, `gal-dark.html`, `rank.html`, `rank-dark.html`)

Título de PR sugerido: `feat(api): redesign the guest event experience` (destino conforme a decisão em
aberto; merge com `CI ok` verde).

### Commits realizados

<!-- preenchido pelo orquestrador -->
