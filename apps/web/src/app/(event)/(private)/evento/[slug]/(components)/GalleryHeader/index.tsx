'use client';

import useEvent from '@/shared/context/EventContext';
import { useGuestChallengeRanking } from '@/shared/hooks';
import { ProgressiveImage } from '@/shared/components/common/ProgressiveImage';
import { RankingButton } from '../RankingButton';
import { TrophyIcon } from '../GuestIcons';
import { GalleryFilter } from '../GalleryFilters';

interface GalleryHeaderProps {
    total: number;
    filter: GalleryFilter;
    isLoading?: boolean;
}

function formatTotal(total: number, filter: GalleryFilter) {
    const isSingular = total === 1;

    if (filter === 'challenges') return isSingular ? '1 foto de desafio' : `${total} fotos de desafio`;
    if (filter === 'mine') return isSingular ? '1 foto sua' : `${total} fotos suas`;

    return isSingular ? '1 foto' : `${total} fotos`;
}

export function GalleryHeader({ total, filter, isLoading = false }: GalleryHeaderProps) {
    const { event, guestId } = useEvent();
    const challengesEnabled = !!event?.challengesEnabled;
    const { data: ranking } = useGuestChallengeRanking(challengesEnabled && !!guestId);

    const position = ranking?.me?.position;

    return (
        <div className="flex items-center gap-3 px-4 py-3">
            <div className="relative size-[52px] shrink-0 overflow-hidden rounded-[14px] bg-gradient-to-br from-champagne to-champagne-dark">
                {event?.file?.url && (
                    <ProgressiveImage
                        src={event.file.url}
                        alt={`Foto do evento ${event.name}`}
                        sizes="52px"
                        showSkeleton={false}
                        containerClassName="absolute inset-0 aspect-auto"
                    />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <h1 className="truncate text-[17px] font-bold text-matte-black dark:text-snow-white">
                    {event?.name}
                </h1>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
                    {isLoading ? 'Carregando fotos…' : formatTotal(total, filter)}
                </p>
            </div>

            {challengesEnabled && (
                <RankingButton
                    aria-label={position ? `Ranking, você está em ${position}º lugar` : 'Ver ranking'}
                    className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-champagne bg-white px-2.5 py-1.5 text-xs font-semibold text-matte-black dark:border-white/10 dark:bg-matte-black-contrast dark:text-snow-white"
                >
                    <TrophyIcon className="size-3.5 text-soft-gold-dark dark:text-soft-gold" />
                    {position ? `${position}º` : 'Ranking'}
                </RankingButton>
            )}
        </div>
    );
}
