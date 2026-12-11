/* eslint-disable react-hooks/exhaustive-deps */
import { useMutation } from '@tanstack/react-query';
import useAlert from '../hooks/useAlert';
import { getTokenPayload, isTokenExpired } from '../utils';
import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { EventDTO } from '../types/dtos';
import { LoadingScreen } from '../components/ui';
import { getCookie, setCookie } from '../utils/helpers/cookies';
import { SignInByTokenResponse } from '@/lib/services';
import { EventTokenDTO, EventTokenPayload } from '../types/dtos/user/auth';
import { usePathname } from 'next/navigation';
import useApi from '../hooks/useApi';
import EventRedirect from '../components/common/eventRedirect';
import { isAfter, startOfDay } from 'date-fns';
import { useRedirect } from '../hooks';

interface EventContextData {
    isEventAuthenticated: boolean;
    authenticating: boolean;
    event?: EventDTO;
    isFinished: boolean;
    guestId?: string;
    applyEventToken: (token: EventTokenDTO) => void;
}

const EventContext = createContext({} as EventContextData);

const getTokenFromCookies = () => {
    const eventToken = getCookie('eventToken');
    return { eventToken };
};

export const EventProvider = ({ children }: { children: React.ReactNode }) => {
    const [event, setEvent] = useState<EventDTO | undefined>(undefined);
    const [isClient, setIsClient] = useState(false);
    const [isAuthenticating, setIsAuthenticating] = useState(true);
    const [guestId, setGuestId] = useState<string | undefined>(undefined);
    const { client } = useApi();
    const { redirect } = useRedirect();

    const { warningAlert } = useAlert();
    const pathname = usePathname();

    const isFinished = useMemo(() => {
        const startOfDayDate = startOfDay(new Date());
        return event?.endAt && isAfter(startOfDayDate, event?.endAt);
    }, [event]);

    const applyEventToken = useCallback((token: EventTokenDTO) => {
        setCookie('eventToken', token.accessToken, token.expiresIn);
        setGuestId(getTokenPayload<EventTokenPayload>(token.accessToken)?.guestId);
    }, []);

    const signInByTokenMutation = useMutation({
        mutationFn: (token: string) => client.authService.signInByToken(token),
        onSuccess: ({ data: eventData, meta }: SignInByTokenResponse) => {
            applyEventToken(meta.token);
            setEvent(eventData);
        },
        onSettled: () => {
            setIsAuthenticating(false);
        },
    });

    const findEventByIdMutation = useMutation({
        mutationFn: (id: string) => client.eventService.findByIdForGuest(id),
        onSuccess: ({ data }) => {
            setEvent(data);
        },
        onSettled: () => {
            setIsAuthenticating(false);
        },
    });

    const handleFailedAuthentication = useCallback(() => {
        setEvent(undefined);
        setIsAuthenticating(false);
        warningAlert('Não foi possível acessar o evento');
    }, []);

    // const revalidateAuthentication = useCallback(async () => {
    //     if (!isClient) return;

    //     const { eventToken: cookieEventToken } = getTokenFromCookies();
    //     const tokenPayload = getTokenPayload<EventTokenPayload>(cookieEventToken);

    //     if (!cookieEventToken || !tokenPayload) {
    //         setEvent(undefined);
    //         handleFailedAuthentication();
    //         return;
    //     }

    //     try {
    //         await findEventByIdMutation.mutateAsync(tokenPayload.sub, {
    //             onSuccess: ({ data }) => setEvent(data),
    //             onError: handleFailedAuthentication,
    //         });
    //     } catch {
    //         handleFailedAuthentication();
    //     }
    // }, [isClient, findEventByIdMutation, handleFailedAuthentication]);

    useEffect(() => {
        if (!isClient) return;

        const { eventToken: cookieEventToken } = getTokenFromCookies();
        const {
            sub,
            tokenId,
            guestId: cookieGuestId,
        } = getTokenPayload<EventTokenPayload>(cookieEventToken) || {};

        setGuestId(cookieGuestId);

        const url = new URLSearchParams(window.location.search);
        const tokenByParams = url.get('t');
        const keepsGuestIdentity = Boolean(
            tokenByParams && cookieGuestId && tokenId === tokenByParams && !isTokenExpired(cookieEventToken),
        );

        (async () => {
            if (tokenByParams && !keepsGuestIdentity) {
                await signInByTokenMutation.mutateAsync(tokenByParams, {
                    onSuccess: ({ data }) => {
                        setEvent(data);
                        window.history.replaceState({}, '', pathname.replace(tokenByParams, ''));
                    },
                    onError: handleFailedAuthentication,
                });
                return;
            }

            if (keepsGuestIdentity) {
                window.history.replaceState({}, '', pathname);
            }

            if (cookieEventToken && sub) {
                await findEventByIdMutation.mutateAsync(sub, {
                    onSuccess: ({ data }) => setEvent(data),
                    onError: handleFailedAuthentication,
                });
                return;
            }

            handleFailedAuthentication();
        })();
    }, [isClient]);

    useEffect(() => {
        setIsClient(true);
    }, []);

    useEffect(() => {
        if (event && !isAuthenticating) {
            const startOfDayDate = startOfDay(new Date());
            if (event?.endAt && isAfter(startOfDayDate, event?.endAt) && !pathname.includes('/fotos')) {
                redirect(`/evento/${event?.slug}/fotos`);
            }
        }
    }, [event]);

    // Listener para detectar quando o usuário volta para a aba
    // useEffect(() => {
    //     if (!isClient) return;

    //     const handleVisibilityChange = () => {
    //         if (!document.hidden) {
    //             revalidateAuthentication();
    //         }
    //     };

    //     const handleFocus = () => {
    //         revalidateAuthentication();
    //     };

    //     document.addEventListener('visibilitychange', handleVisibilityChange);
    //     window.addEventListener('focus', handleFocus);

    //     return () => {
    //         document.removeEventListener('visibilitychange', handleVisibilityChange);
    //         window.removeEventListener('focus', handleFocus);
    //     };
    // }, [isClient, revalidateAuthentication]);

    return (
        <EventContext.Provider
            value={{
                isEventAuthenticated: Boolean(event),
                authenticating: isAuthenticating,
                event,
                isFinished: isFinished ?? true,
                guestId,
                applyEventToken,
            }}
        >
            {!isClient || isAuthenticating ? <LoadingScreen /> : event ? children : <EventRedirect />}
        </EventContext.Provider>
    );
};

export default function useEvent() {
    const context = useContext(EventContext);

    if (!context) {
        throw new Error('useEvent must be used within an EventProvider');
    }

    return context;
}
