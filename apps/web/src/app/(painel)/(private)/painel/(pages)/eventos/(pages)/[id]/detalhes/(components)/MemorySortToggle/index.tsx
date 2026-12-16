import { cn } from '@/shared/utils';

export type MemorySort = 'recent' | 'mostLiked';

interface MemorySortToggleProps {
    value: MemorySort;
    onChange: (value: MemorySort) => void;
}

const OPTIONS: { value: MemorySort; label: string }[] = [
    { value: 'recent', label: 'Mais recentes' },
    { value: 'mostLiked', label: 'Mais curtidas' },
];

export function MemorySortToggle({ value, onChange }: MemorySortToggleProps) {
    return (
        <div role="group" aria-label="Ordenar fotos" className="flex gap-2">
            {OPTIONS.map(option => {
                const isActive = option.value === value;

                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'min-h-8 rounded-full border px-3 py-1.5 text-xs font-semibold touch-manipulation transition-colors',
                            isActive
                                ? 'border-matte-black bg-matte-black text-snow-white dark:border-soft-gold dark:bg-soft-gold dark:text-matte-black'
                                : 'border-champagne bg-white text-gray-600 dark:border-white/10 dark:bg-matte-black-contrast dark:text-snow-white',
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
