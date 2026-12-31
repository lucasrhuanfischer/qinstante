import { FaqItem } from '@/shared/seo/structuredData';
import { SiteInteractionSourceEnum } from '@/shared/types/dtos/analytics';
import { PlanDTO } from '@/shared/types/dtos/billing/plan';
import { AlbumSection } from './AlbumSection';
import { CreateEventLink } from './CreateEventLink';
import { Demo } from './Demo';
import { EventTypesSection } from './EventTypesSection';
import Faq from './Faq';
import { FeaturesSection } from './FeaturesSection';
import { Hero } from './Hero';
import { HomeTracking } from './HomeTracking';
import { MobileCreateBar } from './MobileCreateBar';
import { PhotographerSection } from './PhotographerSection';
import { PricingSection } from './PricingSection';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { StepsSection } from './StepsSection';
import { VideoSection } from './VideoSection';

interface HomeProps {
    plan: PlanDTO | null;
    faqItems: FaqItem[];
}

export default function Home({ plan, faqItems }: HomeProps) {
    return (
        <div className="bg-white font-montserrat leading-relaxed text-matte-black dark:bg-matte-black dark:text-snow-white">
            <HomeTracking />
            <SiteHeader />
            <main>
                <Hero />
                <Demo />
                <PhotographerSection />
                <FeaturesSection />
                <AlbumSection />
                <VideoSection />
                <EventTypesSection />
                <StepsSection />
                <PricingSection plan={plan} />
                <section id="faq" className="scroll-mt-16 px-4 py-14 sm:px-6 md:py-24">
                    <div className="mx-auto max-w-3xl">
                        <h2 className="mb-6 font-playfair text-3xl font-bold leading-tight lg:text-[42px]">
                            Dúvidas frequentes
                        </h2>
                        <Faq items={faqItems} />
                    </div>
                </section>
                <section className="bg-matte-black px-4 py-14 text-center text-snow-white dark:bg-matte-black-contrast sm:px-6 md:py-24">
                    <h2 className="mx-auto max-w-3xl font-playfair text-3xl font-bold leading-tight text-balance lg:text-[42px]">
                        A próxima foto do seu evento está no celular de alguém
                    </h2>
                    <CreateEventLink source={SiteInteractionSourceEnum.FINAL_CALL} className="mt-7" />
                </section>
            </main>
            <SiteFooter />
            <MobileCreateBar />
        </div>
    );
}
