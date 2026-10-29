'use client';

import { Button } from '@/shared/components/ui';
import { API_ERROR_CODES } from '@/shared/consts/apiErrorCodes';
import useRequestMagicLink from '@/shared/hooks/useRequestMagicLink';

interface ErrorStepProps {
    email: string;
    error: string | null;
    errorCode: string | null;
    onRetry: () => void;
    onChangeEmail: () => void;
}

const goTo = (path: string) => {
    window.location.href = path;
};

export function ErrorStep({ email, error, errorCode, onRetry, onChangeEmail }: ErrorStepProps) {
    const requestMagicLink = useRequestMagicLink();

    const requestLinkButton = (type: 'primary' | 'secondary') => (
        <Button
            type={type}
            onClick={() => requestMagicLink.mutate(email)}
            loading={requestMagicLink.isPending}
            disabled={requestMagicLink.isPending}
            className="w-full"
        >
            Receber link de acesso por e-mail
        </Button>
    );

    if (requestMagicLink.isSuccess) {
        return (
            <p className="text-sm text-gray-600 dark:text-gray-400">
                Se existir uma conta com <span className="font-semibold">{email}</span>, enviamos um link de
                acesso. Ele vale por 30 minutos e funciona uma vez. Confira também a caixa de spam.
            </p>
        );
    }

    if (errorCode === API_ERROR_CODES.EMAIL_ALREADY_EXISTS) {
        return (
            <div className="flex flex-col gap-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Já existe uma conta com este e-mail. Peça um link de acesso para entrar.
                </p>
                <div className="flex flex-col gap-2">
                    {requestLinkButton('primary')}
                    <Button type="secondary" onClick={onChangeEmail} className="w-full">
                        Usar outro e-mail
                    </Button>
                </div>
            </div>
        );
    }

    if (errorCode === API_ERROR_CODES.TRIAL_WEEKLY_LIMIT_REACHED) {
        return (
            <div className="flex flex-col gap-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Você já tem um evento de teste criado nesta semana.
                </p>
                <Button type="primary" onClick={() => goTo('/painel/eventos')} className="w-full">
                    Ir para o painel
                </Button>
            </div>
        );
    }

    if (errorCode === API_ERROR_CODES.PASSWORDLESS_SIGNUP_DISABLED) {
        return (
            <div className="flex flex-col gap-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    O teste grátis está indisponível agora.
                </p>
                <Button type="primary" onClick={() => goTo('/entrar')} className="w-full">
                    Entrar
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">{error}</p>
            <div className="flex flex-col gap-2">
                <Button type="primary" onClick={onRetry} className="w-full">
                    Tentar novamente
                </Button>
                {requestLinkButton('secondary')}
            </div>
        </div>
    );
}
