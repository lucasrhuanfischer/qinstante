# Handoff do develop — Novo layout da experiência do convidado

Plano: `analyze/plan.md`. As quatro perguntas em aberto foram fechadas pela recomendação do plano: selo e
filtro "Desafios" continuam para foto de desafio removido; "Convidados identificados" aparece sempre no
painel; fotos enviadas antes da identificação ficam fora de "Minhas"; a linha fixa da folha mostra
"Você · <nome público>". O convidado não vê contagem de convidados nem de participantes em tela nenhuma.

Nada commitado. Sem migration.

## Blueprint → arquivos

### API (`apps/api/src/module/event/`)

| Item | Arquivos |
|------|----------|
| Constante e função `pointsToPodium` | `domain/challenge/challenge.consts.ts` (`GUEST_RANKING_PODIUM_SIZE`), `domain/challenge/services/pointsToPodium.ts` + `.spec.ts` |
| `me.name` e `me.pointsToPodium` | `useCases/challenge/getGuestChallengeRanking/getGuestChallengeRanking.service.ts`, `dto/challengeRanking.dto.ts`, `.service.spec.ts`, `.controller.e2e-spec.ts` |
| Filtros `fromChallenge` / `mine` | `useCases/memory/listMemories/` (`dto/listMemories.dto.ts`, `.controller.ts`, `.service.ts`, `.error.ts`, `.service.spec.ts`, `.controller.e2e-spec.ts`), `repositories/memory.repository.interface.ts`, `repositories/implementations/memory.repository.ts` |
| `MemoryDTO.challengeId` | `dto/memory.dto.ts`, `mappers/memory.mapper.ts` |
| Contagem de convidados | `useCases/eventGuest/countEventGuests/` (controller, service, error, module, dto, `.service.spec.ts`, `.controller.e2e-spec.ts`), `useCases/eventGuest/eventGuest.module.ts`, `repositories/eventGuest.repository.interface.ts`, `repositories/implementations/eventGuest.repository.ts`, `repositories/tests/repositories/fakeEventGuest.repository.ts`, `dto/eventGuest.dto.ts` (`EventGuestCountDTO`) |
| Asserção que mudou de sentido | `useCases/memory/createMemory/createMemory.controller.e2e-spec.ts`: a resposta do envio agora traz `challengeId`; o teste confere o valor e que `guestId` continua fora |

### Web (`apps/web/src/`)

| Item | Arquivos |
|------|----------|
| Tipos e service | `shared/types/dtos/memory/memory.ts`, `shared/types/dtos/event/challenge.ts` (`GuestRankingSelfDTO`), `shared/types/dtos/event/eventGuest.ts` (`EventGuestCountDTO`), `lib/services/memory/types.ts`, `lib/services/eventGuest/{types,service}.ts` (`countByEvent`) |
| Hooks | `shared/hooks/useEventGuestCount.ts` (novo, exportado no `index.ts`), `shared/hooks/useGuestChallengeRanking.ts` (`staleTime` 30 s e `guestId` na query key) |
| Topo e tema | `app/(event)/(private)/evento/layout.tsx`, `shared/components/ui/themeToggleButton/index.tsx` (`type="icon"`) |
| Dock e envio | `[slug]/(components)/GuestDock`, `GuestUpload`, `[slug]/(hooks)/useGuestUpload.ts`, `CameraButton` e `GalleryButton` (viraram `<button>` com `children`) |
| Início | `[slug]/(pages)/page.tsx`, `GuestCover`, `RankingCard`, `ChallengeCard`, `GuestIdentity`, `GuestChallenges` |
| Galeria | `[slug]/(pages)/fotos/page.tsx`, `GalleryHeader`, `GalleryFilters`, `GuestPhotoGrid` |
| Ranking | `RankingSheet` (nova), `RankingButton` (gatilho genérico), `[slug]/(utils)/ranking.ts` (textos de posição, pontos, iniciais) |
| Ícones | `[slug]/(components)/GuestIcons` (SVG de traço copiados dos protótipos) |
| Painel | `app/(painel)/…/[id]/detalhes/(components)/EventHeader/index.tsx` |
| Apagados | `PhotoSelector`, `mobileNavbar`, `RankingModal` |
| Doc | `apps/web/CLAUDE.md`: a linha que descrevia as telas do convidado citava os componentes apagados |

Prefixo `[slug]/` = `app/(event)/(private)/evento/[slug]/`.

## Contrato

