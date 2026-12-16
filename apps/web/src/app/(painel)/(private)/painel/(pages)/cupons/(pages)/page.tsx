'use client';

import { useRouter } from 'next/navigation';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { AddButton, Container, PaginationTable, createColumn } from '@/shared/components/ui';
import { ActionsMenu } from '@/shared/components/ui/actionMenu';
import { Box } from '@/shared/components/ui/box';
import { Switch } from '@/shared/components/form';
import { formatDateTime, formatPrice } from '@/shared/utils/helpers';
import { useCouponCrud } from '@/shared/hooks/useCouponCrud';
import { CouponDTO } from '@/shared/types/dtos/billing/coupon';

export default function CouponsPage() {
    const router = useRouter();

    const { useListPaginatedCoupon, toggleStatusCouponMutation } = useCouponCrud();

    const { data, isLoading } = useListPaginatedCoupon();

    const { data: coupons, meta } = data || {};

    const columns = [
        createColumn<CouponDTO, 'code'>({
            title: 'Código',
            key: 'code',
            render: code => <span className="font-mono font-semibold">{code}</span>,
        }),
        createColumn<CouponDTO, 'discountAmount'>({
            title: 'Desconto',
            key: 'discountAmount',
            render: discountAmount => formatPrice(discountAmount / 100),
        }),
        createColumn<CouponDTO, 'expiresAt'>({
            title: 'Válido até',
            key: 'expiresAt',
            render: expiresAt => (expiresAt ? formatDateTime(expiresAt) : 'Sem validade'),
        }),
        createColumn<CouponDTO, 'usesCount'>({
            title: 'Usos',
            key: 'usesCount',
            render: (usesCount, coupon) => `${usesCount ?? 0}${coupon.maxUses ? ` / ${coupon.maxUses}` : ''}`,
        }),
        createColumn<CouponDTO, 'allowMultipleUsesPerUser'>({
            title: 'Por organizador',
            key: 'allowMultipleUsesPerUser',
            render: allowMultiple => (allowMultiple ? 'Vários usos' : 'Uso único'),
        }),
        createColumn<CouponDTO, 'enabled'>({
            title: 'Ativo',
            key: 'enabled',
            align: 'center',
            render: (_, coupon) => (
                <div className="flex justify-center">
                    <Switch
                        checked={!!coupon.enabled}
                        onChange={() =>
                            toggleStatusCouponMutation.mutate({ id: coupon.id, status: !coupon.enabled })
                        }
                        disabled={toggleStatusCouponMutation.isPending}
                    />
                </div>
            ),
        }),
        {
            title: 'Ações',
            key: 'actions',
            width: 100,
            align: 'center',
            render: (_: unknown, coupon: CouponDTO) => (
                <ActionsMenu onEdit={() => router.push(`/painel/cupons/${coupon.id}/editar`)} />
            ),
        },
    ];

    return (
        <Box className="bg-snow-white dark:bg-matte-black-contrast">
            <PageBreadcrumb
                pageTitle="Cupons"
                sideElement={
                    <AddButton onClick={() => router.push('/painel/cupons/cadastrar')}>Novo cupom</AddButton>
                }
            />
            <Container>
                <Box className="w-full">
                    <PaginationTable
                        bordered
                        data={coupons}
                        meta={meta}
                        columns={columns}
                        isLoading={isLoading}
                    />
                </Box>
            </Container>
        </Box>
    );
}
