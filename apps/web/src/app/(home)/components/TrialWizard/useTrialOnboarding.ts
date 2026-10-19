'use client';

import { useCallback, useState } from 'react';
import { useApi, useAlert } from '@/shared/hooks';
import { useAuth } from '@/shared/store/useAuth';
import { handleClientError } from '@/shared/utils';
import { EventDTO } from '@/shared/types/dtos';
import { TrialPayload } from './types';

type OnboardingStatus = 'idle' | 'loading' | 'success' | 'error';

const GENERIC_ERROR = 'Não foi possível criar seu evento agora. Verifique sua conexão e tente novamente.';

/**
 * Orquestra a criação passwordless + evento trial a partir da home.
 * Não usa useEventCrud de propósito (a mutation dele força um redirect).
 */
export function useTrialOnboarding() {
    const { client } = useApi();
    const signUpPasswordless = useAuth(state => state.signUpPasswordless);
    const { successAlert } = useAlert();

    const [status, setStatus] = useState<OnboardingStatus>('idle');
    const [createdEvent, setCreatedEvent] = useState<EventDTO | null>(null);
    const [error, setError] = useState<string | null>(null);

    const start = useCallback(
        async (payload: TrialPayload): Promise<EventDTO | null> => {
            setStatus('loading');
            setError(null);

            try {
                // 1) cria a conta passwordless e estabelece a sessão (cookies + store).
                await signUpPasswordless({ email: payload.email });

                // 2) com a sessão ativa, cria o evento trial. O slug é deduplicado no backend.
                const slug = payload.eventName.trim().toLowerCase().replace(/\s+/g, '-');
                const { data: event } = await client.eventService.create({
                    name: payload.eventName,
                    slug,
                    startAt: payload.dates[0],
                    endAt: payload.dates[1],
                    isTrial: true,
                    ...(payload.image ? { image: payload.image } : {}),
                });

                setCreatedEvent(event);
                setStatus('success');
                return event;
            } catch (err) {
                // O passo de ERRO do wizard é a única superfície (sem toast duplicado).
                // Mensagem amigável genérica para erros transitórios/de rede.
                const message = handleClientError(err) || GENERIC_ERROR;
                setError(message);
                setStatus('error');
                return null;
            }
        },
        [client, signUpPasswordless],
    );

    /** Reenvia um magic link (caso o e-mail já tenha conta / re-entrada). */
    const requestMagicLink = useCallback(
        async (email: string): Promise<boolean> => {
            try {
                await client.authService.requestMagicLink(email);
                successAlert('Enviamos um link de acesso para o seu e-mail.');
                return true;
            } catch (err) {
                setError(handleClientError(err) || GENERIC_ERROR);
                return false;
            }
        },
        [client, successAlert],
    );

    return { start, requestMagicLink, status, createdEvent, error };
}