- `GET /v1/memory`: query aceita `fromChallenge` e `mine` (booleanos). `mine` usa o `guestId` do
  `event-token`; um `guestId` na query é descartado pelo `whitelist` e, mesmo que passasse, o controller o
  sobrescreve. Para organizador e admin, `mine` é ignorado. `MemoryDTO` ganha `challengeId: string | null`.
  Consumidores: galeria do convidado e galeria do painel (o painel ignora o campo novo).
- `GET /v1/challenge/ranking`: `me` ganha `name` e `pointsToPodium`. Consumidores: `RankingCard`,
  `GalleryHeader`, `RankingSheet`.
- `GET /v1/event/:eventId/guest-count` (nova, `JwtAuthGuard`): `{ identified }`. Consumidor: `EventHeader`
  do painel via `useEventGuestCount`.
- `POST /v1/memory`: a resposta passou a trazer `challengeId`, efeito do mapper. Nenhum consumidor lê.

## Erros novos

| Classe | Status | Mensagem | Reação da Web |
|--------|--------|----------|---------------|
| `ListMemoriesErrors.GuestNotIdentified` | 400 | `Identifique-se para ver as suas fotos` | nenhuma; "Minhas" só aparece com `guestId` |
| `CountEventGuestsErrors.EventNotFound` | 404 | `Evento não encontrado` | número fica "–" |

## Desvios do plano

- **Query key do ranking inclui o `guestId`** (`[GUEST_CHALLENGE_RANKING, guestId]`). Com o `staleTime` de
  30 s, um convidado que abriu a folha anônimo e logo se identificou veria `me: null` em cache no
  `RankingCard`. As invalidações existentes usam o prefixo e continuam valendo.
- **Topo:** a logo virou `Link` para `/` em vez do `Title` com `router.push`. Mesmo destino.
- **Fundo das telas do convidado:** era `Box type="secondary"` (champagne); passou a `bg-snow-white` /
  `dark:bg-matte-black`, conforme o mapa de tokens do plano.
- **"Faltam N" no singular:** com N = 1 o texto é "falta 1 para o pódio".
- **Cartão de posição com evento encerrado e sem `me`:** o título é "Ranking final" (o plano só previa o
  prefixo, e "Ranking final · Ranking da festa" ficaria repetido).
- **Troca de filtro na galeria:** o `useInfiniteMemoryQuery` mantém os dados anteriores como placeholder; a
  página usa `isPlaceholderData` para mostrar o esqueleto e "Carregando fotos…" no cabeçalho, em vez das
  fotos do filtro anterior.
- **`EventHeader`:** a linha ganhou `flex-wrap` para o terceiro bloco não estourar no celular.
- **Ícones:** SVG inline dos protótipos num componente local (`GuestIcons`), não `@ant-design/icons`.
- **Fechar a folha:** botão de 36 px (o protótipo tem 32 px), por área de toque.

## Validação

| Comando | Resultado |
|---------|-----------|
| `pnpm --filter @qinstante/api lint` | 0 problemas |
| `pnpm --filter @qinstante/api typecheck` | ok |
| `pnpm --filter @qinstante/api test` | 56 suítes, 349 testes passando |
| `pnpm --filter @qinstante/api test:e2e` | 30 suítes, 129 testes passando (schema temporário no Postgres local) |
| `pnpm --filter @qinstante/web lint` | 0 erros, 2 avisos antigos (`paginationTable`, `useQueryParams`) |
| `pnpm --filter @qinstante/web typecheck` | ok |
| `pnpm --filter @qinstante/web build` | não rodado |

Testes novos e o que cada um prova:

- `pointsToPodium.spec.ts`: menos de 3 pontuando → `null`; 1º, 2º e 3º → `null`; 12º com 2 pontos e 3º
  com 5 → 4; sem pontos com 3º em 5 → 6; empatado com o 3º e atrás no desempate → 1.
- `listMemories.service.spec.ts`: `fromChallenge` repassado com `hidden: false`; `mine` com `guestId`
  repassa o `guestId`; `guestId` sem `mine` não filtra; anônimo com `mine` → `GuestNotIdentified` sem
  chamar o repositório; organizador com `mine` → repositório não recebe `mine` nem `guestId`.
- `listMemories.controller.e2e-spec.ts` (bloco "with the gallery filters"): `mine=true&guestId=<B>` com o
  token de A traz só as 2 fotos visíveis de A (sem as de B, sem a anônima, sem a oculta); `guestId` na
  query sem `mine` não filtra (total 5); `fromChallenge` traz só as 2 de desafio visíveis, `meta.total` = 2
  e `challengeId` preenchido; foto comum tem `challengeId: null`; os dois filtros juntos → 1; anônimo com
  `mine=true` → 400 com a mensagem; organizador com `mine` vê as 6 e com `fromChallenge` vê 3 (inclui a
  oculta).
