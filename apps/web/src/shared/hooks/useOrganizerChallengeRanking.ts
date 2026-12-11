import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useAlert from '@/shared/hooks/useAlert';
import useApi from '@/shared/hooks/useApi';
import { ORGANIZER_CHALLENGE_RANKING } from '@/shared/hooks/useChallengeCrud';
import { handleClientError } from '@/shared/utils';

export const useOrganizerChallengeRanking = (eventId?: string) => {
    const queryClient = useQueryClient();
    const { client } = useApi();
    const { successAlert, errorAlert } = useAlert();

    const rankingQuery = useQuery({
        queryKey: [ORGANIZER_CHALLENGE_RANKING, eventId],
        queryFn: async () => (await client.challengeService.findOrganizerRanking(eventId!)).data,
        enabled: !!eventId,
        refetchOnWindowFocus: true,
    });

    const disqualifyMutation = useMutation({
        mutationFn: ({ guestId, disqualified }: { guestId: string; disqualified: boolean }) =>
            client.eventGuestService.disqualify(guestId, disqualified),
        onSuccess: (_, { disqualified }) => {
            successAlert(disqualified ? 'Convidado desclassificado' : 'Convidado readmitido');
            queryClient.invalidateQueries({ queryKey: [ORGANIZER_CHALLENGE_RANKING, eventId] });
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    return { rankingQuery, disqualifyMutation };
};

export default useOrganizerChallengeRanking;
