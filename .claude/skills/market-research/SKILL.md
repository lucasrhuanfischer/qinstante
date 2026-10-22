---
name: market-research
description: Pesquisa de mercado com fontes para decidir se uma funcionalidade vale entrar no Qinstante (SaaS de fotos/memórias para eventos e casamentos). Levanta o que concorrentes entregam, preço e canal de venda, limites e exigências dos provedores usados (Stripe, AWS S3, Resend, Hostinger, Vercel, Supabase) e obrigações normativas (LGPD para fotos de convidados, termos de uso, menores em fotos, OWASP), e grava uma nota citável em specs/research/. Use ao escrever ou revisar uma spec, ao avaliar "os concorrentes fazem isso?", ou antes de adotar um serviço ou dependência nova.
---

# Pesquisa de mercado para o backlog do Qinstante

Transforma "acho que todo mundo faz isso" em **evidência com fonte e data**. A saída é uma nota em
`specs/research/<topico>.md` que as specs citam em vez de recopiar argumentos.

O Qinstante é um **produto**: o organizador cria o evento e paga por ele; o convidado entra pelo link/QR
sem cadastro e envia fotos. A pergunta nunca é "isso é legal?", é **"isso faz o organizador comprar ou
recomendar, faz o convidado enviar mais fotos, ou evita um risco real, e quanto custa?"**.

## 0. Antes de pesquisar

1. **Reuse.** Liste `specs/research/` e leia o frontmatter. Se uma nota cobre o tema e `revalidate_after`
   ainda não passou, **use-a** e pare aqui. Repesquisar tema fresco é desperdício.
2. **Delimite a pergunta.** "Galeria ao vivo" é tema; "os concorrentes cobram à parte pelo telão ao vivo,
   ou ele vem no plano básico?" é pergunta pesquisável. Sem pergunta, a pesquisa vira coletânea.
3. **Confirme no código que o recurso ainda não existe** (`rg` em `apps/api/src/module` e
   `apps/web/src/app`). Pesquisar o que já está pronto é o pior desperdício desta skill.
4. **Carregue as ferramentas**: `ToolSearch` com `select:WebSearch,WebFetch`.

## 1. Hierarquia de fontes

Use nesta ordem e **nunca** cite a de baixo quando a de cima existe:

| Nível | Fonte | Exemplo |
|-------|-------|---------|
| 1 | Norma/lei/órgão regulador | texto da LGPD (Lei 13.709/2018), guias e resoluções da ANPD, ECA (Lei 8.069/1990), Código de Defesa do Consumidor, OWASP ASVS |
| 2 | Doc oficial e página de preços do provedor | Stripe Docs, AWS S3 pricing, Resend Docs/Pricing, Hostinger, Vercel Docs/Pricing, Supabase Docs/Pricing |
| 3 | Página de produto, preços ou termos do concorrente | site oficial, página de planos, termos de uso e política de privacidade do concorrente |
| 4 | Loja de apps e marketplace oficial | página do app na App Store/Google Play (descrição, preço, compras no app) |
| 5 | Análise assinada, com dados | post de engenharia ou pesquisa de mercado com metodologia e números |
| ✖ | Blog de agência, listicle de SEO, "top 10 apps de casamento", conteúdo gerado | **não cite** |

**Fonte primária vence.** Se um blog diz "o concorrente X cobra R$ 199", vá à página de preços do X e cite
a página. Avaliação de usuário em loja de apps serve como **sinal qualitativo** de dor (cite a página), não
como prova de prevalência.

## 2. As quatro lentes (use as que se aplicam)

Os mesmos públicos do campo `audience` das specs:

- **`organizador`**: valor para quem compra. Métrica: **o que os concorrentes entregam e em qual plano**,
  e se a ausência é motivo citado de escolha ou de reclamação.
- **`convidado`**: valor para quem envia as fotos. Métrica: **atrito** (precisa baixar app? cadastrar?
  funciona em rede ruim?) e o que os concorrentes exigem do convidado.
