'use client';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { FormFooter } from '@/shared/components/form/footer';
import { Container, LoadingScreen } from '@/shared/components/ui';
import { FormProvider } from '@/shared/components/hookForm';
import { SubmitHandler, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { couponRequestSchema, CouponSchema } from '@/lib/services/coupon';
import { useCouponCrud, useFindCouponById } from '@/shared/hooks/useCouponCrud';
import { CouponForm } from '../../../(components)/CouponForm';
import { toCouponRequest } from '../../../(utils)/toCouponRequest';

export default function EditCouponPage() {
    const { id } = useParams() as { id: string };
    const { updateCouponMutation } = useCouponCrud();
    const { data: coupon, isPending } = useFindCouponById(id);

    const form = useForm({ resolver: yupResolver(couponRequestSchema) });

    const onSubmit: SubmitHandler<CouponSchema> = data => {
        updateCouponMutation.mutate({ id, ...toCouponRequest(data) });
    };

    useEffect(() => {
        if (coupon) {
            form.reset({
                code: coupon.code,
                discountAmount: coupon.discountAmount / 100,
                expiresAt: coupon.expiresAt ?? null,
                maxUses: coupon.maxUses ?? null,
                allowMultipleUsesPerUser: coupon.allowMultipleUsesPerUser,
                enabled: coupon.enabled,
            });
        }
    }, [coupon, form]);

    if (isPending) {
        return <LoadingScreen />;
    }

    return (
        <>
            <PageBreadcrumb
                pageTitle="Editar Cupom"
                breadcrumbItems={[{ label: 'Cupons', href: '/painel/cupons' }]}
            />
            <Container title={`Usado em ${coupon?.usesCount ?? 0} evento(s)`} className="mt-2">
                <FormProvider {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <CouponForm isEditing />
                        <FormFooter isLoading={updateCouponMutation.isPending} />
                    </form>
                </FormProvider>
            </Container>
        </>
    );
}
