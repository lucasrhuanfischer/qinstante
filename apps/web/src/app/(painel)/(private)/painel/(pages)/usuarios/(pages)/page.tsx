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
import { UserDTO } from '@/shared/types/dtos';
import { UserTypeBadge } from '../(components)/UserTypeBadge';

export default function UsersPage() {
    const router = useRouter();

    const { useListPaginatedUser } = useUserCrud();
    const { data, isLoading } = useListPaginatedUser();
    const { data: users, meta } = data || {};

    const columns = [
        createColumn<UserDTO, 'name'>({
            title: 'Nome',
            key: 'name',
        }),
        createColumn<UserDTO, 'email'>({
            title: 'E-mail',
            key: 'email',
        }),
        createColumn<UserDTO, 'type'>({
            title: 'Tipo',
            key: 'type',
            align: 'center',
            render: type => <UserTypeBadge type={type} />,
        }),
        createColumn<UserDTO, 'createdAt'>({
            title: 'Cadastrado em',
            key: 'createdAt',
            align: 'center',
            render: createdAt => formatDateTime(createdAt),
        }),
        {
            title: 'Ações',
            key: 'actions',
            width: 100,
            align: 'center',
            render: (_: unknown, user: UserDTO) => (
                <ActionsMenu
                    items={[
                        {
                            icon: <EyeOutlined style={{ scale: 1.25 }} />,
                            key: 'details',
                            label: 'Visualizar',
                            onClick: () => router.push(`/painel/usuarios/${user.id}/detalhes`),
                        },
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
                />
            ),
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