- **`admin`**: operação interna (suporte, planos, moderação). Métrica: custo de operar sem o recurso.
- **`interno`**: segurança, privacidade, conformidade, custo de infra, base técnica. Métrica: **natureza da
  obrigação** (exigido por lei, exigido por provedor, ou boa prática) e custo medido.

## 3. Mercado de fotos e memórias em eventos

### 3.1 Painel de concorrentes

Escolha um painel de **6 a 10 produtos comparáveis**: serviços em que convidados enviam fotos de um evento
(casamento, festa, corporativo) para uma galeria coletiva, por link ou QR code. Inclua os que vendem no
Brasil e os internacionais mais citados. **Monte o painel pesquisando**, não de memória: registre na nota
como cada um foi encontrado e a URL oficial.

Para cada um, verifique **na página do próprio produto**:

| atributo | o que anotar |
|----------|--------------|
| entrega o recurso? | sim / não / só em plano X / não verificado |
| modelo de preço | por evento, assinatura, por convidado, freemium; valor e moeda, com a data |
| canal | site direto, app nas lojas, parceria com fotógrafo/cerimonialista/buffet, marketplace de casamento |
| exigência do convidado | baixar app? cadastro? só link/QR? |
| limites | nº de fotos, vídeo, resolução, prazo de armazenamento, download em lote |
| privacidade | moderação, galeria privada, remoção a pedido, política para menores |

Regras:

- **Verifique, não presuma.** Se não achou a página ou ela está atrás de cadastro, conte como "não
  verificado" e diga quantos ficaram assim.
- **Declare o painel** na nota. Prevalência sem painel declarado é opinião.
- Escreva a prevalência como **fração verificada** ("5 de 8 entregam galeria ao vivo no plano básico").
- **1 de 8 é informação, não descarte automático**: pode ser diferencial legítimo. Mas tem de estar
  escrito, e o `value` da spec deve refletir isso.
- **Preço é dado perecível**: sempre com moeda, data de coleta e URL. Converter moeda só com a taxa e a data
  declaradas.

### 3.2 Provedores do Qinstante

Toda spec que adiciona custo ou depende de limite de provedor confirma o número **na fonte de nível 2**:

| provedor | uso no Qinstante | o que costuma importar |
|----------|------------------|------------------------|
| Stripe | checkout e webhook de pagamento por evento | taxa por transação no Brasil, Pix/boleto, regras de reembolso e disputa, entrega de webhook |
| AWS S3 | armazenamento das memórias | preço por GB armazenado, egress, requisições, classes de armazenamento, ciclo de vida |
| Resend | e-mail transacional (SMTP) | cota do plano gratuito (dia/mês), domínio verificado, SPF/DKIM/DMARC |
| Hostinger | VPS da API | recursos do plano, limite de banda, escala vertical |
| Vercel | Web (Next.js) | limites do plano (funções, banda, imagens otimizadas), corpo máximo de request no proxy |
| Supabase | Postgres de produção | limite do plano (armazenamento, conexões, backup) |

## 4. Obrigações (lente `interno`, mas vale para toda spec que toca dado pessoal)

- **LGPD e fotos de convidados.** Foto de pessoa identificável é dado pessoal; quem decide a finalidade
  (organizador? Qinstante?) define os papéis de controlador e operador. Pesquise na lei e na ANPD: base
  legal, transparência ao titular, direito de eliminação, retenção, compartilhamento com fornecedores
  (S3, Vercel). Marque "não confirmado" o que a fonte primária não disser explicitamente.
- **Menores em fotos.** Casamentos têm crianças. Pesquise o que a LGPD (art. 14) e o ECA exigem para
  dado de criança e adolescente, e como os concorrentes tratam isso nos termos.
- **Termos de uso e política de privacidade.** O que o organizador e o convidado aceitam, e onde (o
  convidado não tem cadastro: em que momento ele é informado?).
- **Conteúdo impróprio.** Upload anônimo permite abuso; registre o que os concorrentes fazem (moderação,
  denúncia, ocultar) e se há obrigação legal aplicável, sem inventá-la.
- **Segurança.** OWASP para autenticação, upload e limite de requisição, quando a spec tocar isso.

