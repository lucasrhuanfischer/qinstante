'use client';

import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { useResponsiveLimit, useToggleMemoryLike } from '@/shared/hooks';
import { MemoryDTO } from '@/shared/types/dtos';
import useEvent from '@/shared/context/EventContext';
import useInfiniteMemoryQuery from '@/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(hooks)/useInfiniteMemoryQuery';
import { MemoryModal } from '@/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(components)/MemoryModal';
import { GalleryHeader } from '../../(components)/GalleryHeader';
import { GalleryFilter, GalleryFilters } from '../../(components)/GalleryFilters';
import { GuestPhotoGrid } from '../../(components)/GuestPhotoGrid';
import { MemoryLikeBar } from '../../(components)/MemoryLikeBar';
import { LikeBurst } from '../../(components)/LikeBurst';

const GuestIdentityForm = dynamic(() => import('../../(components)/GuestIdentityForm'), { ssr: false });

export default function PhotosPage() {
    const { event, guestId } = useEvent();
    const likesEnabled = !!event?.likesEnabled;

    const [filter, setFilter] = useState<GalleryFilter>('all');
    const [openedMemoryId, setOpenedMemoryId] = useState<string | null>(null);
    const [pendingLikeId, setPendingLikeId] = useState<string | null>(null);
    const [isIdentityOpen, setIsIdentityOpen] = useState(false);
    const [hasOpenedIdentity, setHasOpenedIdentity] = useState(false);
    const [burstKey, setBurstKey] = useState(0);

    const limitByResolution = useResponsiveLimit({ mobile: 12, lg: 16, xl: 16 });
    const isMostLiked = filter === 'mostLiked';

    const {
        data: infiniteData,
        isLoading,
        isPlaceholderData,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        refetch,
    } = useInfiniteMemoryQuery({
        eventId: event?.id,
        limit: limitByResolution,
        order: 'desc',
        orderBy: isMostLiked ? 'likeCount' : 'createdAt',
        hidden: false,
        live: !isMostLiked,
        ...(filter === 'challenges' && { fromChallenge: true }),
        ...(filter === 'mine' && { mine: true }),
    });

    const { toggleLike } = useToggleMemoryLike(event?.id);

    const { memories, total } = useMemo(() => {
        // Offset pages requested at different moments can repeat a photo whose like count moved it across
        // the page boundary.
        const seen = new Set<string>();
        const memories =
            infiniteData?.pages.flatMap(page =>
                (page?.data ?? []).filter(memory => {
                    if (memory.hidden || seen.has(memory.id)) return false;
                    seen.add(memory.id);
                    return true;
                }),
            ) ?? [];
        const total = infiniteData?.pages[0]?.meta?.total || 0;

        return { memories, total };
    }, [infiniteData]);

    const openedMemory = useMemo(
        () => memories.find(memory => memory.id === openedMemoryId) ?? null,
        [memories, openedMemoryId],
    );

    const openIdentityForLike = (memoryId: string) => {
        setPendingLikeId(memoryId);
        setHasOpenedIdentity(true);
        setIsIdentityOpen(true);
    };

    const handleToggleLike = (memory: MemoryDTO) => {
        if (memory.isMine) return;
        if (!guestId) return openIdentityForLike(memory.id);

        toggleLike(memory);
    };

    const handleDoubleTap = (memory: MemoryDTO) => {
        if (memory.isMine) return;

        setBurstKey(key => key + 1);

        if (!guestId) return openIdentityForLike(memory.id);
        if (!memory.likedByMe) toggleLike(memory);
    };

    // The loaded pages still carry the anonymous session's likedByMe/isMine. The live list is reloaded with the
    // new identity; the "Mais curtidas" list stays frozen so the order does not jump under the guest's finger.
    const refreshViewerFlags = () => {
        if (!isMostLiked) refetch();
    };

    const handleIdentified = () => {
        if (pendingLikeId) {
            toggleLike({ id: pendingLikeId, likedByMe: false }, { onSettled: refreshViewerFlags });
        } else {
            refreshViewerFlags();
        }
        setPendingLikeId(null);
    };

    const handleIdentityClose = () => {
        setIsIdentityOpen(false);
        setPendingLikeId(null);
    };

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
                onOpen={memory => setOpenedMemoryId(memory.id)}
            />

            {openedMemory && (
                <MemoryModal
                    currentMemory={openedMemory}
                    allPhotos={memories}
                    onNavigate={memory => setOpenedMemoryId(memory.id)}
                    onClose={() => setOpenedMemoryId(null)}
                    showDownloadButton
                    {...(likesEnabled && {
                        footer: (
                            <MemoryLikeBar
                                count={openedMemory.likeCount}
                                liked={openedMemory.likedByMe}
                                isMine={openedMemory.isMine}
                                onToggle={() => handleToggleLike(openedMemory)}
                            />
                        ),
                        photoOverlay: burstKey > 0 ? <LikeBurst key={burstKey} /> : undefined,
                        onPhotoDoubleTap: () => handleDoubleTap(openedMemory),
                    })}
                />
            )}

            {hasOpenedIdentity && (
                <GuestIdentityForm
                    open={isIdentityOpen}
                    onClose={handleIdentityClose}
                    title="Entre para curtir"
                    onIdentified={handleIdentified}
                />
            )}
        </>
    );
}
