'use client';

import { useCallback, useEffect } from 'react';
import client from '@/lib/clients/client';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { UserTypeEnum } from '@/shared/types/dtos';
import { UserTokenPayload } from '@/shared/types/dtos/user/auth';
import { getCookie } from '@/shared/utils/helpers/cookies';
import { getTokenPayload } from '@/shared/utils/helpers/token';

const SESSION_ID_KEY = 'qi_session_id';
const TRACKED_KEY = 'qi_tracked';
const BOT_USER_AGENT = /bot|crawl|spider|slurp|lighthouse|facebookexternalhit/i;

function getSessionId() {
    const storedId = sessionStorage.getItem(SESSION_ID_KEY);
    if (storedId) return storedId;

    const newId = crypto.randomUUID();
    sessionStorage.setItem(SESSION_ID_KEY, newId);
    return newId;
}

function markAsTracked(key: string) {
    const trackedKeys: string[] = JSON.parse(sessionStorage.getItem(TRACKED_KEY) ?? '[]');
    if (trackedKeys.includes(key)) return false;

    sessionStorage.setItem(TRACKED_KEY, JSON.stringify([...trackedKeys, key]));
    return true;
}

function shouldIgnoreVisitor() {
    const isAdmin = getTokenPayload<UserTokenPayload>(getCookie('accessToken'))?.role === UserTypeEnum.ADMIN;
    return isAdmin || BOT_USER_AGENT.test(navigator.userAgent);
}

function sendInteraction(type: SiteInteractionTypeEnum, source: SiteInteractionSourceEnum, once = false) {
    // Navegação privada pode bloquear o sessionStorage; medir nunca pode quebrar a página.
    try {
        if (shouldIgnoreVisitor()) return;
        if (once && !markAsTracked(`${type}:${source}`)) return;

        client.siteInteractionService.register({ sessionId: getSessionId(), type, source }).catch(() => {});
    } catch {
        return;
    }
}

export function useTrackInteraction() {
    const track = useCallback(
        (type: SiteInteractionTypeEnum, source: SiteInteractionSourceEnum) => sendInteraction(type, source),
        [],
    );

    const trackOnce = useCallback(
        (type: SiteInteractionTypeEnum, source: SiteInteractionSourceEnum) =>
            sendInteraction(type, source, true),
        [],
    );

    return { track, trackOnce };
}

export function useTrackSectionViews(sourceBySectionId: Record<string, SiteInteractionSourceEnum>) {
    useEffect(() => {
        const observer = new IntersectionObserver(
            entries => {
                entries
                    .filter(entry => entry.isIntersecting)
                    .forEach(({ target }) => {
                        sendInteraction(
                            SiteInteractionTypeEnum.SECTION_VIEW,
                            sourceBySectionId[target.id],
                            true,
                        );
                        observer.unobserve(target);
                    });
            },
            // A seção conta como vista quando alcança a metade da tela.
            { rootMargin: '0px 0px -50% 0px' },
        );

        Object.keys(sourceBySectionId).forEach(id => {
            const section = document.getElementById(id);
            if (section) observer.observe(section);
        });

        return () => observer.disconnect();
    }, [sourceBySectionId]);
}
