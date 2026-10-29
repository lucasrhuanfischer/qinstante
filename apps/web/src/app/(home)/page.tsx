import { createMetadata } from '@/shared/seo/metadata';
import JsonLd from '@/shared/seo/JsonLd';
import { buildFaqPageSchema, softwareApplicationSchema } from '@/shared/seo/structuredData';
import HomeComponent from './components/Home';
import { faqItems } from './components/Faq/faqItems';
import qinstanteLogo from '@/assets/images/shared/qinstante.png';

export const metadata = createMetadata({
    title: 'Qinstante — Fotos colaborativas para casamentos e eventos',
    image: qinstanteLogo.src,
    description: 'Qinstante - Transforme seu evento em uma experiência ao vivo',
    path: '/',
});

export default function Home() {
    return (
        <>
            <JsonLd data={[softwareApplicationSchema, buildFaqPageSchema(faqItems)]} />
            <HomeComponent />
        </>
    );
}
