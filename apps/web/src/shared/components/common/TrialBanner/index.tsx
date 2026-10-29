import { cn } from '@/shared/utils';
import { Button } from '@/shared/components/ui';
import { TrialLimitsNotice } from '../TrialLimitsNotice';

interface TrialBannerProps {
    onPublish: () => void;
    isPaymentPending?: boolean;
    className?: string;
}

/** Banner do evento trial no painel: limites + CTA de conversão para pago. */
export function TrialBanner({ onPublish, isPaymentPending = false, className }: TrialBannerProps) {
    return (
        <div
            className={cn(
                'rounded-xl border border-soft-gold/40 bg-soft-gold/10 dark:bg-soft-gold/5 p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between',
                className,
            )}
        >
            <div className="flex flex-col gap-2">
                <p className="font-bold text-matte-black dark:text-snow-white">Este é um evento de teste</p>
                <TrialLimitsNotice compact />
            </div>
            <Button type="primary" onClick={onPublish} className="w-full md:w-auto whitespace-nowrap">
                {isPaymentPending ? 'Concluir pagamento' : 'Publicar evento'}
            </Button>
        </div>
    );
}
