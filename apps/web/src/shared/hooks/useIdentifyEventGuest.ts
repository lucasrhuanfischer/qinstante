import { useMutation } from '@tanstack/react-query';
import { IdentifyEventGuestRequest, IdentifyEventGuestResponse } from '@/lib/services';
import useEvent from '@/shared/context/EventContext';
import useAlert from '@/shared/hooks/useAlert';
import useApi from '@/shared/hooks/useApi';
import { handleClientError } from '@/shared/utils';

const firstName = (name: string) => name.trim().split(/\s+/)[0];

export const useIdentifyEventGuest = () => {
    const { client } = useApi();
    const { applyEventToken } = useEvent();
    const { successAlert, errorAlert } = useAlert();

    return useMutation({
        mutationFn: (dto: IdentifyEventGuestRequest) => client.eventGuestService.identify(dto),
        onSuccess: ({ data, meta }: IdentifyEventGuestResponse) => {
            applyEventToken(meta.token);
            successAlert(
                meta.returning
                    ? `Que bom te ver de novo, ${firstName(data.name)}!`
                    : `Pronto, ${firstName(data.name)}! Você está participando.`,
            );
        },
        onError: error => errorAlert(handleClientError(error)),
    });
};

export default useIdentifyEventGuest;
