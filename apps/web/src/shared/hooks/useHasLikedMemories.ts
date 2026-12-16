import { useQuery } from '@tanstack/react-query';
import useApi from '@/shared/hooks/useApi';

export const HAS_LIKED_MEMORIES_QUERY_KEY = 'has_liked_memories';

export const useHasLikedMemories = (eventId: string | undefined, enabled: boolean) => {
    const { client } = useApi();

    return useQuery({
        queryKey: [HAS_LIKED_MEMORIES_QUERY_KEY, eventId],
        queryFn: async () => {
            const { data } = await client.memoryService.listPaginated({
                eventId: eventId as string,
                orderBy: 'likeCount',
                order: 'desc',
                hidden: false,
                limit: 1,
            });

            return (data[0]?.likeCount ?? 0) > 0;
        },
        enabled: enabled && !!eventId,
    });
};

export default useHasLikedMemories;
