import { useQuery } from '@tanstack/react-query';
import useApi from './useApi';

export const FIND_USER_BY_ID = 'find_user_by_id';

export default function useFindUserById(id?: string) {
    const { client } = useApi();

    const { data, error, isPending } = useQuery({
        queryFn: async () => {
            if (!id) return undefined;
            const { data } = await client.userService.findById(id);
            return data;
        },
        queryKey: [FIND_USER_BY_ID, id],
        enabled: !!id,
    });

    return { data, error, isPending };
}
