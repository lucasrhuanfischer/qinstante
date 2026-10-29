import { createMetadata } from '@/shared/seo/metadata';

export const metadata = createMetadata({
    title: 'Entrar',
    description:
        'Acesse o painel do Qinstante para criar seu evento, baixar o QR code e ver as fotos que os convidados enviaram.',
    path: '/entrar',
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
