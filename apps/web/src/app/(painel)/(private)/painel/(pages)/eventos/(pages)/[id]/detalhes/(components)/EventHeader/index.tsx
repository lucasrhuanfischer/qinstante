import React from 'react';
import { Box, Paragraph, Title } from '@/shared/components/ui';
import { formatDate } from '@/shared/utils';
import { EventDTO } from '@/shared/types/dtos';
import { useEventGuestCount } from '@/shared/hooks';

interface EventHeaderProps {
    event: EventDTO;
    photoCount: number;
}

export const EventHeader: React.FC<EventHeaderProps> = ({ event, photoCount }) => {
    const { data: guestCount } = useEventGuestCount(event.id);

    return (
        <Box className="gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex min-w-0 flex-col gap-1">
                <Title className="text-md text-matte-black dark:text-white">Gerenciando fotos</Title>
                <div className="flex flex-wrap items-baseline gap-x-2">
                    <Paragraph className="text-md py-0">{event.name}</Paragraph>
                    <Paragraph className="text-sm py-0">{formatDate(event.startAt)}</Paragraph>
                </div>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
                <div className="flex items-baseline gap-2">
                    <Title primary className="text-lg inline">
                        {photoCount}
                    </Title>
                    <Title className="text-md inline">{photoCount === 1 ? 'Foto' : 'Fotos'}</Title>
                </div>
                <div className="flex items-baseline gap-2">
                    <Title primary className="text-lg inline">
                        {guestCount?.identified ?? '–'}
                    </Title>
                    <Title className="text-md inline">
                        {guestCount?.identified === 1 ? 'Convidado identificado' : 'Convidados identificados'}
                    </Title>
                </div>
            </div>
        </Box>
    );
};
