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
contends_on: [apps/api/src/shared/config/configuration.ts, apps/api/.env.example]
feature: -
updated: 2026-10-29
---

# E-mail transacional em produção via Resend

> **Corte reduzido em 2026-10-29.** A branch da feature `trial-event-and-passwordless-auth` já construiu o
> envio por SMTP configurado por ambiente, o Mailpit em desenvolvimento e o modo sem SMTP, que não derruba a
> API e não grava token no log. O que sobra para esta spec é provisionar a Resend, configurar produção,
> verificar a entrega e trocar o remetente padrão para `nao-responda@qinstante.com.br` (decisão do usuário em
> 2026-10-29). O código se resume a essa troca, e quase todos os critérios ficam 🔒 até a conta existir.

## Problema

A feature de evento trial faz o organizador voltar ao painel por **magic link** enviado por e-mail. Sem um
provedor configurado em produção, esse link não chega: quem criou o evento trial pela home não consegue
entrar de novo, e o caminho até a conversão em plano pago quebra no segundo acesso. Por isso a flag
`TRIAL_SIGNUP_ENABLED` só pode ser ligada depois desta spec (`docs/PRE-PRODUCTION.md` §5). O mesmo canal
servirá depois para avisos de pagamento e de fim de evento.

## O que já existe no repo

Na `main` (`239008f`), nada de e-mail: `apps/api/src/shared/config/configuration.ts` não lê SMTP, nenhum use
case envia e-mail, e `apps/api/package.json` não tem biblioteca de envio.

Na branch `api/feat/trial-event-and-passwordless-auth`, fora da `main`, conferido em 2026-10-29:

- `apps/api/src/shared/services/mail/implementations/nodemailer/nodemailer.service.ts:13-27` — transporte
  SMTP por `nodemailer`, criado só quando `SMTP_HOST` existe; `:29-35` — sem SMTP, registra só o assunto e
  segue; `:37-45` — falha de envio vira log com `code` e `responseCode`, sem destinatário nem corpo, e não
  interrompe o fluxo.
- `apps/api/src/shared/config/configuration.ts:51-58` — `SMTP_HOST`, `SMTP_PORT` (padrão 587),
  `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` e `MAIL_FROM` (padrão `Qinstante <no-reply@qinstante.com.br>`).
- `apps/api/docker-compose.db.yml:18-24` — Mailpit em `:1025` (SMTP) e `:8025` (caixa web), que sobe com
  `pnpm db:up`.
- `apps/api/docker-compose.prod.yml:37-42` — as variáveis SMTP já mapeadas para o container de produção.
- `apps/api/.env.example:32-40` — exemplo de dev apontando para o Mailpit.
- `docs/PRE-PRODUCTION.md` §4 (na branch) — o passo a passo da Resend: domínio, chave, variáveis e como
  verificar a entrega.
- `apps/api/src/module/auth/useCases/createMagicLink/createMagicLink.service.ts` — monta o e-mail do link em
  pt-BR, com o aviso de validade de 30 minutos.
- **Lacuna:** nenhuma conta na Resend, domínio `qinstante.com.br` sem SPF/DKIM verificados para a Resend,
  nenhuma variável SMTP no `API_ENV_FILE` de produção, e o remetente padrão ainda é `no-reply@`
  (`configuration.ts:57`, `.env.example:40`). Não há evidência de entrega real.

## Evidência

- **Negócio:** sem entrega de e-mail, o magic link, que é o único jeito de o organizador trial voltar ao
  painel, não funciona em produção, e a flag do trial não pode ser ligada.
- **Provedor (fornecido pelo usuário, a confirmar):** o plano gratuito da Resend permite 3.000 e-mails por
  mês e 100 por dia, e a Resend aceita SMTP em `smtp.resend.com:465`. **A pesquisar:** confirmar os
  limites na página de preços e na doc de SMTP da Resend, com URL e data, numa nota
  `research/transactional-email-providers.md` via `/market-research`.
- **A pesquisar:** exigências de domínio verificado (SPF, DKIM, DMARC) para entregar em Gmail e Outlook sem
  cair em spam, na doc oficial da Resend e nos requisitos de remetente do Google.

## Proposta — corte de MVP

Já construído na branch da feature de trial (sai deste corte quando ela entrar na `main`):

