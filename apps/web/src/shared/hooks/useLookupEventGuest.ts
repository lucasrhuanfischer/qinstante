import { useQuery } from '@tanstack/react-query';
import useApi from '@/shared/hooks/useApi';

export const LOOKUP_EVENT_GUEST_QUERY_KEY = 'lookup_event_guest_query_key';

export const useLookupEventGuest = (phoneDigits?: string) => {
    const { client } = useApi();

    return useQuery({
        queryKey: [LOOKUP_EVENT_GUEST_QUERY_KEY, phoneDigits],
        queryFn: async () => (await client.eventGuestService.lookup(phoneDigits!)).data,
        enabled: !!phoneDigits,
        staleTime: 60 * 1000,
    });
};

export default useLookupEventGuest;
