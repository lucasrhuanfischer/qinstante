import client from '@/lib/clients/client';
import { createMetadata } from '@/shared/seo/metadata';
import JsonLd from '@/shared/seo/JsonLd';
import { buildFaqPageSchema, softwareApplicationSchema } from '@/shared/seo/structuredData';
import HomeComponent from './components/Home';
import { buildFaqItems } from './components/Faq/faqItems';
import qinstanteLogo from '@/assets/images/shared/qinstante.png';

// O preço vem do cadastro de planos: uma alteração no painel aparece aqui em até 5 minutos.
export const revalidate = 300;

export const metadata = createMetadata({
    title: 'Qinstante — A rede social do seu evento | Fotos colaborativas',
    image: qinstanteLogo.src,
    description:
        'Álbum colaborativo para casamentos, aniversários e eventos: os convidados enviam fotos pelo QR code, sem cadastro, curtem, cumprem desafios e, se você quiser, veem tudo ao vivo no telão.',
    path: '/',
});

const PLAN_TIMEOUT_MS = 5000;

async function findEventPlan() {
    const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), PLAN_TIMEOUT_MS));
    const request = client.planService
        .findEventPlan()
        .then(({ data }) => data)
        .catch(() => null);

    return Promise.race([request, timeout]);
}

export default async function Home() {
    const plan = await findEventPlan();
    const faqItems = buildFaqItems(plan?.accessDays);

    return (
        <>
            <JsonLd data={[softwareApplicationSchema, buildFaqPageSchema(faqItems)]} />
            <HomeComponent plan={plan} faqItems={faqItems} />
        </>
    );
}
