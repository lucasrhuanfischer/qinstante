import { cn } from '@/shared/utils';

const TRIAL_LIMITS = [
    'Até 10 fotos enviadas no total',
    'Acesso por até 7 dias após o término',
    'Download de fotos indisponível no teste',
];

interface TrialLimitsNoticeProps {
    className?: string;
    compact?: boolean;
}

/** Lista dos limites do evento trial. Reusado no wizard e no banner do painel. */
export function TrialLimitsNotice({ className, compact = false }: TrialLimitsNoticeProps) {
    return (
        <ul className={cn('flex flex-col gap-1.5', className)}>
            {TRIAL_LIMITS.map(item => (
                <li
                    key={item}
                    className={cn(
                        'flex items-start gap-2 text-gray-600 dark:text-gray-400',
                        compact ? 'text-xs' : 'text-sm',
                    )}
                >
                    <span className="mt-0.5 text-soft-gold dark:text-soft-gold-dark">•</span>
                    <span>{item}</span>
                </li>
            ))}
        </ul>
    );
}
