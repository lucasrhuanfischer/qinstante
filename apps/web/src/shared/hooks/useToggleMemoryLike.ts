import { InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { INFINITE_MEMORY_QUERY_KEY } from '@/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(hooks)/useInfiniteMemoryQuery';
import { MemoryLikeDTO } from '@/lib/services';
import { MemoryDTO } from '@/shared/types/dtos';
import { PaginatedResponse } from '@/shared/types/utils';
import useAlert from '@/shared/hooks/useAlert';
import useApi from '@/shared/hooks/useApi';
import { handleClientError } from '@/shared/utils';

type MemoryPages = InfiniteData<PaginatedResponse<MemoryDTO>>;

interface ToggleMemoryLikeVariables {
    memory: Pick<MemoryDTO, 'id' | 'likedByMe'>;
}

const patchMemory = (pages: MemoryPages | undefined, id: string, patch: (memory: MemoryDTO) => MemoryDTO) => {
    if (!pages?.pages) return pages;

    return {
        ...pages,
        pages: pages.pages.map(page =>
            page?.data
                ? { ...page, data: page.data.map(memory => (memory.id === id ? patch(memory) : memory)) }
                : page,
        ),
    };
};

export const useToggleMemoryLike = (eventId?: string) => {
    const queryClient = useQueryClient();
    const { client } = useApi();
    const { errorAlert } = useAlert();
    const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());

    const queryKey = [INFINITE_MEMORY_QUERY_KEY, eventId];

    const setPending = useCallback((id: string, pending: boolean) => {
        setPendingIds(current => {
            const next = new Set(current);
            if (pending) next.add(id);
            else next.delete(id);
            return next;
        });
    }, []);

    const applyResult = (result: MemoryLikeDTO) =>
        queryClient.setQueriesData<MemoryPages>({ queryKey }, pages =>
            patchMemory(pages, result.id, memory => ({
                ...memory,
                likeCount: result.likeCount,
                likedByMe: result.likedByMe,
            })),
        );

    const mutation = useMutation({
        mutationFn: ({ memory }: ToggleMemoryLikeVariables) =>
            memory.likedByMe ? client.memoryService.unlike(memory.id) : client.memoryService.like(memory.id),
        onMutate: async ({ memory }) => {
            setPending(memory.id, true);
            await queryClient.cancelQueries({ queryKey });

            const liking = !memory.likedByMe;

            queryClient.setQueriesData<MemoryPages>({ queryKey }, pages =>
                patchMemory(pages, memory.id, current => ({
                    ...current,
                    likedByMe: liking,
                    likeCount: Math.max(0, current.likeCount + (liking ? 1 : -1)),
                })),
            );
        },
        onError: (error, { memory }) => {
            const liking = !memory.likedByMe;

            queryClient.setQueriesData<MemoryPages>({ queryKey }, pages =>
                patchMemory(pages, memory.id, current =>
                    current.likedByMe === liking
                        ? {
                              ...current,
                              likedByMe: memory.likedByMe,
                              likeCount: Math.max(0, current.likeCount + (liking ? -1 : 1)),
                          }
                        : current,
                ),
            );
            errorAlert(handleClientError(error));
        },
        onSuccess: ({ data }) => applyResult(data),
        onSettled: (_data, _error, { memory }) => setPending(memory.id, false),
    });

    const toggleLike = (memory: ToggleMemoryLikeVariables['memory'], options?: { onSettled?: () => void }) => {
        if (pendingIds.has(memory.id)) return;
        mutation.mutate({ memory }, { onSettled: options?.onSettled });
    };

    return { toggleLike, pendingIds };
};

export default useToggleMemoryLike;
