'use client';

import { useState } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormContainer, FormProvider } from '@/shared/components/form';
import { HookFormInput } from '@/shared/components/hookForm';
import { Box, Button, Title } from '@/shared/components/ui';
import { requestMagicLinkSchema, RequestMagicLinkSchema } from '@/lib/services/auth/schema';
import useRequestMagicLink from '@/shared/hooks/useRequestMagicLink';
import { cn } from '@/shared/utils';

// O fundo da tela no tema escuro é um dourado médio, onde nenhum texto claro chega a 4.5:1;
// o texto ganha uma superfície própria para manter o contraste nos dois temas.
const NOTICE_CLASS_NAME =
    'rounded-lg bg-white px-4 py-3 text-sm text-gray-700 dark:bg-matte-black dark:text-gray-300';

interface MagicLinkRequestFormProps {
    onUsePassword: () => void;
}

export function MagicLinkRequestForm({ onUsePassword }: MagicLinkRequestFormProps) {
    const form = useForm<RequestMagicLinkSchema>({ resolver: yupResolver(requestMagicLinkSchema) });
    const requestMagicLink = useRequestMagicLink();
    const [sentTo, setSentTo] = useState<string | null>(null);

    const onSubmit: SubmitHandler<RequestMagicLinkSchema> = ({ email }) => {
        requestMagicLink.mutate(email, { onSuccess: () => setSentTo(email) });
    };

    return (
        <div className="w-full max-w-md">
            <Title className="text-2xl font-bold text-matte-black dark:text-snow-white font-nanum-brush">
                Qinstante
            </Title>

            {sentTo ? (
                <Box type="secondary" className="max-w-md gap-4">
                    <p className={NOTICE_CLASS_NAME}>
                        Se existir uma conta com <span className="font-semibold">{sentTo}</span>, enviamos um
                        link de acesso. Ele vale por 30 minutos e funciona uma vez. Confira também a caixa de
                        spam.
                    </p>
                    <Button
                        type="primary"
                        className="py-6 text-lg w-full rounded-xl"
                        onClick={() => requestMagicLink.mutate(sentTo)}
                        loading={requestMagicLink.isPending}
                        disabled={requestMagicLink.isPending}
                    >
                        Enviar de novo
                    </Button>
                    <Button type="secondary" className="py-6 text-lg w-full rounded-xl" onClick={onUsePassword}>
                        Entrar com senha
                    </Button>
                </Box>
            ) : (
                <FormProvider {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
                        <Box type="secondary" className="max-w-md gap-1">
                            <p className={cn(NOTICE_CLASS_NAME, 'mb-2')}>
                                Informe o e-mail da sua conta e enviaremos um link para você entrar sem senha.
                            </p>
                            <FormContainer columns={1}>
                                <HookFormInput name="email" label="E-mail" type="email" required />
                            </FormContainer>
                        </Box>

                        <Box type="secondary" className="max-w-md gap-2 mt-4 items-center justify-center">
                            <Button
                                type="primary"
                                htmlType="submit"
                                className="py-6 text-lg w-full rounded-xl"
                                loading={requestMagicLink.isPending}
                                disabled={requestMagicLink.isPending}
                            >
                                Enviar link de acesso
                            </Button>
                            <Button
                                type="secondary"
                                className="py-6 text-lg w-full rounded-xl"
                                onClick={onUsePassword}
                            >
                                Entrar com senha
                            </Button>
                        </Box>
                    </form>
                </FormProvider>
            )}
        </div>
    );
}
