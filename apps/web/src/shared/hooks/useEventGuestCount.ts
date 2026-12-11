import { useQuery } from '@tanstack/react-query';
import useApi from '@/shared/hooks/useApi';

export const EVENT_GUEST_COUNT = 'event_guest_count';

export const useEventGuestCount = (eventId?: string) => {
    const { client } = useApi();

    return useQuery({
        queryKey: [EVENT_GUEST_COUNT, eventId],
        queryFn: async () => (await client.eventGuestService.countByEvent(eventId!)).data,
        enabled: !!eventId,
        refetchOnWindowFocus: true,
    });
};

export default useEventGuestCount;
