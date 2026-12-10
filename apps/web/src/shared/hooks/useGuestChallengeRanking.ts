import { useQuery } from '@tanstack/react-query';
import useApi from '@/shared/hooks/useApi';

export const GUEST_CHALLENGE_RANKING = 'guest_challenge_ranking';

export const useGuestChallengeRanking = (enabled: boolean) => {
    const { client } = useApi();

    return useQuery({
        queryKey: [GUEST_CHALLENGE_RANKING],
        queryFn: async () => (await client.challengeService.findRanking()).data,
        enabled,
    });
};

export default useGuestChallengeRanking;
