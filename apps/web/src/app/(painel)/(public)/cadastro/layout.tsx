import { createMetadata } from '@/shared/seo/metadata';

export const metadata = createMetadata({
    title: 'Cadastrar',
    description:
        'Crie sua conta no Qinstante e monte o álbum colaborativo do seu casamento ou evento, com as fotos dos convidados enviadas pelo QR code.',
    path: '/cadastro',
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
