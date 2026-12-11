import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useEvent from '@/shared/context/EventContext';
import useAlert from '@/shared/hooks/useAlert';
import useApi from '@/shared/hooks/useApi';
import { handleClientError } from '@/shared/utils';

export const CURRENT_CHALLENGE = 'current_challenge';

export const useCurrentChallenge = () => {
    const queryClient = useQueryClient();
    const { client } = useApi();
    const { event, guestId } = useEvent();
    const { errorAlert } = useAlert();

    const currentQuery = useQuery({
        queryKey: [CURRENT_CHALLENGE, guestId],
        queryFn: async () => (await client.challengeService.findCurrent()).data,
        enabled: !!event?.challengesEnabled && !!guestId,
    });

    const skipMutation = useMutation({
        mutationFn: (id: string) => client.challengeService.skip(id),
        onSuccess: ({ data }) => queryClient.setQueryData([CURRENT_CHALLENGE, guestId], data),
        onError: error => errorAlert(handleClientError(error)),
    });

    return { currentQuery, skipMutation };
};

export default useCurrentChallenge;