- [x] Implementação SMTP de `IMailService`, selecionada por env, com Mailpit em dev, sem mudar use case.
- [x] Remetente configurável por `MAIL_FROM`.
- [x] Modo degradado: sem SMTP, a API sobe e o fluxo segue; falha de envio é registrada sem segredo nem
      token no log.

O que falta:

- [ ] Conta na Resend com o domínio `qinstante.com.br` verificado (SPF e DKIM publicados no DNS; DMARC com
      `p=none` para começar).
- [ ] Chave de API com permissão só de envio, restrita ao domínio.
- [ ] O remetente padrão passa a `Qinstante <nao-responda@qinstante.com.br>` no código
      (`apps/api/src/shared/config/configuration.ts:57`) e no `apps/api/.env.example:40`.
- [ ] Variáveis SMTP e `MAIL_FROM=Qinstante <nao-responda@qinstante.com.br>` no `API_ENV_FILE` de produção,
      e Deploy API rodado.
- [ ] Um pedido de magic link em produção chega na caixa de entrada (não no spam), com `spf=pass` e
      `dkim=pass` nos cabeçalhos, e aparece como entregue no painel da Resend.
- [ ] A nota `research/transactional-email-providers.md` confirma cota e limites do plano gratuito.

### Regras de negócio

- Nenhum dado de credencial SMTP em log, alerta ou artefato.
- O texto do e-mail é pt-BR, com o nome do produto e o aviso de que o link expira.
- O remetente é `nao-responda@qinstante.com.br`, com o nome "Qinstante" (decisão do usuário em
  2026-10-29). O endereço precisa ser do domínio verificado na Resend.

### Fora do corte

- Templates HTML elaborados (React Email ou similar).
- Fila de envio (SQS) e retentativa: o `SqsModule` está desligado em `app.module.ts`.
- Webhooks de bounce/complaint da Resend.
- Outros e-mails (pagamento aprovado, fim de evento): cada um vira tarefa própria.
- Ligar a flag `TRIAL_SIGNUP_ENABLED`: é o passo seguinte, no `docs/PRE-PRODUCTION.md` §5.

## Impacto por camada

| Camada | Impacto |
|--------|---------|
| `apps/api` | troca do remetente padrão em `configuration.ts` e no `.env.example`; o resto é configuração de produção |
| `apps/web` | N/A |
| Contrato API ↔ Web | nenhum |
| Infra/env | conta Resend, DNS do domínio (SPF, DKIM, DMARC), `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` e `MAIL_FROM` (`Qinstante <nao-responda@qinstante.com.br>`) no `API_ENV_FILE`; custo zero dentro do plano gratuito, a confirmar |

## Riscos e trade-offs

- O limite diário do plano gratuito (100 por dia, a confirmar) se esgota rápido com reenvio abusivo do
  magic link. Por isso [`magic-link-rate-limit`](magic-link-rate-limit.md) deve vir junto ou logo depois.
- Domínio sem SPF/DKIM faz o link cair em spam, e o organizador acha que o produto não funciona.
- A flag do trial não protege a cota. `POST /auth/magic-link` envia o link para qualquer conta existente,
  com ou sem a flag (`requestMagicLink.service.ts:15-25`); a flag só esconde o botão em `/entrar`. A partir
  do dia em que o SMTP for configurado, qualquer pessoa consegue gastar a cota chamando a rota
  diretamente com e-mails de contas reais, e o link passa a valer também para contas com senha, inclusive
  admin. É mais um motivo para rodar [`magic-link-rate-limit`](magic-link-rate-limit.md) junto.
- Configurar DNS e conta é infra externa: o `/cycle` não provisiona, e os critérios de entrega real ficam
  🔒 até isso existir.

## Sinais de pronto

- Em dev, o magic link aparece no Mailpit (já medido pelo `/test` da feature de trial).
- Em produção, um pedido de magic link para um e-mail da equipe chega na caixa de entrada, enviado por
  `nao-responda@qinstante.com.br`, com `spf=pass` e `dkim=pass`, e o link abre a sessão. 🔒
- Sem `MAIL_FROM` definido, o remetente padrão da API é `nao-responda@qinstante.com.br`.
- O domínio aparece como verificado na Resend. 🔒

## Perguntas em aberto

- ~~SMTP ou o SDK HTTP da Resend?~~ Resolvido pela branch: SMTP, o mesmo protocolo do Mailpit.
- ~~Endereço remetente?~~ Decidido pelo usuário em 2026-10-29: `nao-responda@qinstante.com.br`.
