import { ListPaginatedUserRequest, UpdateUserPasswordRequest, UpdateUserRequest } from '@/lib/services/user';
import useAlert from '@/shared/hooks/useAlert';
import useApi from '@/shared/hooks/useApi';
import usePagination from '@/shared/hooks/usePagination';
import { handleClientError } from '@/shared/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { FIND_USER_BY_ID } from './useFindUserById';

const LIST_USERS_PAGINATED_QUERY_KEY = 'users_paginated_query_key';

export const useUserCrud = () => {
    const queryClient = useQueryClient();
    const router = useRouter();
    const { client } = useApi();
    const { successAlert, errorAlert } = useAlert();
    const { currentPage, currentTerm, currentLimit } = usePagination();

    const invalidateUserQueries = () => {
        queryClient.invalidateQueries({ queryKey: [LIST_USERS_PAGINATED_QUERY_KEY] });
        queryClient.invalidateQueries({ queryKey: [FIND_USER_BY_ID] });
    };

    const updateUserMutation = useMutation({
        mutationFn: (data: UpdateUserRequest) => client.userService.update(data),
        onSuccess: () => {
            successAlert('Usuário atualizado com sucesso');
            invalidateUserQueries();
            router.push('/painel/usuarios');
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    const updateUserPasswordMutation = useMutation({
        mutationFn: (data: UpdateUserPasswordRequest) => client.userService.updatePassword(data),
        onSuccess: () => {
            successAlert('Senha alterada com sucesso');
            router.push('/painel/usuarios');
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    const deleteUserMutation = useMutation({
        mutationFn: (id: string) => client.userService.delete(id),
        onSuccess: () => {
            successAlert('Usuário excluído com sucesso');
            invalidateUserQueries();
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    const useListPaginatedUser = (dto: ListPaginatedUserRequest = {}) =>
        useQuery({
            queryKey: [LIST_USERS_PAGINATED_QUERY_KEY, currentPage, currentLimit, currentTerm, dto],
            queryFn: () =>
                client.userService.listPaginated({
                    page: currentPage,
                    limit: currentLimit,
                    term: currentTerm,
                    ...dto,
                }),
            placeholderData: previousData => previousData,
        });

    return { useListPaginatedUser, updateUserMutation, updateUserPasswordMutation, deleteUserMutation };
};
