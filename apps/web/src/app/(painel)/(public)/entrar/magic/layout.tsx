import { createMetadata } from '@/shared/seo/metadata';

export const metadata = createMetadata({
    title: 'Validando acesso',
    description: 'Validando seu link de acesso ao Qinstante.',
    noindex: true,
});

export default function MagicLinkLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
