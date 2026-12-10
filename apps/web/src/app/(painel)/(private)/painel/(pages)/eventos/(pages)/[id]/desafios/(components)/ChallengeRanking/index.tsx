import { ReloadOutlined } from '@ant-design/icons';
import { Button, Container, createColumn, PopConfirm, Table } from '@/shared/components/ui';
import { useOrganizerChallengeRanking } from '@/shared/hooks';
import { OrganizerRankingEntryDTO } from '@/shared/types/dtos';
import formatPhone from '@/shared/utils/helpers/formatPhone';

interface ChallengeRankingProps {
    eventId: string;
}

export function ChallengeRanking({ eventId }: ChallengeRankingProps) {
    const { rankingQuery, disqualifyMutation } = useOrganizerChallengeRanking(eventId);
    const participants = rankingQuery.data?.participants ?? [];

    const columns = [
        createColumn<OrganizerRankingEntryDTO, 'position'>({
            title: 'Posição',
            key: 'position',
            width: 80,
            render: position => (position ? `${position}º` : '—'),
        }),
        createColumn<OrganizerRankingEntryDTO, 'name'>({
            title: 'Nome',
            key: 'name',
            render: (name, record) => (
                <span className="flex flex-wrap items-center gap-2">
                    {name}
                    {record.disqualified && (
                        <span className="rounded-full bg-error-50 px-2 py-0.5 text-xs font-medium text-error-600 dark:bg-error-500/15 dark:text-error-400">
                            Desclassificado
                        </span>
                    )}
                </span>
            ),
        }),
        createColumn<OrganizerRankingEntryDTO, 'points'>({ title: 'Pontos', key: 'points', width: 80 }),
        createColumn<OrganizerRankingEntryDTO, 'phone'>({
            title: 'Telefone',
            key: 'phone',
            render: phone => (phone ? formatPhone(phone) : ''),
        }),
        createColumn<OrganizerRankingEntryDTO, 'guestId'>({
            title: 'Ação',
            key: 'guestId',
            render: (guestId, record) => (
                <PopConfirm
                    title={
                        record.disqualified
                            ? 'Readmitir este convidado no ranking?'
                            : 'Desclassificar este convidado? Ele sai do ranking dos convidados.'
                    }
                    cancelText="Cancelar"
                    onConfirm={() => disqualifyMutation.mutate({ guestId, disqualified: !record.disqualified })}
                >
                    <button
                        type="button"
                        className="whitespace-nowrap text-sm font-semibold text-soft-gold underline dark:text-soft-gold-dark"
                    >
                        {record.disqualified ? 'Readmitir' : 'Desclassificar'}
                    </button>
                </PopConfirm>
            ),
        }),
    ];

    return (
        <Container title="Ranking" desc="O telefone aparece só para os três primeiros, para combinar o prêmio.">
            <div className="flex justify-end">
                <Button
                    type="secondary"
                    onClick={() => rankingQuery.refetch()}
                    loading={rankingQuery.isFetching}
                    className="w-full gap-2 sm:w-auto sm:px-6"
                >
                    <ReloadOutlined /> Atualizar
                </Button>
            </div>

            {!rankingQuery.isPending && participants.length === 0 ? (
                <p className="text-sm text-gray-600 dark:text-white/60">Ninguém participou ainda.</p>
            ) : (
                <Table<OrganizerRankingEntryDTO>
                    rowKey="guestId"
                    columns={columns}
                    dataSource={participants}
                    loading={rankingQuery.isPending}
                    pagination={false}
                    scroll={{ x: 560 }}
                    size="small"
                />
            )}
        </Container>
    );
}
