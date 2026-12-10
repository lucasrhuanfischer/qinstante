---
topic: guest-gamification
question: Quantos produtos de fotos de convidados em eventos oferecem desafios fotográficos com pontos e ranking, em qual plano, e o que a LGPD pede para coletar o telefone do convidado que participa?
lens: convidado
panel: [Photogala, WedShoots, POV, Kululu, GuestPix, iSpy Wedding, PicShare, iCasei]
collected: 2026-12-10
revalidate_after: 2027-06-10
confidence: média
---

# Desafios fotográficos e ranking para convidados

## Resposta curta

No painel verificado na página do próprio produto, **1 de 5** oferece desafios com pontos e ranking: o
Photogala, e só nos planos pagos mais caros (Premium, 69 €, e Deluxe, 119 €, pagamento único por evento).
WedShoots, POV, Kululu e GuestPix não citam o recurso. Outros dois apps (iSpy Wedding e PicShare) anunciam
desafios com leaderboard em listagens de loja, mas não consegui abrir as páginas (404) e conto os dois como
"não verificado". Nenhum produto brasileiro do painel oferece o recurso: o WedShoots (Casamentos.com.br) é
gratuito e tem curtidas e comentários, sem jogo.

O recurso é minoria no mercado. Para o Qinstante, isso conta como diferencial possível, não como requisito
de paridade. O único concorrente verificado que o entrega usa o recurso para vender o plano de cima.

Sobre o telefone: é dado pessoal (LGPD, art. 5º, I). Se a base legal for o consentimento, ele precisa ser
livre, informado e inequívoco (art. 5º, XII) e referir-se a uma finalidade determinada (art. 8º, §4º). O
tratamento termina quando a finalidade é alcançada (art. 15, I), e o dado é eliminado depois disso (art.
16). Esta nota não é parecer jurídico.

## Prevalência

Painel montado por busca em 2026-12-10 ("wedding guest photo sharing app photo challenges leaderboard QR
code", "app fotos casamento convidados QR code desafios ranking", "guestpix kululu POV photo challenges").

| produto | desafios + pontos + ranking | plano | exigência do convidado | fonte |
|---------|-----------------------------|-------|------------------------|-------|
| Photogala | sim. Desafios prontos ou próprios, pontos por tarefa (exemplo: +20), ranking, conquistas | desafios a partir do Premium (69 €); pontos e ranking só no Premium e no Deluxe (119 €); Starter (grátis) e Plus (39 €) sem o recurso | QR code, navegador, sem conta | https://photogala.net/ |
| WedShoots (BR) | não citado; tem curtidas e comentários | gratuito | baixar o app e entrar com o código do álbum | https://www.casamentos.com.br/album-casamento-wedshoots |
| POV | não citado; um depoimento conta que o casal imprimiu cartões com sugestões por conta própria | preço em página separada | QR code, App Clip no iOS, web no Android | https://pov.camera/use-cases/weddings |
| Kululu | não citado | grátis com extras pagos | link ou QR code, sem cadastro | https://www.kululu.com/wedding-photo-sharing-app |
| GuestPix | não citado | plano grátis; preços por tipo de evento | QR code ou link, sem app nem cadastro | https://www.guestpix.com/ |
| iSpy Wedding | anuncia ranking por mesa e pontos por desafio (resultado de busca) | não confirmado | baixar o app pelo QR da mesa | não verificado: https://apps.apple.com/us/app/ispy-wedding/id6476466532 respondeu 404 |
| PicShare | anuncia pontos por desafio e conquistas (resultado de busca); não é específico de casamento | não confirmado | código ou QR do evento | não verificado: https://apps.apple.com/app/picshare/id6766528620 respondeu 404 |
| iCasei (BR) | sem menção a desafio; a imprensa citou um recurso de telão por QR code nas mesas | não confirmado | app | https://apps.apple.com/app/id555672320 · https://www.mobiletime.com.br/?p=526759 |

Verificados: 5 (Photogala, WedShoots, POV, Kululu, GuestPix). Não verificados: 3.

Como o Photogala identifica o convidado no ranking: a página não diz. Não achei, em nenhum produto do
painel, a regra de identificação usada para pontuar (nome, telefone ou conta).

## Ceticismo

- **É moda?** Brincadeira de foto em casamento ("caça ao tesouro fotográfica") existe fora dos apps: o
  próprio depoimento do POV descreve cartões impressos. O que é novo é automatizar a pontuação. Não achei
  dado de quantas fotos a mais o recurso gera; nenhum concorrente publica esse número.
- **Atrito do convidado.** Os produtos do painel que não exigem app (Photogala, POV, Kululu, GuestPix)
  vendem justamente "sem cadastro". Pedir nome e telefone acrescenta um passo. No Qinstante esse passo só
  aparece para quem decide participar dos desafios; o envio anônimo continua.
- **Custo de infra.** A foto do desafio é uma foto que o convidado já enviaria, então o custo de S3 por foto
  não muda. O custo novo é de banco (participantes, desafios, pontuação) e de consulta do ranking durante a
  festa, que depende da frequência de atualização.

## LGPD e o telefone do convidado

Fonte: Lei 13.709/2018, texto compilado em https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm
(acessado em 2026-12-10).

| ponto | o que a lei diz | efeito na spec |
|-------|-----------------|----------------|
| dado pessoal | art. 5º, I: "informação relacionada a pessoa natural identificada ou identificável" | nome e telefone do convidado são dado pessoal |
| consentimento | art. 5º, XII: "manifestação livre, informada e inequívoca"; art. 7º, I, como hipótese de tratamento | aceite marcado pelo convidado, nunca pré-marcado |
| finalidade determinada | art. 8º, §4º: autorizações genéricas são nulas | o texto do aceite diz para que serve o telefone (identificar no ranking e permitir voltar) e que os 3 primeiros têm o telefone visto pelos organizadores |
| necessidade | art. 6º, III: mínimo necessário | ranking público mostra só primeiro nome e inicial; o organizador vê o telefone só do pódio |
| término e eliminação | art. 15, I, e art. 16 | telefone anonimizado quando o acesso do evento expira |
| revogação | art. 15, III, e art. 18, VI | o convidado pode pedir para sair; a spec deixa o canal em aberto |
| transparência | art. 9º: acesso facilitado às informações do tratamento | o Qinstante não tem página de política de privacidade hoje |
| menores | art. 14, §1º: dado de criança exige consentimento específico de um dos pais ou responsável | casamento tem criança com celular; a spec registra o risco, sem regra de idade no MVP |

A legislação não define quem é o controlador neste caso (o organizador, o Qinstante ou os dois). Isso pede
advogado e fica em aberto nas specs.

## OTP por WhatsApp ou SMS (nota, fora do MVP)

Descartado no MVP pelo usuário em 2026-12-10. Para quando voltar: a Meta cobra por mensagem de template
entregue (https://developers.facebook.com/docs/whatsapp/pricing). Um rastreador de terceiros
(https://www.useinvent.com/whatsapp-pricing/brazil) lista cerca de R$ 0,035 por mensagem de autenticação no
Brasil, valor não confirmado na tabela oficial. Além do preço, exige conta comercial verificada e template
aprovado.
