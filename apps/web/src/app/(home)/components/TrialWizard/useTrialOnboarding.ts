'use client';

import { useCallback, useState } from 'react';
import { useApi } from '@/shared/hooks';
import { useAuth } from '@/shared/store/useAuth';
import useMemory from '@/shared/store/useMemory';
import { handleClientError, slugify } from '@/shared/utils';
import FormattedError from '@/shared/utils/helpers/formattedError';
import { EventDTO } from '@/shared/types/dtos';
import { TrialPayload } from './types';

const GENERIC_ERROR = 'Não foi possível criar seu evento agora. Verifique sua conexão e tente novamente.';

/**
 * Orquestra a criação passwordless + evento trial a partir da home.
 * Não usa useEventCrud de propósito (a mutation dele força um redirect).
 */
export function useTrialOnboarding() {
    const { client } = useApi();
    const signUpPasswordless = useAuth(state => state.signUpPasswordless);
    const isAccountCreated = useAuth(state => state.isAuthenticated);

    const [createdEvent, setCreatedEvent] = useState<EventDTO | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [errorCode, setErrorCode] = useState<string | null>(null);

    const start = useCallback(
        async (payload: TrialPayload): Promise<EventDTO | null> => {
            setError(null);
            setErrorCode(null);

            try {
                // Numa nova tentativa a conta já existe; cadastrar de novo devolveria 409.
                if (!useAuth.getState().isAuthenticated) {
                    await signUpPasswordless({ email: payload.email });
                }

                const image = payload.image
                    ? await useMemory.getState().compressImage(payload.image)
                    : undefined;

                const { data: event } = await client.eventService.create({
                    name: payload.eventName,
                    slug: slugify(payload.eventName),
                    startAt: payload.dates[0],
                    endAt: payload.dates[1],
                    isTrial: true,
                    ...(image ? { image } : {}),
                });

                setCreatedEvent(event);
                return event;
            } catch (err) {
                const isNetworkError = err instanceof FormattedError && err.isNetworkError;

                setError(isNetworkError ? GENERIC_ERROR : handleClientError(err) || GENERIC_ERROR);
                setErrorCode(err instanceof FormattedError ? (err.code ?? null) : null);
                return null;
            }
        },
        [client, signUpPasswordless],
    );

    return { start, createdEvent, error, errorCode, isAccountCreated };
}
