'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingScreen } from '@/shared/components/ui';
import { useApi } from '@/shared/hooks';
import { useAuth } from '@/shared/store/useAuth';
import { setCookie } from '@/shared/utils/helpers/cookies';
import { handleClientError } from '@/shared/utils';
import FormattedError from '@/shared/utils/helpers/formattedError';
import { API_ERROR_CODES } from '@/shared/consts/apiErrorCodes';

const MAGIC_LINK_ERRORS: Record<string, string> = {
    [API_ERROR_CODES.MAGIC_LINK_EXPIRED]: 'Este link de acesso expirou. Cada link vale por 30 minutos.',
    [API_ERROR_CODES.MAGIC_LINK_INVALID]:
        'Este link de acesso é inválido ou já foi usado. Cada link funciona uma vez.',
};

/**
 * Re-entrada por magic link: lê ?token=, troca por uma sessão, grava cookies e vai pro painel.
 * Rota pública (registrada em publicRoutes do proxy) para o token ser validado antes do guard.
 */
export default function MagicLinkPage() {
    const router = useRouter();
    const { client } = useApi();
    const setUser = useAuth(state => state.setUser);
    const [error, setError] = useState<string | null>(null);
    // O token é de uso único: no Strict Mode o efeito roda duas vezes e a segunda troca falharia.
    const startedRef = useRef(false);

    useEffect(() => {
        if (startedRef.current) return;
        startedRef.current = true;

        const token = new URLSearchParams(window.location.search).get('token');

        if (!token) {
            router.replace('/entrar');
            return;
        }

        (async () => {
            try {
                const { data: user, meta } = await client.authService.verifyMagicLink(token);
                const { tokens } = meta;

                setCookie('accessToken', tokens.accessToken, tokens.expiresIn);
                if (tokens.refreshToken) {
                    setCookie('refreshToken', tokens.refreshToken, tokens.expiresIn);
                    localStorage.setItem('stripe_refresh_token', tokens.refreshToken);
                }

                setUser(user);

                // Navegação completa para o painel bootar com a sessão.
                window.location.href = '/painel';
            } catch (err) {
                const code = err instanceof FormattedError ? err.code : undefined;
                setError((code && MAGIC_LINK_ERRORS[code]) || handleClientError(err));
            }
        })();
    }, [client, router, setUser]);

    if (error) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400">{error}</p>
                <a href="/entrar?acesso=link" className="font-semibold text-soft-gold dark:text-soft-gold-dark">
                    Pedir um novo link
                </a>
            </div>
        );
    }

    return <LoadingScreen description="Validando seu acesso..." />;
}
