import { useRouter } from 'next/navigation';

import {
    CreditCardOutlined,
    EditFilled,
    PictureOutlined,
    QrcodeOutlined,
    TrophyOutlined,
} from '@ant-design/icons';
import ResponsiveImage from '@/shared/components/ui/responsiveImage';
import { formatDate } from '@/shared/utils';
import { EventDTO, EventStatusEnum } from '@/shared/types/dtos';
import { ActionsMenu } from '@/shared/components/ui';

interface EventCardProps {
    event: EventDTO;
    detailed?: boolean;
}

export const EventCard = ({ event, detailed }: EventCardProps) => {
    const router = useRouter();

    const isPendingPayment = event.status === EventStatusEnum.PENDING_PAYMENT;
    const urlToShowInfo = isPendingPayment
        ? `/painel/eventos/${event.id}/confirmar-pagamento`
        : `/painel/eventos/${event.id}/detalhes`;

    const handleShowDetails = () => router.push(urlToShowInfo);

    const handleShare = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        router.push(`/painel/eventos/${event.id}/acessos`);
    };

    const handleChallenges = (e: React.MouseEvent<HTMLSpanElement>) => {
        e.stopPropagation();
        router.push(`/painel/eventos/${event.id}/desafios`);
    };

    const handleEdit = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        router.push(`/painel/eventos/${event.id}/editar`);
    };

    const defaultActions = [
        {
            key: 'edit',
            label: 'Editar',
            icon: <EditFilled className="text-soft-gold dark:text-soft-gold-dark scale-150" />,
            onClick: () => router.push(`/painel/eventos/${event.id}/editar`),
        },
        {
            key: 'challenges',
            label: 'Desafios',
            icon: <TrophyOutlined className="text-soft-gold dark:text-soft-gold-dark scale-150" />,
            onClick: () => router.push(`/painel/eventos/${event.id}/desafios`),
        },
    ];

    const actionsForPendingPayment = [
        ...defaultActions,
        {
            key: 'confirm-payment',
            label: 'Pagamento',
            icon: <CreditCardOutlined className="text-soft-gold dark:text-soft-gold-dark scale-150" />,
            onClick: () => router.push(`/painel/eventos/${event.id}/confirmar-pagamento`),
        },
    ];

    const actionsForConfirmedStatus = [
        ...defaultActions,
        {
            key: 'details',
            label: 'Fotos',
            icon: <PictureOutlined className="text-soft-gold dark:text-soft-gold-dark scale-150" />,
            onClick: () => router.push(`/painel/eventos/${event.id}/detalhes`),
        },
        {
            key: 'share',
            label: 'Acessos',
            icon: <QrcodeOutlined className="text-soft-gold dark:text-soft-gold-dark scale-150" />,
            onClick: () => router.push(`/painel/eventos/${event.id}/acessos`),
        },
    ];

    const actions = isPendingPayment ? actionsForPendingPayment : actionsForConfirmedStatus;

    if (detailed) {
        return (
            <div
                className="bg-gray-200 dark:bg-neutral-800 rounded-xl shadow-lg p-4 flex gap-4 hover:cursor-pointer hover:opacity-60 transition-opacity duration-300"
                onClick={handleShowDetails}
            >
                {event.file?.url && (
                    <div className="w-18 h-18">
                        <ResponsiveImage
                            src={event.file?.url}
                            alt={`imagem do evento ${event.name}`}
                            width={18}
                            height={18}
                            className="rounded-md"
                        />
                    </div>
                )}
                <div className="flex-1 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between flex-row">
                            <h3 className="font-bold text-neutral-800 dark:text-white text-lg mb-1">
                                {event.name}
                            </h3>
                            <div className="flex flex-row gap-6">
                                <QrcodeOutlined
                                    className="text-soft-gold dark:text-soft-gold-dark scale-150"
                                    onClick={handleShare}
                                />
                                <TrophyOutlined
                                    aria-label="Desafios"
                                    className="text-soft-gold dark:text-soft-gold-dark scale-150"
                                    onClick={handleChallenges}
                                />
                                <EditFilled
                                    className="text-soft-gold dark:text-soft-gold-dark scale-150"
                                    onClick={handleEdit}
                                />
                            </div>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 text-sm">{formatDate(event.startAt)}</p>
                    </div>
                    <div className="flex justify-between items-end">
                        {Boolean(event.totalMemories) && (
                            <div className="flex flex-row gap-2 justify-center items-center">
                                <span className="text-soft-gold dark:text-soft-gold-dark text-sm">
                                    {event.totalMemories}
                                </span>
                                <span className="dark:text-snow-white text-sm"> fotos</span>
                            </div>
                        )}

                        {/* <div>
                            <span className="text-soft-gold dark:text-soft-gold-dark text-sm">10</span>
                            <span className="dark:text-snow-white text-sm"> dias de armazenamento</span>
                        </div> */}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            className="bg-gray-200 dark:bg-neutral-800 rounded-xl shadow-lg p-4 flex gap-4 hover:cursor-pointer hover:opacity-60 transition-opacity duration-300"
            onClick={handleShowDetails}
        >
            <div className="flex flex-row items-center gap-2 sm:gap-4 flex-1 min-w-0">
                <p className="font-bold text-neutral-800 dark:text-white text-lg mb-1 truncate">{event.name}</p>
                <p className="text-gray-600 dark:text-gray-400 text-sm whitespace-nowrap">
                    {formatDate(event.startAt)}
                </p>
            </div>
            <div className="flex items-center justify-end flex-shrink-0">
                <div
                    className="flex flex-row gap-2 justify-center items-center"
                    onClick={e => e.stopPropagation()}
                >
                    {Boolean(event.totalMemories) && (
                        <div className="flex flex-row gap-2 justify-center items-center">
                            <span className="text-soft-gold dark:text-soft-gold-dark text-sm">
                                {event.totalMemories}
                            </span>
                            <span className="dark:text-snow-white text-sm"> fotos</span>
                        </div>
                    )}
                    <ActionsMenu items={actions} className="text-matte-black dark:text-snow-white" />
                </div>
            </div>
        </div>
    );
};
