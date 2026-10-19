'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoadingScreen } from '@/shared/components/ui';
import { useApi } from '@/shared/hooks';
import { useAuth } from '@/shared/store/useAuth';
import { setCookie } from '@/shared/utils/helpers/cookies';
import { handleClientError } from '@/shared/utils';

/**
 * Re-entrada por magic link: lê ?token=, troca por uma sessão, grava cookies e vai pro painel.
 * Rota pública (registrada em publicRoutes do proxy) para o token ser validado antes do guard.
 */
export default function MagicLinkPage() {
    const router = useRouter();
    const { client } = useApi();
    const setUser = useAuth(state => state.setUser);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const token = new URLSearchParams(window.location.search).get('token');

        if (!token) {
            router.replace('/entrar');
            return;
        }

        let active = true;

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

                if (active) {
                    // Navegação completa para o painel bootar com a sessão.
                    window.location.href = '/painel';
                }
            } catch (err) {
                if (active) setError(handleClientError(err));
            }
        })();

        return () => {
            active = false;
        };
    }, [client, router, setUser]);

    if (error) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="text-sm text-gray-600 dark:text-gray-400">{error}</p>
                <a href="/entrar" className="font-semibold text-soft-gold dark:text-soft-gold-dark">
                    Voltar para o login
                </a>
            </div>
        );
    }

    return <LoadingScreen description="Validando seu acesso..." />;
}
