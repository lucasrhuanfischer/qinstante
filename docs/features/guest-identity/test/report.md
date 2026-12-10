# Relatório de teste — guest-identity

`/test` autônomo em 2026-12-10, no worktree da branch `api/feat/guest-challenges-ranking`. Critérios em
`test/criterios-aceite.md`.

**Veredito:** aprovado depois de uma rodada de correção. A primeira passada achou três defeitos na Web; o
orquestrador corrigiu no commit `27ad4e9` e mediu de novo no browser (seção "Reteste").

## Gates

| Comando | Resultado |
|---|---|
| `pnpm --filter @qinstante/api test` | 41 suítes, 243 testes, todos passando |
| `pnpm --filter @qinstante/api test:e2e` | 27 suítes, 98 testes, todos passando; nenhum schema `test%` sobrou |
| `pnpm check` com `NODE_EXTRA_CA_CERTS` e `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1` | saída 0. Sem as variáveis, o build da Web falha ao baixar fontes pelo proxy do ambiente |
| Depois da correção: web lint e typecheck | 0 erros |

## Defeitos da primeira passada (corrigidos)

1. **Telefone com `+55` colado ou autocompletado gravava outro número.** A máscara cortava em 11 dígitos antes
   de normalizar: `+55 (11) 90000-0015` virava `(55) 11900-0000` e a API gravava `55119000000` com 201. Na
   reentrada isso criava uma segunda identidade. Correção: a máscara tira o `55` e o `0` iniciais com a mesma
   regra do `GuestPhone` da API e só então limita a 11 dígitos.
2. **Duplo clique em "Participar" enviava duas requisições.** O botão dependia de `isPending`, que ainda é
   falso enquanto o resolver Yup roda. A segunda requisição consumia e zerava uma tentativa do contador.
   Correção: botão desabilitado também com `isSubmitting` e trava síncrona (`useRef`) no `onSubmit`.
3. **Caixa do aceite invisível no tema escuro.** Desmarcada, borda e fundo tinham a cor do modal (contraste
   1:1); no claro a borda ficava abaixo de 3:1. Correção: borda explícita no estado desmarcado (`gray-500` no
   claro, `gray-400` no escuro).

## Reteste (orquestrador, depois do `27ad4e9`)

Playwright, Chromium headless, 375 × 812, API em :4100 e Web `next dev` em :3100, banco `qinstante_guest`.

| Defeito | Medido |
|---|---|
| Máscara | `+55 (11) 90000-0091` → `(11) 90000-0091`; `011900000092` → `(11) 90000-0092`; `+5511900000093` → `(11) 90000-0093`; `(55) 99000-0094` (DDD 55 real) mantido; digitação normal `(11) 90000-0095`. Igual nos dois temas |
| Duplo clique | 1 `POST /event-guest/identify` |
| Caixa do aceite | desmarcada: borda `rgb(102, 112, 133)` sobre branco no claro, `rgb(152, 162, 179)` sobre `rgb(28, 27, 25)` no escuro; marcada: fundo dourado nos dois temas. Print do modal no escuro conferido |

## O que a primeira passada aprovou

- Reescanear o QR mantém a identidade (0 chamadas a `sign-in-by-token`, cartão "participando"); sem cookie,
  volta a "Participar".
- Log: `body.phone` sai `"[REDACTED]"`; erros só com `{ message, statusCode }`; os dígitos dos telefones de QA
  não aparecem no log nem na saída da API.
- Limite: cinco 409 seguidos, o sexto pedido dá 429 mesmo com o nome certo; outro telefone no mesmo IP entra.
- Reentrada com acento e caixa diferentes devolve o mesmo convidado; 409 não revela o nome cadastrado.
- Desclassificação por `curl`: dono 200 (e `false` desfaz), outro organizador 404, admin 200, convidado
  inexistente 404, sem auth ou com `event-token` 401.
- Anonimização: o `handle()` do job apagou o telefone de 2 convidados de eventos vencidos e manteve o nome;
  a fronteira bate com a regra de acesso do link. O disparo pelo cron não foi esperado.
- Toast com o primeiro nome e cartão atualizado sem recarregar; formulário carregado só no primeiro toque.

## Não verificado (🔒)

- Foto vinculada ao convidado no browser: sem bucket S3 de dev. O e2e com S3 mockado prova `memory.guest_id`.
- Teclado virtual real e toque em aparelho físico.

## Observações que não bloqueiam

- Nos erros 409/429/403 a mensagem aparece no `Alert` e também no toast; a 375 px o toast cobre o título do
  modal.
- Os erros do Yup em nome e telefone aparecem só como o ícone "!", padrão do `HookFormInput` no app inteiro.
- Evento com `endAt` já passado no mesmo dia mostra o cartão; o 403 só vem no envio (comportamento anterior).

## Dados de QA no banco local `qinstante_guest`

- Usuário `qa-guest-identity-outro@example.com` (senha aleatória não guardada).
- Eventos do `john.doe@example.com` com ids `11111111-0000-4000-8000-00000000000N` (N de 1 a 6), acessos
  `22222222-0000-4000-8000-00000000000N` e convidados com telefones fictícios `11 90000-00xx`.

```sql
delete from event_guest where event_id::text like '11111111-0000-4000-8000-%';
delete from event_access where event_id::text like '11111111-0000-4000-8000-%';
delete from event_config where event_id::text like '11111111-0000-4000-8000-%';
delete from event where id::text like '11111111-0000-4000-8000-%';
delete from "user" where email = 'qa-guest-identity-outro@example.com';
```

Portas 3100, 3101 e 4100 liberadas no fim; 3000 e 4000 não foram usadas.
