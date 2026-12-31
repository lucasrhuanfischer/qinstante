'use client';

import Link from 'next/link';
import { createEventHref } from '@/shared/consts/eventType';
import { useTrackInteraction } from '@/shared/hooks/useTrackInteraction';
import { EventTypeEnum } from '@/shared/types/dtos';
import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/dtos/analytics';
import { cn } from '@/shared/utils/helpers/cn';
import { primaryCta } from './buttonStyles';

interface CreateEventLinkProps {
    source: SiteInteractionSourceEnum;
    eventType?: EventTypeEnum;
    className?: string;
}

export function CreateEventLink({ source, eventType, className }: CreateEventLinkProps) {
    const { track } = useTrackInteraction();

    return (
        <Link
            href={createEventHref(eventType)}
            onClick={() => track(SiteInteractionTypeEnum.CREATE_EVENT_CLICK, source)}
            className={cn(primaryCta, className)}
        >
            Criar meu evento
        </Link>
    );
}
