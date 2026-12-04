'use client';

import { PlusOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';

import { EventsTable } from '../(components)/EventsTable';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { InputSearch, Select } from '@/shared/components/form';
import { AddButton, Container } from '@/shared/components/ui';
import { Box } from '@/shared/components/ui/box';
import { useEventCrud } from '../../../../../../../shared/hooks/useEventCrud';
import { EventStatusEnum, UserTypeEnum } from '@/shared/types/dtos';
import { useAuth } from '@/shared/store/useAuth';
import { EVENT_STATUS_OPTIONS } from '@/shared/consts/event';
import useQueryParams from '@/shared/hooks/useQueryParams';

export default function EventsPage() {
    const router = useRouter();
    const user = useAuth(state => state.user);
    const isAdmin = user?.type === UserTypeEnum.ADMIN;

    const { apiParams } = useQueryParams(
        {
            key: 'statuses',
            defaultValue: [],
            initialValue: isAdmin ? [EventStatusEnum.PUBLISHED] : [],
            multiple: true,
        },
        { key: 'order', defaultValue: '', initialValue: 'asc' },
        { key: 'orderBy', defaultValue: '', initialValue: 'startAt' },
    );

    const { useListPaginatedEvent } = useEventCrud();

    const { data, isLoading } = useListPaginatedEvent(apiParams);

    const { data: events, meta } = data || {};

    return (
        <Box className="bg-snow-white dark:bg-matte-black-contrast ">
            <PageBreadcrumb
                pageTitle="Eventos"
                sideElement={
                    <AddButton
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => router.push('/painel/eventos/cadastrar')}
                    >
                        Novo Evento
                    </AddButton>
                }
            />
            <Container>
                <Box className="mb-4 space-y-4">
                    <Box className="flex flex-col gap-2 justify-end items-end md:flex-row">
                        <Select
                            options={EVENT_STATUS_OPTIONS}
                            placeholder="Status"
                            paramKey="statuses"
                            changeUrl
                            className="w-full md:w-2/5"
                            multiple
                        />
                        <InputSearch
                            changeUrl
                            placeholder="Nome do evento"
                            trigger={['onChange']}
                            className="w-full md:w-2/5"
                        />
                    </Box>
                </Box>
                <Box className="w-full">
                    <EventsTable events={events} meta={meta} isLoading={isLoading} />
                </Box>
            </Container>
        </Box>
    );
}
