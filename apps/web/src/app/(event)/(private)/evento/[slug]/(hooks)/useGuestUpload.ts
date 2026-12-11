import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CreateMemoryRequest } from '@/lib/services';
import { CURRENT_CHALLENGE, GUEST_CHALLENGE_RANKING, useAlert, useApi } from '@/shared/hooks';
import { useMemoryStore } from '@/shared/store/useMemory';
import { handleClientError } from '@/shared/utils';
import { INFINITE_MEMORY_QUERY_KEY } from '@/app/(painel)/(private)/painel/(pages)/eventos/(pages)/[id]/detalhes/(hooks)/useInfiniteMemoryQuery';

export const useGuestUpload = () => {
    const { client } = useApi();
    const { successAlert, errorAlert } = useAlert();
    const queryClient = useQueryClient();

    const { startUpload, completeUpload, resetMemory, setError, challenge } = useMemoryStore(state => ({
        challenge: state.challenge,
        startUpload: state.startUpload,
        completeUpload: state.completeUpload,
        resetMemory: state.resetMemory,
        setError: state.setError,
    }));

    const createMemoryMutation = useMutation({
        mutationFn: (data: CreateMemoryRequest) => client.memoryService.create(data),
        onSuccess: (_, variables) => {
            successAlert(variables.challengeId ? 'Desafio cumprido! +1 ponto' : 'Memória salva com sucesso');
            queryClient.invalidateQueries({ queryKey: [CURRENT_CHALLENGE] });
            queryClient.invalidateQueries({ queryKey: [GUEST_CHALLENGE_RANKING] });
            queryClient.invalidateQueries({ queryKey: [INFINITE_MEMORY_QUERY_KEY] });
            completeUpload();
        },
        onError: error => {
            const errorMessage = handleClientError(error);
            errorAlert(errorMessage);
            setError(errorMessage);
        },
    });

    const submit = useCallback(
        (data: { image: File; message: string }) => {
            startUpload();
            createMemoryMutation.mutate({
                message: data.message,
                image: data.image,
                ...(challenge && { challengeId: challenge.id }),
            });
        },
        [startUpload, createMemoryMutation, challenge],
    );

    return { submit, cancel: resetMemory, isPending: createMemoryMutation.isPending };
};

export default useGuestUpload;
