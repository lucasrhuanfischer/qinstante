import { ProgressiveImage } from '@/shared/components/common/ProgressiveImage';
import { EventDTO } from '@/shared/types/dtos';
import { formatDate } from '@/shared/utils';
import { CalendarIcon } from '../GuestIcons';

interface GuestCoverProps {
    event?: EventDTO;
}

function formatEventDate(startAt: Date | string) {
    const date = formatDate(startAt, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: undefined,
        hour: '2-digit',
        minute: '2-digit',
    });

    return date.charAt(0).toUpperCase() + date.slice(1);
}

export function GuestCover({ event }: GuestCoverProps) {
    return (
        <section className="relative h-60 w-full overflow-hidden bg-gradient-to-br from-champagne to-champagne-dark">
            {event?.file?.url && (
                <ProgressiveImage
                    src={event.file.url}
                    alt={`Foto do evento ${event.name}`}
                    priority
                    sizes="(max-width: 768px) 100vw, 768px"
                    showSkeleton={false}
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
