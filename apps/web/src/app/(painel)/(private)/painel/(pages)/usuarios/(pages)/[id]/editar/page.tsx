'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { SubmitHandler, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { FormFooter } from '@/shared/components/form/footer';
import { Container, LoadingScreen } from '@/shared/components/ui';
import { FormProvider } from '@/shared/components/hookForm';
import { updateUserRequestSchema, UpdateUserSchema } from '@/lib/services/user';
import useFindUserById from '@/shared/hooks/useFindUserById';
import { useUserCrud } from '@/shared/hooks/useUserCrud';
import { useAuth } from '@/shared/store/useAuth';
import { UserForm } from '../../../(components)/UserForm';

export default function EditUserPage() {
    const { id } = useParams() as { id: string };
    const currentUserId = useAuth(state => state.user?.id);
    const { updateUserMutation } = useUserCrud();
    const { data: user, isPending } = useFindUserById(id);

    const form = useForm({
        resolver: yupResolver(updateUserRequestSchema),
    });

    const onSubmit: SubmitHandler<UpdateUserSchema> = data => {
        updateUserMutation.mutate({ id, ...data });
    };

    useEffect(() => {
        if (user) {
            form.reset({ name: user.name, email: user.email, type: user.type });
        }
    }, [user, form]);

    if (isPending) {
        return <LoadingScreen />;
    }

    return (
        <>
            <PageBreadcrumb
                pageTitle="Editar Usuário"
                breadcrumbItems={[{ label: 'Usuários', href: '/painel/usuarios' }]}
            />
            <Container title="Edite os dados do usuário" className="mt-2">
                <FormProvider {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <UserForm disableType={currentUserId === id} />
                        <FormFooter isLoading={updateUserMutation.isPending} />
                    </form>
                </FormProvider>
            </Container>
        </>
    );
}
