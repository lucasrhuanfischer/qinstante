'use client';

import { EditOutlined, LockOutlined } from '@ant-design/icons';
import { useParams } from 'next/navigation';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { Box, Button, Container, LoadingScreen } from '@/shared/components/ui';
import Badge from '@/shared/components/ui/badge';
import { useClientRouter } from '@/shared/hooks';
import useFindUserById from '@/shared/hooks/useFindUserById';
import { useEventCrud } from '@/shared/hooks/useEventCrud';
import { EventsTable } from '../../../../eventos/(components)/EventsTable';
import { formatDateTime } from '@/shared/utils/helpers';
import { DeletedUserBadge } from '../../../(components)/DeletedUserBadge';
import { UserTypeBadge } from '../../../(components)/UserTypeBadge';

const breadcrumbItems = [{ label: 'Usuários', href: '/painel/usuarios' }];

function formatEventsCount(count: number) {
    if (count === 0) return 'Nenhum evento';
    if (count === 1) return '1 evento';
    return `${count} eventos`;
}

function DetailItem({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-1 py-3 border-b border-gray-100 last:border-none dark:border-white/10">
            <dt className="text-sm text-gray-500 dark:text-gray-400">{label}</dt>
            <dd className="text-base text-gray-800 break-all dark:text-white/90">{children}</dd>
        </div>
    );
}

export default function UserDetailsPage() {
    const { id } = useParams() as { id: string };
    const router = useClientRouter();
    const { data: user, isPending } = useFindUserById(id);

    const { useListPaginatedEvent } = useEventCrud();
    const { data: eventsData, isLoading: isLoadingEvents } = useListPaginatedEvent({
        userId: id,
        orderBy: 'startAt',
        order: 'desc',
    });

    if (isPending) {
        return <LoadingScreen />;
    }

    if (!user) {
        return (
            <>
                <PageBreadcrumb pageTitle="Usuário não encontrado" breadcrumbItems={breadcrumbItems} />
                <Container>
                    <Button type="secondary" onClick={() => router.push('/painel/usuarios')}>
                        Voltar para Usuários
                    </Button>
                </Container>
            </>
        );
    }

    const isDeleted = !!user.deletedAt;

    return (
        <>
            <PageBreadcrumb pageTitle="Detalhes do Usuário" breadcrumbItems={breadcrumbItems} />
            <Container title="Dados do cadastro" className="mt-2">
                <dl className="grid grid-cols-1 md:grid-cols-2 md:gap-x-8">
                    <DetailItem label="Nome">{user.name}</DetailItem>
                    <DetailItem label="E-mail">{user.email}</DetailItem>
                    <DetailItem label="Tipo">
                        <UserTypeBadge type={user.type} />
                    </DetailItem>
                    <DetailItem label="Situação">
                        {isDeleted ? (
                            <DeletedUserBadge />
                        ) : (
                            <Badge variant="light" size="sm" color="success">
                                Ativo
                            </Badge>
                        )}
                    </DetailItem>
                    <DetailItem label="Cadastrado em">{formatDateTime(user.createdAt)}</DetailItem>
                    <DetailItem label="Última atualização">{formatDateTime(user.updatedAt)}</DetailItem>
                    {user.deletedAt && (
                        <DetailItem label="Excluído em">{formatDateTime(user.deletedAt)}</DetailItem>
                    )}
                    <DetailItem label="Identificador">{user.id}</DetailItem>
                </dl>
                {!isDeleted && (
                    <Box className="flex flex-col gap-2 mt-6 sm:flex-row sm:justify-end">
                        <Button
                            type="secondary"
                            icon={<LockOutlined />}
                            onClick={() => router.push(`/painel/usuarios/${user.id}/alterar-senha`)}
                        >
                            Alterar senha
                        </Button>
                        <Button
                            type="primary"
                            icon={<EditOutlined />}
                            onClick={() => router.push(`/painel/usuarios/${user.id}/editar`)}
                        >
                            Editar
                        </Button>
                    </Box>
                )}
            </Container>
            <Container
                title="Eventos"
                subTitle={eventsData ? formatEventsCount(eventsData.meta.total) : undefined}
                className="mt-4"
            >
                <EventsTable
                    events={eventsData?.data}
                    meta={eventsData?.meta}
                    isLoading={isLoadingEvents}
                    showOwner={false}
                />
            </Container>
        </>
    );
}
