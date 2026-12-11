'use client';

import { SyntheticEvent, useState } from 'react';
import { ProgressiveImage } from '@/shared/components/common/ProgressiveImage';
import { EventDTO } from '@/shared/types/dtos';
import { formatDate } from '@/shared/utils';
import { CalendarIcon } from '../GuestIcons';

// A capa acompanha a proporção da foto dentro desta faixa: de 4:5 (retrato) a 16:9 (paisagem).
// Fora dela a foto é ampliada e cortada no centro, para não sobrar barra vazia nem uma capa gigante.
const MIN_COVER_RATIO = 4 / 5;
const MAX_COVER_RATIO = 16 / 9;
const DEFAULT_COVER_RATIO = 4 / 3;

interface GuestCoverProps {
    event?: EventDTO;
}

function formatEventDate(startAt: Date | string) {
    const date = formatDate(startAt, { weekday: 'long', day: 'numeric', month: 'long', year: undefined });

    return date.charAt(0).toUpperCase() + date.slice(1);
}

function clampCoverRatio(width: number, height: number) {
    if (!width || !height) return DEFAULT_COVER_RATIO;

    return Math.min(MAX_COVER_RATIO, Math.max(MIN_COVER_RATIO, width / height));
}

export function GuestCover({ event }: GuestCoverProps) {
    const coverUrl = event?.file?.url;
    const [measured, setMeasured] = useState<{ src: string; ratio: number }>();
    const ratio = measured && measured.src === coverUrl ? measured.ratio : DEFAULT_COVER_RATIO;

    const handleLoad = ({ currentTarget }: SyntheticEvent<HTMLImageElement>) => {
        if (!coverUrl) return;
        setMeasured({
            src: coverUrl,
            ratio: clampCoverRatio(currentTarget.naturalWidth, currentTarget.naturalHeight),
        });
    };

    return (
        <section
            style={{ aspectRatio: ratio }}
            className="relative max-h-[75svh] w-full overflow-hidden bg-gradient-to-br from-champagne to-champagne-dark"
        >
            {coverUrl && (
                <ProgressiveImage
                    src={coverUrl}
                    alt={`Foto do evento ${event?.name}`}
                    priority
                    sizes="(max-width: 768px) 100vw, 768px"
                    showSkeleton={false}
                    onLoad={handleLoad}
                    className="object-cover object-center"
                    containerClassName="absolute inset-0 aspect-auto"
                />
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent from-35% to-black/65" />
            <div className="absolute inset-x-4 bottom-3.5 text-white">
                <h1 className="break-words text-2xl font-bold tracking-tight">{event?.name}</h1>
                {event?.startAt && (
                    <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-medium backdrop-blur-md">
                        <CalendarIcon className="size-3.5" />
                        {formatEventDate(event.startAt)}
                    </span>
                )}
            </div>
        </section>
    );
}
