import { useMutation } from '@tanstack/react-query';
import { handleClientError } from '@/shared/utils';
import useAlert from './useAlert';
import useApi from './useApi';

export default function useRequestMagicLink() {
    const { client } = useApi();
    const { errorAlert } = useAlert();

    return useMutation({
        mutationFn: (email: string) => client.authService.requestMagicLink(email),
        onError: error => errorAlert(handleClientError(error)),
    });
}
