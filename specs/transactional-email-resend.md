---
id: transactional-email-resend
title: E-mail transacional em produção via Resend
status: proposed
value: alto
effort: P
audience: organizador
area: [apps/api]
source: discovery
depends_on: [trial-event-and-passwordless-auth]
contends_on: [apps/api/src/shared/config/configuration.ts]
feature: -
updated: 2026-10-21
---

# E-mail transacional em produção via Resend

## Problema

A feature de evento trial com acesso passwordless faz o organizador voltar ao painel por **magic link**
enviado por e-mail. Sem um provedor de e-mail configurado em produção, esse link não chega: quem criou o
evento trial pela home não consegue entrar de novo, e o caminho até a conversão em plano pago quebra no
segundo acesso. O mesmo canal servirá depois para avisos de pagamento e de fim de evento.

## O que já existe no repo

Na `main`, nada de e-mail:

- `apps/api/src/shared/config/configuration.ts:1-43` — lê env de banco, JWT, S3, SQS, Stripe e New Relic;
  nenhuma chave de SMTP ou de provedor de e-mail.
- `apps/api/src/module/auth/useCases/` — `signUp`, `signIn`, `signInByToken`, `refresh`. Nenhum envia
  e-mail.
- `apps/api/package.json` — sem biblioteca de envio (nenhum `nodemailer`, nenhum SDK de provedor).

Na branch `feat/trial-event-and-passwordless-auth` (ainda não na `main`):

- a interface `IMailService`, que a feature introduz para o envio do magic link, e o Mailpit no compose de
  dev para ver o e-mail localmente (a confirmar no merge: caminhos exatos e implementação default).
- o contrato do funil em `docs/contrato-trial-funnel.md` daquela branch: `POST /auth/sign-up-passwordless`
  e `POST /auth/magic-link` enviam o link `https://qinstante.com.br/entrar/magic?token=<token>`.
- **Lacuna:** uma implementação de `IMailService` que entregue de verdade em produção, configurada por env
  e sem mudar o use case.

## Evidência

- **Negócio:** sem entrega de e-mail, o magic link, que é o único jeito de o organizador trial voltar ao
  painel, não funciona em produção.
- **Provedor (fornecido pelo usuário, a confirmar):** o plano gratuito da Resend permite 3.000 e-mails por
  mês e 100 por dia, e a Resend aceita SMTP em `smtp.resend.com:465`. **A pesquisar:** confirmar os
  limites na página de preços e na doc de SMTP da Resend, com URL e data, numa nota
  `research/transactional-email-providers.md` via `/market-research`.
- **A pesquisar:** exigências de domínio verificado (SPF, DKIM, DMARC) para entregar em Gmail e Outlook sem
  cair em spam, na doc oficial da Resend e nos requisitos de remetente do Google.
- **A pesquisar:** alternativas com plano gratuito comparável (ex.: Amazon SES, já que o S3 está na AWS),
  só para registrar o trade-off. Consistência de stack e simplicidade de SMTP pesam a favor da Resend.

## Proposta — corte de MVP

- [ ] Implementação de `IMailService` por SMTP, selecionada por env, que envia pela Resend em produção e
      pelo Mailpit em dev, sem mudar nenhum use case.
- [ ] Remetente e domínio configuráveis por env (`MAIL_FROM` ou equivalente), com o domínio
      `qinstante.com.br` verificado na Resend.
- [ ] O e-mail do magic link chega na caixa de entrada com assunto, texto em pt-BR e o link correto.
- [ ] **Modo degradado:** sem as variáveis de SMTP, a API sobe, o build passa, e o envio falha com erro
      tratado e registrado (nunca 500 sem log, nunca segredo no log).

### Regras de negócio

- Nenhum dado de credencial SMTP em log, alerta do Discord ou artefato.
- O texto do e-mail é pt-BR, com o nome do produto e um aviso de que o link expira.

### Fora do corte

- Templates HTML elaborados (React Email ou similar): o MVP pode ser texto simples ou HTML mínimo.
- Fila de envio (SQS) e retentativa: o `SqsModule` está desligado em `app.module.ts`; entra quando houver
  volume que justifique.
- Webhooks de bounce/complaint da Resend.
- Outros e-mails (pagamento aprovado, fim de evento): cada um vira tarefa própria depois que o canal
  existir.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | implementação SMTP de `IMailService`, registro no módulo, leitura de env em `configuration.ts` |
| `apps/web` | N/A (a tela do magic link vem da feature de trial) |
| Contrato API ↔ Web | nenhum |
| Infra/env | conta Resend, domínio verificado (DNS), variáveis SMTP no secret `API_ENV_FILE`; pendência em `docs/PRE-PRODUCTION.md` |

## Riscos e trade-offs

- Limite diário do plano gratuito (100/dia, a confirmar) se esgota rápido com reenvio abusivo do magic
  link. Por isso [`magic-link-rate-limit`](magic-link-rate-limit.md) deve vir junto ou logo depois.
- Domínio sem SPF/DKIM faz o link cair em spam, e o organizador acha que o produto não funciona.
- Dependência nova (biblioteca SMTP) precisa de checagem de `postinstall` no `pnpm-workspace.yaml`.
- Configurar DNS e conta é infra externa: o `/cycle` não provisiona; os critérios de entrega real ficam 🔒
  até isso existir.

## Sinais de pronto

- Em dev, o magic link aparece no Mailpit.
- Em produção, um cadastro passwordless recebe o link na caixa de entrada, e o link abre a sessão.
- Sem as variáveis de SMTP, a API sobe e o pedido de magic link responde com erro tratado.

## Perguntas em aberto

- SMTP (`nodemailer`) ou o SDK HTTP da Resend? — **recomendação:** SMTP, porque o Mailpit em dev fala o
  mesmo protocolo e trocar de provedor depois é só mudar env.
- Endereço remetente? — **recomendação:** `nao-responda@qinstante.com.br`, a confirmar com você.
