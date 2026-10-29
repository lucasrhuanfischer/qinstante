/**
 * Dados estruturados (schema.org) da aplicação.
 *
 * `Organization` + `WebSite` são site-wide (raiz). `SoftwareApplication` e
 * `FAQPage` ficam na home; o `FAQPage` é montado da mesma lista que a tela renderiza.
 * Tudo em pt-BR, refletindo o conteúdo visível.
 */

const rawUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://qinstante.com.br';
export const SITE_URL = rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`;

const LOGO_URL = new URL('/images/shared/qinstante.png', SITE_URL).href;

export const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Qinstante',
    url: SITE_URL,
    logo: LOGO_URL,
    description:
        'Qinstante é a plataforma de fotos colaborativas para casamentos e eventos: convidados registram e compartilham fotos em tempo real por QR code.',
    sameAs: ['https://www.instagram.com/qinstante/'],
    contactPoint: {
        '@type': 'ContactPoint',
        email: 'qinstante@gmail.com',
        contactType: 'customer support',
        availableLanguage: ['Portuguese'],
    },
};

export const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Qinstante',
    url: SITE_URL,
    inLanguage: 'pt-BR',
    publisher: { '@type': 'Organization', name: 'Qinstante' },
};

export const softwareApplicationSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Qinstante',
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web',
    url: SITE_URL,
    inLanguage: 'pt-BR',
    description:
        'Crie um álbum de fotos colaborativo para o seu casamento ou evento. Os convidados acessam por QR code e enviam fotos que aparecem em tempo real.',
    // Sem `offers`: ainda não temos preço fixo público; um Offer sem `price`
    // pode ser sinalizado como inválido pelo Google. Adicionar quando houver plano fixo.
};

export type FaqItem = { question: string; answer: string };

export const buildFaqPageSchema = (items: FaqItem[]) => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
});
