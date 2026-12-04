'use client';

import { EditOutlined, EyeOutlined, LockOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';

import PageBreadcrumb from '@/shared/components/ui/pageBreadCrumb';
import { InputSearch } from '@/shared/components/form';
import { Container, PaginationTable, createColumn } from '@/shared/components/ui';
import { ActionsMenu } from '@/shared/components/ui/actionMenu';
import { Box } from '@/shared/components/ui/box';
import { formatDateTime } from '@/shared/utils/helpers';
import { useUserCrud } from '@/shared/hooks/useUserCrud';
import { useAuth } from '@/shared/store/useAuth';
import useQueryParams from '@/shared/hooks/useQueryParams';
import { UserDTO } from '@/shared/types/dtos';
import { DeletedUserBadge } from '../(components)/DeletedUserBadge';
import { UserTypeBadge } from '../(components)/UserTypeBadge';

export default function UsersPage() {
    const router = useRouter();

    const { apiParams } = useQueryParams(
        { key: 'order', defaultValue: '', initialValue: 'desc' },
        { key: 'orderBy', defaultValue: '', initialValue: 'createdAt' },
    );

    const currentUser = useAuth(state => state.user);

    const { useListPaginatedUser, deleteUserMutation } = useUserCrud();
    const { data, isLoading } = useListPaginatedUser({ ...apiParams, includeDeleted: true });
    const { data: users, meta } = data || {};

    const columns = [
        createColumn<UserDTO, 'name'>({
            title: 'Nome',
            key: 'name',
            sort: true,
            render: (name, user) => (
                <span className="inline-flex flex-wrap items-center gap-2">
                    <span className={user.deletedAt ? 'text-gray-400 dark:text-gray-500' : ''}>{name}</span>
                    {user.deletedAt && <DeletedUserBadge />}
                </span>
            ),
        }),
        createColumn<UserDTO, 'email'>({
            title: 'E-mail',
            key: 'email',
            sort: true,
        }),
        createColumn<UserDTO, 'type'>({
            title: 'Tipo',
            key: 'type',
            sort: true,
            align: 'center',
            render: type => <UserTypeBadge type={type} />,
        }),
        createColumn<UserDTO, 'createdAt'>({
            title: 'Cadastrado em',
            key: 'createdAt',
            sort: true,
            align: 'center',
            render: createdAt => formatDateTime(createdAt),
        }),
        {
            title: 'Ações',
            key: 'actions',
            width: 100,
            align: 'center',
            render: (_: unknown, user: UserDTO) => {
                const detailsAction = {
                    icon: <EyeOutlined style={{ scale: 1.25 }} />,
                    key: 'details',
                    label: 'Visualizar',
                    onClick: () => router.push(`/painel/usuarios/${user.id}/detalhes`),
                };

                if (user.deletedAt) {
                    return <ActionsMenu items={[detailsAction]} />;
                }

                return (
                    <ActionsMenu
                        items={[
                            detailsAction,
                            {
                                icon: <EditOutlined style={{ scale: 1.25 }} />,
                                key: 'edit',
                                label: 'Editar',
                                onClick: () => router.push(`/painel/usuarios/${user.id}/editar`),
                            },
                            {
                                icon: <LockOutlined style={{ scale: 1.25 }} />,
                                key: 'password',
                                label: 'Alterar senha',
                                onClick: () => router.push(`/painel/usuarios/${user.id}/alterar-senha`),
                            },
                        ]}
                        onDelete={
                            user.id === currentUser?.id ? undefined : () => deleteUserMutation.mutate(user.id)
                        }
                        deleteConfirmTitle="Excluir usuário"
                        deleteConfirmDescription={`${user.name} perderá o acesso ao painel imediatamente. Deseja continuar?`}
                    />
                );
            },
        },
    ];

    return (
        <Box className="bg-snow-white dark:bg-matte-black-contrast">
            <PageBreadcrumb pageTitle="Usuários" />
            <Container>
                <Box className="mb-4 flex justify-end">
                    <InputSearch
                        changeUrl
                        placeholder="Nome ou e-mail"
                        trigger={['onChange']}
                        className="w-full md:w-2/5"
                    />
                </Box>
                <Box className="w-full">
                    <PaginationTable
                        bordered
                        data={users}
                        meta={meta}
                        columns={columns}
                        isLoading={isLoading}
                    />
                </Box>
            </Container>
        </Box>
    );
}
