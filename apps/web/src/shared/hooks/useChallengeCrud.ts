import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SaveChallengeRequest } from '@/lib/services';
import useAlert from '@/shared/hooks/useAlert';
import useApi from '@/shared/hooks/useApi';
import { FIND_EVENT_BY_ID } from '@/shared/hooks/useFindEventById';
import { handleClientError } from '@/shared/utils';

export const LIST_CHALLENGES = 'list_challenges';
export const ORGANIZER_CHALLENGE_RANKING = 'organizer_challenge_ranking';

export const useChallengeCrud = (eventId?: string) => {
    const queryClient = useQueryClient();
    const { client } = useApi();
    const { successAlert, errorAlert } = useAlert();

    const invalidateChallenges = () => {
        queryClient.invalidateQueries({ queryKey: [LIST_CHALLENGES, eventId] });
        queryClient.invalidateQueries({ queryKey: [ORGANIZER_CHALLENGE_RANKING, eventId] });
    };

    const listQuery = useQuery({
        queryKey: [LIST_CHALLENGES, eventId],
        queryFn: async () => (await client.challengeService.listByEvent(eventId!)).data,
        enabled: !!eventId,
    });

    const createMutation = useMutation({
        mutationFn: (dto: SaveChallengeRequest) => client.challengeService.create(eventId!, dto),
        onSuccess: () => {
            successAlert('Desafio adicionado');
            invalidateChallenges();
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, ...dto }: SaveChallengeRequest & { id: string }) =>
            client.challengeService.update(eventId!, id, dto),
        onSuccess: () => {
            successAlert('Desafio atualizado');
            invalidateChallenges();
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    const deleteMutation = useMutation({
        mutationFn: (id: string) => client.challengeService.delete(eventId!, id),
        onSuccess: () => {
            successAlert('Desafio removido');
            invalidateChallenges();
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    const updatePrizeMutation = useMutation({
        mutationFn: (prize: string | null) => client.challengeService.updatePrize(eventId!, { prize }),
        onSuccess: () => {
            successAlert('Prêmio salvo');
            queryClient.invalidateQueries({ queryKey: [FIND_EVENT_BY_ID, eventId] });
            queryClient.invalidateQueries({ queryKey: [ORGANIZER_CHALLENGE_RANKING, eventId] });
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    return { listQuery, createMutation, updateMutation, deleteMutation, updatePrizeMutation };
};

export default useChallengeCrud;
