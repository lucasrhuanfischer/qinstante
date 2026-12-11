'use client';

import { useMemo, useState } from 'react';
import { useResponsiveLimit } from '@/shared/hooks';
import { MemoryDTO } from '@/shared/types/dtos';
import useEvent from '@/shared/context/EventContext';
import useInfiniteMemoryQuery from '@/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(hooks)/useInfiniteMemoryQuery';
import { MemoryModal } from '@/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(components)/MemoryModal';
import { GalleryHeader } from '../../(components)/GalleryHeader';
import { GalleryFilter, GalleryFilters } from '../../(components)/GalleryFilters';
import { GuestPhotoGrid } from '../../(components)/GuestPhotoGrid';

export default function PhotosPage() {
    const { event } = useEvent();

    const [filter, setFilter] = useState<GalleryFilter>('all');
    const [openedMemory, setOpenedMemory] = useState<MemoryDTO | null>(null);

    const limitByResolution = useResponsiveLimit({ mobile: 12, lg: 16, xl: 16 });

    const {
        data: infiniteData,
        isLoading,
        isPlaceholderData,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
    } = useInfiniteMemoryQuery({
        eventId: event?.id,
        limit: limitByResolution,
        order: 'desc',
        orderBy: 'createdAt',
        hidden: false,
        ...(filter === 'challenges' && { fromChallenge: true }),
        ...(filter === 'mine' && { mine: true }),
    });

    const { memories, total } = useMemo(() => {
        const memories =
            infiniteData?.pages.flatMap(page => page?.data.filter(memory => !memory.hidden) || []) || [];
        const total = infiniteData?.pages[0]?.meta?.total || 0;

        return { memories, total };
    }, [infiniteData]);

    const isSwitching = isLoading || isPlaceholderData;

    return (
        <>
            <GalleryHeader total={total} filter={filter} isLoading={isSwitching} />
            <GalleryFilters value={filter} onChange={setFilter} />

            <GuestPhotoGrid
                photos={memories}
                filter={filter}
                isLoading={isSwitching}
                isFetchingMore={isFetchingNextPage}
                hasMore={!!hasNextPage}
                skeletonCount={limitByResolution}
                onLoadMore={fetchNextPage}
                onOpen={setOpenedMemory}
            />

            {openedMemory && (
                <MemoryModal
                    currentMemory={openedMemory}
                    allPhotos={memories}
                    onNavigate={setOpenedMemory}
                    onClose={() => setOpenedMemory(null)}
                    showDownloadButton
                />
            )}
        </>
    );
}
