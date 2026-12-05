import { createMetadata } from '@/shared/seo/metadata';

export const metadata = createMetadata({
    title: 'Criar meu evento',
    description: 'Crie o seu evento no Qinstante em poucos passos e receba o QR code para os convidados.',
    path: '/criar-evento',
    noindex: true,
});

export default function CreateEventOnboardingLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
