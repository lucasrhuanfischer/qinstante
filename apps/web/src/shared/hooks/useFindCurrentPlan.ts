import { useQuery } from '@tanstack/react-query';
import client from '@/lib/clients/client';

export const FIND_CURRENT_PLAN = 'find_current_plan';

export default function useFindCurrentPlan({ enabled }: { enabled: boolean }) {
    return useQuery({
        queryKey: [FIND_CURRENT_PLAN],
        queryFn: async () => {
            const { data } = await client.planService.findCurrent();
            return data;
        },
        enabled,
        staleTime: 5 * 60 * 1000,
    });
}
