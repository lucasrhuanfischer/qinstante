import { cn } from '@/shared/utils/helpers/cn';

interface StepIndicatorProps {
    steps: string[];
    current: number;
}

export function StepIndicator({ steps, current }: StepIndicatorProps) {
    return (
        <nav aria-label="Etapas" className="w-full">
            <p className="text-xs font-semibold uppercase tracking-wide text-champagne-dark dark:text-soft-gold lg:hidden">
                Etapa {current + 1} de {steps.length} · {steps[current]}
            </p>
            <div className="mt-2 flex gap-1.5 lg:hidden" aria-hidden="true">
                {steps.map((step, index) => (
                    <span
                        key={step}
                        className={cn(
                            'h-1.5 flex-1 rounded-full bg-gray dark:bg-matte-black-contrast',
                            index <= current && 'bg-soft-gold dark:bg-soft-gold-dark',
                        )}
                    />
                ))}
            </div>

            <ol className="hidden lg:flex items-center gap-2">
                {steps.map((step, index) => {
                    const isDone = index < current;
                    const isCurrent = index === current;

                    return (
                        <li
                            key={step}
                            className="flex flex-1 items-center gap-2"
                            aria-current={isCurrent ? 'step' : undefined}
                        >
                            <span
                                className={cn(
                                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold',
                                    'border-gray text-gray-400 dark:border-matte-black-contrast dark:text-white/40',
                                    (isDone || isCurrent) &&
                                        'border-soft-gold bg-soft-gold text-snow-white dark:border-soft-gold-dark dark:bg-soft-gold-dark dark:text-snow-white',
                                )}
                            >
                                {isDone ? '✓' : index + 1}
                            </span>
                            <span
                                className={cn(
                                    'text-sm whitespace-nowrap text-gray-400 dark:text-white/40',
                                    isCurrent && 'font-semibold text-matte-black dark:text-snow-white',
                                )}
                            >
                                {step}
                            </span>
                            {index < steps.length - 1 && (
                                <span
                                    className="h-px flex-1 bg-gray dark:bg-matte-black-contrast"
                                    aria-hidden="true"
                                />
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}
