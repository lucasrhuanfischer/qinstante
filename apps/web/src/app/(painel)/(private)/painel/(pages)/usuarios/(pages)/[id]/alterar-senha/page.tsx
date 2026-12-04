'use client';

import { useParams } from 'next/navigation';
import { SubmitHandler, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { FormFooter } from '@/shared/components/form/footer';
import { Container, LoadingScreen } from '@/shared/components/ui';
import { FormProvider } from '@/shared/components/hookForm';
import { updateUserPasswordRequestSchema, UpdateUserPasswordSchema } from '@/lib/services/user';
import useFindUserById from '@/shared/hooks/useFindUserById';
import { useUserCrud } from '@/shared/hooks/useUserCrud';
import { UserPasswordForm } from '../../../(components)/UserPasswordForm';

export default function ChangeUserPasswordPage() {
    const { id } = useParams() as { id: string };
    const { updateUserPasswordMutation } = useUserCrud();
    const { data: user, isPending } = useFindUserById(id);

    const form = useForm({
        resolver: yupResolver(updateUserPasswordRequestSchema),
        defaultValues: { password: '', confirmPassword: '' },
    });

    const onSubmit: SubmitHandler<UpdateUserPasswordSchema> = ({ password }) => {
        updateUserPasswordMutation.mutate({ id, password });
    };

    if (isPending) {
        return <LoadingScreen />;
    }

    return (
        <>
            <PageBreadcrumb
                pageTitle="Alterar Senha"
                breadcrumbItems={[{ label: 'Usuários', href: '/painel/usuarios' }]}
            />
            <Container
                title={user ? `Defina a nova senha de ${user.name}` : 'Defina a nova senha'}
                desc="O usuário passa a entrar com a nova senha. Avise-o por um canal seguro."
                className="mt-2"
            >
                <FormProvider {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)}>
                        <UserPasswordForm />
                        <FormFooter isLoading={updateUserPasswordMutation.isPending} />
                    </form>
                </FormProvider>
            </Container>
        </>
    );
}
