'use client';

import { useEffect } from 'react';
import { useTrackInteraction, useTrackSectionViews } from '@/shared/hooks/useTrackInteraction';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { HOME_SECTIONS } from './homeSections';

export function HomeTracking() {
    const { trackOnce } = useTrackInteraction();

    useTrackSectionViews(HOME_SECTIONS);

    useEffect(() => {
        trackOnce(SiteInteractionTypeEnum.PAGE_VIEW, SiteInteractionSourceEnum.HOME);
    }, [trackOnce]);

    return null;
}
