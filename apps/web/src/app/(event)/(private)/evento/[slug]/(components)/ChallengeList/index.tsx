'use client';

import { useState } from 'react';
import { useMemoryStore } from '@/shared/store/useMemory';
import { ChallengeListItemDTO } from '@/shared/types/dtos';
import { cn } from '@/shared/utils';
import { CameraButton } from '../CameraButton';
import { CameraIcon, CheckIcon, TrophyIcon } from '../GuestIcons';
import { ChallengeProgress, challengeCardClassName } from '../ChallengeProgress';

interface ChallengeListProps {
    list: ChallengeListItemDTO[];
    completed: number;
    total: number;
}

function CheckCircle({ checked }: { checked: boolean }) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'grid size-6 shrink-0 place-items-center rounded-full border',
                checked
                    ? 'border-soft-gold bg-soft-gold text-matte-black'
                    : 'border-champagne-dark dark:border-white/20',
            )}
        >
            {checked && <CheckIcon className="size-3.5" />}
        </span>
    );
}

function CompletedRow({ item }: { item: ChallengeListItemDTO }) {
    return (
        <li className="flex items-center gap-3 py-2.5">
            <CheckCircle checked />
            <p className="min-w-0 flex-1 break-words text-sm font-semibold leading-snug text-gray-400 line-through dark:text-gray-500">
                <span className="sr-only">Concluído: </span>
                {item.title}
            </p>
        </li>
    );
}

export function ChallengeList({ list, completed, total }: ChallengeListProps) {
    const [showAllCompleted, setShowAllCompleted] = useState(false);
    const { setChallenge, image } = useMemoryStore(state => ({
        setChallenge: state.setChallenge,
        image: state.image,
    }));

    const [latestCompleted, ...olderCompleted] = list.filter(item => item.completed);
    const pendingItems = list.filter(item => !item.completed);

    return (
        <div className={challengeCardClassName}>
            <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.05em] text-soft-gold-dark dark:text-soft-gold">
                    <TrophyIcon className="size-3.5" /> Seus desafios · {completed} de {total}
                </p>
                <ChallengeProgress completed={completed} total={total} />
            </div>

            <ul className="mt-1 divide-y divide-champagne dark:divide-white/10">
                {latestCompleted && <CompletedRow item={latestCompleted} />}

                {showAllCompleted && olderCompleted.map(item => <CompletedRow key={item.id} item={item} />)}

                {olderCompleted.length > 0 && (
                    <li>
                        <button
                            type="button"
                            aria-expanded={showAllCompleted}
                            onClick={() => setShowAllCompleted(value => !value)}
                            className="min-h-9 w-full text-left text-xs font-semibold text-soft-gold-dark touch-manipulation dark:text-soft-gold"
                        >
                            {showAllCompleted
                                ? 'Ver menos'
                                : `Ver mais ${olderCompleted.length === 1 ? '1 concluído' : `${olderCompleted.length} concluídos`}`}
                        </button>
                    </li>
                )}

                {pendingItems.map(item => (
                    <li key={item.id}>
                        <CameraButton
                            disabled={!!image}
                            onImageCapture={() => setChallenge({ id: item.id, title: item.title })}
                            className="flex w-full items-center gap-3 py-2.5 text-left active:scale-100 active:opacity-70"
                        >
                            <CheckCircle checked={false} />
                            <span className="min-w-0 flex-1 break-words text-sm font-semibold leading-snug text-matte-black dark:text-snow-white">
                                <span className="sr-only">Fotografar o desafio: </span>
                                {item.title}
                            </span>
                            <span
                                aria-hidden="true"
                                className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-matte-black text-snow-white dark:bg-soft-gold dark:text-matte-black"
                            >
                                <CameraIcon className="size-4" />
                            </span>
                        </CameraButton>
                    </li>
                ))}
            </ul>
        </div>
    );
}
