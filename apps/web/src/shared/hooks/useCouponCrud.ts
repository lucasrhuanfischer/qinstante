import client from '@/lib/clients/client';
import { CreateCouponRequest, UpdateCouponRequest } from '@/lib/services/coupon';
import useAlert from '@/shared/hooks/useAlert';
import usePagination from '@/shared/hooks/usePagination';
import { handleClientError } from '@/shared/utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { PaginationRequest, ToggleStatusParams } from '../types/utils';

const LIST_COUPONS_PAGINATED_QUERY_KEY = 'coupons_paginated_query_key';
export const FIND_COUPON_BY_ID = 'find_coupon_by_id';

export const useCouponCrud = () => {
    const router = useRouter();
    const { successAlert, errorAlert } = useAlert();
    const { currentPage, currentTerm, currentLimit } = usePagination();
    const queryClient = useQueryClient();

    const onSaved = (message: string) => {
        successAlert(message);
        queryClient.invalidateQueries({ queryKey: [LIST_COUPONS_PAGINATED_QUERY_KEY] });
        queryClient.invalidateQueries({ queryKey: [FIND_COUPON_BY_ID] });
        router.push('/painel/cupons');
    };

    const createCouponMutation = useMutation({
        mutationFn: (data: CreateCouponRequest) => client.couponService.create(data),
        onSuccess: () => onSaved('Cupom criado com sucesso'),
        onError: error => errorAlert(handleClientError(error)),
    });

    const updateCouponMutation = useMutation({
        mutationFn: (data: UpdateCouponRequest) => client.couponService.update(data),
        onSuccess: () => onSaved('Cupom atualizado com sucesso'),
        onError: error => errorAlert(handleClientError(error)),
    });

    const toggleStatusCouponMutation = useMutation({
        mutationFn: (dto: ToggleStatusParams) =>
            client.couponService.update({ id: dto.id, enabled: dto.status }),
        onSuccess: () => {
            successAlert('Status do cupom atualizado com sucesso');
            queryClient.invalidateQueries({ queryKey: [LIST_COUPONS_PAGINATED_QUERY_KEY] });
        },
        onError: error => errorAlert(handleClientError(error)),
    });

    const useListPaginatedCoupon = (dto: PaginationRequest = {}) =>
        useQuery({
            queryKey: [LIST_COUPONS_PAGINATED_QUERY_KEY, currentPage, currentLimit, currentTerm, dto],
            queryFn: () =>
                client.couponService.listPaginated({
                    page: currentPage,
                    limit: currentLimit,
                    term: currentTerm,
                    ...dto,
                }),
            placeholderData: previousData => previousData,
            refetchOnWindowFocus: true,
        });

    return { useListPaginatedCoupon, createCouponMutation, updateCouponMutation, toggleStatusCouponMutation };
};

export function useFindCouponById(id?: string) {
    const { data, error, isPending } = useQuery({
        queryFn: async () => {
            if (!id) return undefined;
            const { data } = await client.couponService.findById(id);
            return data;
        },
        queryKey: [FIND_COUPON_BY_ID, id],
        enabled: !!id,
    });

    return { data, error, isPending };
}
