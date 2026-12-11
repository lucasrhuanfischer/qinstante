import { useQuery } from '@tanstack/react-query';
import useEvent from '@/shared/context/EventContext';
import useApi from '@/shared/hooks/useApi';

export const GUEST_CHALLENGE_RANKING = 'guest_challenge_ranking';

export const useGuestChallengeRanking = (enabled: boolean) => {
    const { client } = useApi();
    const { guestId } = useEvent();

    return useQuery({
        queryKey: [GUEST_CHALLENGE_RANKING, guestId],
        queryFn: async () => (await client.challengeService.findRanking()).data,
        enabled,
        staleTime: 30_000,
    });
};

export default useGuestChallengeRanking;
