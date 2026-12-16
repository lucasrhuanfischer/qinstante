'use client';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { FormFooter } from '@/shared/components/form/footer';
import { Container } from '@/shared/components/ui';
import { FormProvider } from '@/shared/components/hookForm';
import { SubmitHandler, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { couponRequestSchema, CouponSchema } from '@/lib/services/coupon';
import { useCouponCrud } from '@/shared/hooks/useCouponCrud';
import { CouponForm } from '../../(components)/CouponForm';
import { toCouponRequest } from '../../(utils)/toCouponRequest';

export default function CreateCouponPage() {
    const { createCouponMutation } = useCouponCrud();

    const form = useForm({
        resolver: yupResolver(couponRequestSchema),
        defaultValues: { enabled: true, allowMultipleUsesPerUser: false },
    });

    const onSubmit: SubmitHandler<CouponSchema> = data => {
        createCouponMutation.mutate({ code: data.code.trim().toUpperCase(), ...toCouponRequest(data) });
    };

    return (
        <>
            <PageBreadcrumb
                pageTitle="Cadastrar Cupom"
                breadcrumbItems={[{ label: 'Cupons', href: '/painel/cupons' }]}
            />
            <Container title="Defina o desconto e as regras do cupom" className="mt-2">
                <FormProvider {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <CouponForm />
                        <FormFooter isLoading={createCouponMutation.isPending} />
                    </form>
                </FormProvider>
            </Container>
        </>
    );
}