Esta skill **não dá parecer jurídico**. Ela levanta o que as fontes dizem e marca o que precisa de
advogado. Diga isso na nota quando o tema for legal.

## 5. Ceticismo obrigatório

Cheque explicitamente, e registre a resposta:

- **É moda?** O recurso existia há 2 anos? Continuará em 2? Se depende de um ciclo de hype (ex.: "IA que
  escolhe as melhores fotos"), diga.
- **Quem paga o custo?** Armazenamento e egress crescem com cada foto de cada convidado. Estime a ordem de
  grandeza com o preço da fonte de nível 2 e diga a premissa (fotos por evento, MB por foto).
- **Cabe no plano atual dos provedores?** Recurso que exige plano pago novo desde o dia 1 precisa de
  justificativa em receita.
- **Aumenta o atrito do convidado?** Qualquer passo a mais na frente `(event)` (cadastro, permissão,
  download de app) é contra-argumento forte. Registre.
- **Já existe?** Confirme no código antes de recomendar (§0.3).

## 6. Nunca invente

- Não invente concorrente, preço, limite de plano, número de prevalência, artigo de lei ou resolução.
- Não confirmou numa fonte de nível 1–4? Escreva **"não confirmado"** e siga. Isso é resultado válido.
- Cite **URL completa** e a data em que você acessou (a nota carrega `collected:`).
- Número fornecido pelo usuário sem fonte entra como "informado pelo usuário, a confirmar".

## 7. Formato da nota

Grave em `specs/research/<topico>.md`, `<topico>` em inglês, kebab-case.

```markdown
---
topic: live-gallery-slideshow
question: Os concorrentes incluem a galeria ao vivo (telão) no plano básico ou cobram à parte?
lens: organizador
panel: [<concorrente-1>, <concorrente-2>, ...]
collected: 2026-10-21
revalidate_after: 2027-01-21
confidence: média        # alta | média | baixa — o quanto as fontes convergem
---

# <Título da pergunta>

## Resposta curta
2–4 linhas. É padrão? Vale para o Qinstante? Com que corte?

## Prevalência
"5 de 8 concorrentes entregam no plano básico." Tabela: concorrente | entrega? | plano/preço | fonte.
Quantos não foram verificados e por quê.

## O que o mercado trata como o mínimo
As capacidades que aparecem em quase todos. Insumo do corte de MVP.

## O que é opcional / premium
O que só aparece em planos caros ou produtos maduros. Insumo do "fora do corte" e da precificação.

## Obrigações e requisitos externos
Lei, ANPD, termos de provedor. Cite a fonte de nível 1–2 ou marque "não confirmado".

## Armadilhas conhecidas
Problemas relatados na prática (custo de armazenamento, abuso, reclamação recorrente em loja de apps).

## Custo para o Qinstante
Provedor, preço unitário com fonte, premissa de volume e ordem de grandeza mensal. Se for zero, escreva
zero.

## Fontes
- <URL> — <o que sustenta> (acessado em <data>)
```

## 8. Validade e revalidação

- `revalidate_after` padrão: **6 meses**. Lei/norma: 12 meses. **Preço de concorrente ou de provedor: 3
  meses.**
- Ao reusar uma nota vencida, **revalide só o que mudou** (preço, plano, prevalência) e atualize
  `collected`. Não reescreva a nota inteira.
- Nota que sustenta spec já `done` pode ficar como está: é registro histórico.

## Checklist final

- [ ] Pergunta pesquisável declarada no frontmatter.
- [ ] Painel de concorrentes declarado, com URL oficial de cada um; prevalência escrita como fração
      verificada.
- [ ] Toda afirmação de mercado ou de provedor tem URL de nível 1–4; nada de blog de agência.
- [ ] Preços com moeda, data e URL.
- [ ] O que não foi confirmado está marcado como "não confirmado".
- [ ] Custo para o Qinstante explícito, com premissa (mesmo quando é zero).
- [ ] Tema legal marcado como "não é parecer jurídico" quando couber.
- [ ] Confirmado no **código** que o recurso ainda não existe.
- [ ] `collected` e `revalidate_after` preenchidos com datas absolutas (`date '+%Y-%m-%d'`).
