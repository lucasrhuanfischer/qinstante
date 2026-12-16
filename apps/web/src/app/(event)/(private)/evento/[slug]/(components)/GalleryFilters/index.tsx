'use client';

import useEvent from '@/shared/context/EventContext';
import { cn } from '@/shared/utils/helpers/cn';

export type GalleryFilter = 'all' | 'mostLiked' | 'challenges' | 'mine';

interface GalleryFiltersProps {
    value: GalleryFilter;
    onChange: (value: GalleryFilter) => void;
}

export function GalleryFilters({ value, onChange }: GalleryFiltersProps) {
    const { event, guestId } = useEvent();

    const options: { value: GalleryFilter; label: string }[] = [
        { value: 'all', label: 'Todas' },
        ...(event?.likesEnabled ? [{ value: 'mostLiked' as const, label: 'Mais curtidas' }] : []),
        ...(event?.challengesEnabled ? [{ value: 'challenges' as const, label: 'Desafios' }] : []),
        ...(guestId ? [{ value: 'mine' as const, label: 'Minhas' }] : []),
    ];

    if (options.length <= 1) return null;

    return (
        <div role="group" aria-label="Filtrar fotos" className="flex gap-2 px-4 pb-2.5">
            {options.map(option => {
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
