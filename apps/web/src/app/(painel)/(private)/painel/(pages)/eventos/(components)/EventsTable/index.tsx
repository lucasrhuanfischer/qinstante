'use client';

import { CreditCardOutlined, PictureOutlined, QrcodeOutlined, TrophyOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';

import { PaginationTable, Tooltip, createColumn } from '@/shared/components/ui';
import { ActionMenuItem, ActionsMenu } from '@/shared/components/ui/actionMenu';
import ResponsiveImage from '@/shared/components/ui/responsiveImage';
import { Fallback } from '@/shared/components/common/fallback';
import { useEventCrud } from '@/shared/hooks/useEventCrud';
import { useAuth } from '@/shared/store/useAuth';
import { EventDTO, EventStatusEnum, EventStatusOptions, UserTypeEnum } from '@/shared/types/dtos';
import { PaymentStatusEnum } from '@/shared/types/dtos/billing/payment';
import { PaginationMeta } from '@/shared/types/utils';
import { formatDate, formatDateTime } from '@/shared/utils/helpers';

interface EventsTableProps {
    events?: EventDTO[];
    meta?: PaginationMeta;
    isLoading?: boolean;
    showOwner?: boolean;
}

export function EventsTable({ events, meta, isLoading = false, showOwner = true }: EventsTableProps) {
    const router = useRouter();
    const user = useAuth(state => state.user);
    const isAdmin = user?.type === UserTypeEnum.ADMIN;

    const { deleteEventMutation } = useEventCrud();

    const columns = [
        createColumn<EventDTO, 'file'>({
            title: 'Foto',
            key: 'file',
            width: 72,
            render: file => (
                <Fallback condition={Boolean(file && file?.url)}>
                    <ResponsiveImage src={file?.url} alt="Event image" width={10} height={10} />
                </Fallback>
            ),
        }),
        createColumn<EventDTO, 'name'>({
            title: 'Nome',
            key: 'name',
            sort: true,
        }),
        createColumn<EventDTO, 'user'>({
            title: 'Criado por',
            key: 'user',
            render: user => <Tooltip title={user?.email}>{user?.name}</Tooltip>,
            condition: isAdmin && showOwner,
        }),
        createColumn<EventDTO, 'status'>({
            title: 'Status',
            key: 'status',
            render: status => EventStatusOptions.find(option => option.value === status)?.label,
            sort: true,
        }),
        createColumn<EventDTO, 'startAt'>({
            title: 'Início',
            key: 'startAt',
            render: startAt => formatDate(startAt),
            sort: true,
            align: 'center',
        }),
        createColumn<EventDTO, 'endAt'>({
            title: 'Término',
            key: 'endAt',
            render: endAt => formatDate(endAt),
            sort: true,
            align: 'center',
        }),
        createColumn<EventDTO, 'availableUntil'>({
            title: 'Disponível até',
            key: 'availableUntil',
            render: availableUntil => formatDate(availableUntil),
            sort: true,
            align: 'center',
        }),
        createColumn<EventDTO, 'createdAt'>({
            title: 'Criado em',
            key: 'createdAt',
            responsive: ['xxl'],
            render: createdAt => formatDateTime(createdAt),
            sort: true,
            align: 'center',
        }),
        {
            title: 'Ações',
            key: 'actions',
            width: 80,
            fixed: 'right',
            align: 'center',
            render: (_: unknown, event: EventDTO) => {
                const isPendingPayment =
                    event.status === EventStatusEnum.PENDING_PAYMENT &&
                    event.payment?.status === PaymentStatusEnum.PENDING;

                const isExpiredPayment =
                    event.payment?.status === PaymentStatusEnum.EXPIRED &&
                    event.status !== EventStatusEnum.PENDING_PAYMENT;

                const isConfirmedStatus =
                    event.status === EventStatusEnum.PUBLISHED ||
                    event.status === EventStatusEnum.COMPLETED ||
                    event.status === EventStatusEnum.IN_PROGRESS;

                const hideActions = isExpiredPayment && user?.type !== UserTypeEnum.ADMIN;

                const actionsForPendingPayment = [
                    {
                        icon: <CreditCardOutlined style={{ scale: 1.25 }} />,
                        key: 'confirm-payment',
                        label: 'Pagamento',
                        onClick: () => {
                            router.push(`/painel/eventos/${event.id}/confirmar-pagamento`);
                        },
                    },
                ];

                const actionsForConfirmedStatus = [
                    {
                        icon: <PictureOutlined style={{ scale: 1.25 }} />,
                        key: 'details',
                        label: 'Fotos',
                        onClick: () => {
                            router.push(`/painel/eventos/${event.id}/detalhes`);
                        },
                    },
                    {
                        icon: <QrcodeOutlined style={{ scale: 1.25 }} />,
                        key: 'qrcode',
                        label: 'Acessos',
                        onClick: () => {
                            router.push(`/painel/eventos/${event.id}/acessos`);
                        },
                    },
                ];

                const challengesAction = {
                    icon: <TrophyOutlined style={{ scale: 1.25 }} />,
                    key: 'challenges',
                    label: 'Desafios',
                    onClick: () => {
                        router.push(`/painel/eventos/${event.id}/desafios`);
                    },
                };

                const actions: ActionMenuItem[] = [];

                if (isPendingPayment) {
                    actions.push(...actionsForPendingPayment);
                } else {
                    if (isConfirmedStatus || user?.type === UserTypeEnum.ADMIN) {
                        actions.push(...actionsForConfirmedStatus);
                    }
                }

                if (!hideActions) actions.push(challengesAction);

                return (
                    <ActionsMenu
                        items={actions}
                        onEdit={
                            hideActions ? undefined : () => router.push(`/painel/eventos/${event.id}/editar`)
                        }
                        onDelete={() => deleteEventMutation.mutate(event.id)}
                    />
                );
            },
        },
    ];

    return (
        <PaginationTable
            bordered
            size="middle"
            data={events}
            meta={meta}
            columns={columns}
            isLoading={isLoading}
        />
    );
}
