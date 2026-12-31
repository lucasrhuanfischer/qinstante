import { SiteInteractionSourceEnum } from '@/shared/types/dtos/analytics';
import { PlanDTO } from '@/shared/types/dtos/billing/plan';
import { formatPrice } from '@/shared/utils/helpers';
import { CreateEventLink } from './CreateEventLink';

const INCLUDED = [
    'Galeria com as fotos de todos os convidados',
    'Desafios, ranking e curtidas',
    'Fotos ao vivo no telão, se você quiser',
    'QR code pronto para imprimir',
    'Download das fotos',
];

export function PricingSection({ plan }: { plan: PlanDTO | null }) {
    const included = plan?.accessDays
        ? [...INCLUDED, `Fotos disponíveis por ${plan.accessDays} dias depois do evento`]
        : INCLUDED;

    return (
        <section
            id="preco"
            className="scroll-mt-16 bg-champagne/45 px-4 py-14 dark:bg-soft-gold-dark/15 sm:px-6 md:py-24"
        >
            <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2 lg:gap-18">
                <div>
                    <h2 className="font-playfair text-3xl font-bold leading-tight text-balance lg:text-[42px]">
                        Um pagamento por evento, sem mensalidade
                    </h2>
                    <p className="mt-4 max-w-xl text-[17px] text-gray-700 dark:text-white/70">
                        O mesmo plano vale para qualquer tipo de festa, com todos os recursos incluídos.
                    </p>
                </div>
                <div className="rounded-3xl bg-white p-6 shadow-xl dark:bg-matte-black-contrast sm:p-9">
                    <h3 className="text-lg font-bold">Plano Evento</h3>
                    {plan ? (
                        <>
                            <p className="my-1.5 font-playfair text-5xl font-bold lining-nums sm:text-6xl">
                                {formatPrice(plan.price / 100)}
                            </p>
                            <p>pagamento único</p>
                        </>
                    ) : (
                        <p className="mt-1.5">Pagamento único. Você vê o valor antes de pagar.</p>
                    )}
                    <ul className="mb-6 mt-5">
                        {included.map(item => (
                            <li
                                key={item}
                                className="flex gap-3 border-t border-soft-gold/30 py-2.5 first:border-t-0"
                            >
                                <span
                                    aria-hidden="true"
                                    className="font-bold text-soft-gold-dark dark:text-soft-gold"
                                >
                                    ✓
                                </span>
                                {item}
                            </li>
                        ))}
                    </ul>
                    <CreateEventLink source={SiteInteractionSourceEnum.PRICING} className="w-full" />
                    <p className="mt-4 text-sm text-gray-600 dark:text-white/60">
                        Pagamento com cartão, processado pela Stripe.
                    </p>
                </div>
            </div>
        </section>
    );
}
