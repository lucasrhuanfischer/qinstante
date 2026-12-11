import { useState } from 'react';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Container, PopConfirm } from '@/shared/components/ui';
import { CHALLENGE_MODE_DESCRIPTIONS } from '@/shared/consts/event';
import { useChallengeCrud } from '@/shared/hooks';
import { ChallengeDTO, ChallengeModeEnum } from '@/shared/types/dtos';
import { ChallengeFormModal } from '../ChallengeFormModal';

const MAX_CHALLENGES = 50;

interface ChallengeListProps {
    eventId: string;
    mode: ChallengeModeEnum;
}

export function ChallengeList({ eventId, mode }: ChallengeListProps) {
    const { listQuery, createMutation, updateMutation, deleteMutation } = useChallengeCrud(eventId);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editing, setEditing] = useState<ChallengeDTO | null>(null);

    const challenges = listQuery.data ?? [];
    const isFull = challenges.length >= MAX_CHALLENGES;

    const openCreate = () => {
        setEditing(null);
        setIsFormOpen(true);
    };

    const openEdit = (challenge: ChallengeDTO) => {
        setEditing(challenge);
        setIsFormOpen(true);
    };

    const closeForm = () => setIsFormOpen(false);

    const handleSubmit = (title: string) => {
        const options = { onSuccess: closeForm };

        if (editing) {
            updateMutation.mutate({ id: editing.id, title }, options);
        } else {
            createMutation.mutate({ title }, options);
        }
    };

    return (
        <Container
            title="Desafios"
            desc={CHALLENGE_MODE_DESCRIPTIONS[mode] ?? CHALLENGE_MODE_DESCRIPTIONS[ChallengeModeEnum.LIST]}
            subTitle={<span className="whitespace-nowrap">{`${challenges.length} de ${MAX_CHALLENGES}`}</span>}
        >
            {listQuery.isPending ? (
                <div className="h-24 animate-pulse rounded-lg bg-gray-100 dark:bg-white/5" />
            ) : challenges.length === 0 ? (
                <p className="text-sm text-gray-600 dark:text-white/60">Nenhum desafio. Adicione o primeiro.</p>
            ) : (
                <ul className="flex flex-col divide-y divide-gray-200 rounded-lg border border-gray-200 dark:divide-white/10 dark:border-white/15">
                    {challenges.map(challenge => (
                        <li key={challenge.id} className="flex items-center gap-2 px-3 py-2">
                            <span className="flex-1 break-words text-sm text-matte-black dark:text-snow-white">
                                {challenge.title}
                            </span>
                            <button
                                type="button"
                                aria-label="Editar desafio"
                                onClick={() => openEdit(challenge)}
                                className="flex h-10 w-10 items-center justify-center rounded-lg text-soft-gold hover:bg-champagne/40 dark:text-soft-gold-dark dark:hover:bg-white/10"
                            >
                                <EditOutlined />
                            </button>
                            <PopConfirm
                                title="Remover este desafio? Os pontos dele deixam de contar."
                                cancelText="Cancelar"
                                onConfirm={() => deleteMutation.mutate(challenge.id)}
                            >
                                <button
                                    type="button"
                                    aria-label="Remover desafio"
                                    className="flex h-10 w-10 items-center justify-center rounded-lg text-error-500 hover:bg-error-50 dark:text-error-400 dark:hover:bg-error-500/15"
                                >
                                    <DeleteOutlined />
                                </button>
                            </PopConfirm>
                        </li>
                    ))}
                </ul>
            )}

            <div className="flex justify-end">
                <Button
                    type="secondary"
                    onClick={openCreate}
                    disabled={isFull}
                    className="w-full gap-2 sm:w-auto sm:px-6"
                >
                    <PlusOutlined /> Adicionar desafio
                </Button>
            </div>

            <ChallengeFormModal
                open={isFormOpen}
                challenge={editing}
                isSaving={createMutation.isPending || updateMutation.isPending}
                onClose={closeForm}
                onSubmit={handleSubmit}
            />
        </Container>
    );
}