- `countEventGuests.service.spec.ts`: dono, outro organizador, evento inexistente, admin.
- `countEventGuests.controller.e2e-spec.ts`: dono → `{ identified: 3 }` contando anonimizado e
  desclassificado, sem o apagado e sem convidado de outro evento; outro organizador → 404 `Evento não
  encontrado`; evento inexistente → 404; admin → 200; só `event-token` → 401.
- `getGuestChallengeRanking`: unit com `name` e `pointsToPodium` (12º → 10, sem pontos → 11, 3º → `null`);
  e2e com os `toEqual` de `me` atualizados e um caso com 4 pontuando, em que a 4ª (empatada em pontos com o
  3º, atrás no desempate) recebe `pointsToPodium: 1`.

Smoke local (API na 4100 e Web na 3100, banco `qinstante_guest`, processos derrubados no fim):

- `curl` `GET /v1/event/<id>/guest-count`: admin em evento alheio → 200 `{ identified: 14 }`; organizador
  no próprio evento → 200 `{ identified: 12 }`; organizador em evento alheio → 404 `Evento não encontrado`.
- `curl` `GET /v1/memory?fromChallenge=true` como admin → `meta.total` 23 com `challengeId` preenchido.
- `curl` em `/evento/qa-challenges-api` e `/evento/qa-challenges-api/fotos` → 200 e nenhum erro de
  compilação no log do `next dev`. Como as telas são client-side atrás do `EventContext`, isso só prova que
  compilam; a renderização não foi vista. O `agent-browser` não está instalado nesta máquina.

## A verificar no `/test`

Nenhuma tela foi aberta num navegador. Tudo abaixo está sem medição:

- Fidelidade aos protótipos em 375 px, claro e escuro: topo, capa (com e sem foto), descrição, cartões,
  dock, cabeçalho da galeria, filtros, selo, folha (prêmio, pódio, lista, linha fixa) e o número no painel.
- Em 375 px o convidado identificado vê capa, descrição, posição e desafio sem rolar (capa de 240 px).
- Dock: "Ver fotos"/"Início" navegam; botões desabilitados com a prévia aberta; última linha da grade e fim
  do início não ficam atrás do dock (padding `7rem + safe-area`); dock some com evento encerrado.
- "Fotografar desafio" → prévia com "Foto do desafio: …" e `challengeId` no payload; "Tirar foto" e "Da
  galeria" sem `challengeId` (o `setImage` zera o desafio). Conferir no DevTools.
- Envio a partir da galeria abre a prévia ali e a foto aparece na grade sem recarregar (invalidação de
  `INFINITE_MEMORY_QUERY_KEY`). Depende de S3 de dev.
- "Pular" com toques repetidos: um pulo só (lógica não mudou, visual mudou).
- Folha: animação de subida, fecha no X, no véu e no Esc, trava o scroll do `body`, "Atualizado às HH:mm",
  botão de atualizar gira enquanto busca; só é baixada no primeiro toque (chunk separado por
  `next/dynamic`).
- Cada linha da tabela de estados do `RankingCard` (seção 5.3 do plano), inclusive desclassificado e
  evento encerrado.
- Filtros: troca sem recarregar, esqueleto durante a troca, total do cabeçalho acompanha o filtro, estados
  vazios por filtro, "Desafios" some com desafios desligados, "Minhas" some para anônimo.
- Depois de se identificar pelo "Participar", o cartão some e entram `RankingCard` + `ChallengeCard` sem
  recarregar (depende da query key com `guestId`).
- Capa servida com `sizes` de 100vw no celular (conferir a largura pedida ao `/_next/image`).
- `EventHeader` do painel: "N Convidados identificados" e "–" enquanto carrega; quebra de linha no
  celular.

## Lacunas de teste conhecidas

- Web sem testes automatizados; todo o comportamento de UI fica com o `/test`.
- O filtro "Minhas" só é provado na API; a Web nunca manda `mine` para anônimo, mas isso depende do
  `GalleryFilters` e não tem teste.
- `pnpm --filter @qinstante/web build` não rodou; o `/review` ou o `/test` deve rodar, porque houve rota
  com componentes apagados e um `dynamic` novo.

## Riscos

- Uma requisição de ranking a mais em cada abertura do início do convidado identificado (e da galeria,
  quando o cache passou de 30 s).
- `MemoryPreview` agora vive no layout; tela nova do convidado fora desse layout fica sem envio.
- Foto de desafio removido mantém selo e entra no filtro "Desafios", mas não soma ponto.
