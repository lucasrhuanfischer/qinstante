import { useQuery } from '@tanstack/react-query';
import useApi from './useApi';

export const SIGN_UP_PASSWORDLESS_STATUS = 'sign_up_passwordless_status';

export default function useSignUpPasswordlessStatus() {
    const { client } = useApi();

    return useQuery({
        queryKey: [SIGN_UP_PASSWORDLESS_STATUS],
        queryFn: async () => {
            const { data } = await client.authService.getSignUpPasswordlessStatus();
            return data.enabled;
        },
        staleTime: 5 * 60 * 1000,
    });
}
