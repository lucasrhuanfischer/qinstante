'use client';

import { useEffect } from 'react';
import InfiniteScroll from 'react-infinite-scroll-component';
import useEvent from '@/shared/context/EventContext';
import { MemoryDTO } from '@/shared/types/dtos';
import { ProgressiveImage } from '@/shared/components/common/ProgressiveImage';
import { PhotoSkeleton } from '@/shared/components/common/PhotoSkeleton';
import { LikeCountPill } from '@/shared/components/common/LikeCountPill';
import { TrophyIcon } from '../GuestIcons';
import { GalleryFilter } from '../GalleryFilters';

const gridClassName = 'grid grid-cols-3 gap-[3px] px-[3px]';

const EMPTY_STATES: Record<GalleryFilter, { title: string; detail?: string }> = {
    all: { title: 'Nenhuma foto ainda', detail: 'As fotos da festa aparecem aqui' },
    mostLiked: { title: 'Nenhuma foto ainda', detail: 'As fotos mais curtidas aparecem primeiro aqui' },
    challenges: { title: 'Nenhuma foto de desafio ainda' },
    mine: { title: 'Você ainda não enviou fotos' },
};

interface GuestPhotoGridProps {
    photos: MemoryDTO[];
    filter: GalleryFilter;
    isLoading: boolean;
    isFetchingMore: boolean;
    hasMore: boolean;
    skeletonCount: number;
    onLoadMore: () => void;
    onOpen: (memory: MemoryDTO) => void;
}

function SkeletonRows({ count }: { count: number }) {
    return (
        <div className={gridClassName} aria-hidden="true">
            {Array.from({ length: count }).map((_, index) => (
                <PhotoSkeleton key={index} />
            ))}
        </div>
    );
}

export function GuestPhotoGrid({
    photos,
    filter,
    isLoading,
    isFetchingMore,
    hasMore,
    skeletonCount,
    onLoadMore,
    onOpen,
}: GuestPhotoGridProps) {
    const { event } = useEvent();
    const showChallengeBadge = !!event?.challengesEnabled;
    const showLikes = !!event?.likesEnabled;

    // A rolagem infinita só pede a próxima página num evento de scroll; se a primeira página já cabe na
    // tela, não há scroll e a galeria ficaria presa nela.
    useEffect(() => {
        if (isLoading || isFetchingMore || !hasMore) return;
        if (document.documentElement.scrollHeight <= window.innerHeight + 1) onLoadMore();
    }, [photos.length, isLoading, isFetchingMore, hasMore, onLoadMore]);

    if (isLoading) return <SkeletonRows count={skeletonCount} />;

    if (photos.length === 0) {
        const empty = EMPTY_STATES[filter];

        return (
            <div className="px-6 py-12 text-center">
                <p className="text-base font-semibold text-matte-black dark:text-snow-white">{empty.title}</p>
                {empty.detail && (
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{empty.detail}</p>
                )}
            </div>
        );
    }

    return (
        <>
            <InfiniteScroll
                dataLength={photos.length}
                next={onLoadMore}
                hasMore={hasMore}
                loader={<></>}
                className={gridClassName}
            >
                {photos.map(photo => (
                    <button
                        key={photo.id}
                        type="button"
                        onClick={() => onOpen(photo)}
                        aria-label={photo.message ? `Abrir foto: ${photo.message}` : 'Abrir foto'}
                        className="relative aspect-square overflow-hidden bg-gray-200 touch-manipulation dark:bg-white/10"
                    >
                        <ProgressiveImage
                            src={photo.file?.url}
                            alt={photo.message || 'Foto do evento'}
                            sizes="(max-width: 768px) 33vw, 256px"
                            containerClassName="h-full w-full"
                        />
                        {showChallengeBadge && photo.challengeId && (
                            <span
                                role="img"
                                aria-label="Foto de desafio"
                                className="absolute bottom-[5px] left-[5px] z-20 grid size-5 place-items-center rounded-full bg-matte-black/75 text-soft-gold"
                            >
                                <TrophyIcon className="size-3" />
                            </span>
                        )}
                        {showLikes && <LikeCountPill count={photo.likeCount} liked={photo.likedByMe} />}
                    </button>
                ))}
            </InfiniteScroll>

            {isFetchingMore && (
                <div className="mt-[3px]">
                    <SkeletonRows count={3} />
                </div>
            )}
        </>
    );
}
