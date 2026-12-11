import { cn } from '@/shared/utils';

const MAX_PROGRESS_SEGMENTS = 12;

export const challengeCardClassName =
    'w-full rounded-[14px] border border-champagne bg-white p-3 dark:border-white/10 dark:bg-matte-black-contrast';

export function ChallengeProgress({ completed, total }: { completed: number; total: number }) {
    const label = `${completed} de ${total} desafios cumpridos`;

    if (total <= MAX_PROGRESS_SEGMENTS) {
        return (
            <div role="img" aria-label={label} className="flex w-[110px] gap-[3px]">
                {Array.from({ length: total }).map((_, index) => (
                    <span
                        key={index}
                        className={cn(
                            'h-1 flex-1 rounded-full',
                            index < completed ? 'bg-soft-gold' : 'bg-champagne dark:bg-white/10',
                        )}
                    />
                ))}
            </div>
        );
    }

    return (
        <div
            role="img"
            aria-label={label}
            className="h-1 w-[110px] overflow-hidden rounded-full bg-champagne dark:bg-white/10"
        >
            <div
                className="h-full rounded-full bg-soft-gold"
                style={{ width: `${(completed / total) * 100}%` }}
            />
        </div>
    );
}
