import type { FaqItem } from '@/shared/seo/structuredData';

export function buildFaqItems(accessDays?: number | null): FaqItem[] {
    const availability: FaqItem[] = accessDays
        ? [
              {
                  question: 'Por quanto tempo as fotos ficam disponíveis?',
                  answer: `Por ${accessDays} dias depois do evento. Nesse período, você pode ver e baixar as fotos pelo painel.`,
              },
          ]
        : [];

    return [
        {
            question: 'O convidado precisa baixar algum app?',
            answer: 'Não. Ele aponta a câmera para o QR code e envia fotos pelo navegador, sem criar conta. Só informa nome e telefone se quiser curtir fotos ou participar dos desafios e do ranking.',
        },
        {
            question: 'Quem consegue ver as fotos?',
            answer: 'Quem tem o link ou o QR code do evento. As galerias não aparecem no Google.',
        },
        ...availability,
        {
            question: 'Preciso ter um telão na festa?',
            answer: 'Não, o telão é opcional. Sem ele, os convidados veem as fotos no próprio celular. Se quiser usar, basta um computador com internet ligado à TV ou ao projetor: você abre a apresentação pelo painel.',
        },
        {
            question: 'Posso esconder uma foto?',
            answer: 'Sim. Pelo painel, você oculta ou apaga qualquer foto a qualquer momento.',
        },
        {
            question: 'Quando recebo o QR code?',
            answer: 'Assim que o pagamento é confirmado.',
        },
        {
            question: 'Quais são as formas de pagamento?',
            answer: 'Atualmente, aceitamos pagamento com cartão de crédito.',
        },
        {
            question: 'Como falo com o suporte?',
            answer: 'Pelo e-mail qinstante@gmail.com.',
        },
    ];
}
