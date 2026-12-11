'use client';

import { useState } from 'react';
import { useMemoryStore } from '@/shared/store/useMemory';
import { ChallengeListItemDTO } from '@/shared/types/dtos';
import { cn } from '@/shared/utils';
import { CameraButton } from '../CameraButton';
import { CameraIcon, CheckIcon, TrophyIcon } from '../GuestIcons';
import { ChallengeProgress, challengeCardClassName } from '../ChallengeProgress';

const VISIBLE_COMPLETED = 2;

interface ChallengeListProps {
    list: ChallengeListItemDTO[];
    completed: number;
    total: number;
}

export function ChallengeList({ list, completed, total }: ChallengeListProps) {
    const [showAllCompleted, setShowAllCompleted] = useState(false);
    const { setChallenge, image } = useMemoryStore(state => ({
        setChallenge: state.setChallenge,
        image: state.image,
    }));

    const completedItems = list.filter(item => item.completed);
    const hiddenCount = showAllCompleted ? 0 : Math.max(0, completedItems.length - VISIBLE_COMPLETED);
    const hiddenIds = new Set(completedItems.slice(0, hiddenCount).map(item => item.id));
    const visibleItems = list.filter(item => !hiddenIds.has(item.id));

    return (
        <div className={challengeCardClassName}>
            <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.05em] text-soft-gold-dark dark:text-soft-gold">
                    <TrophyIcon className="size-3.5" /> Seus desafios · {completed} de {total}
                </p>
                <ChallengeProgress completed={completed} total={total} />
            </div>

            {hiddenCount > 0 && (
                <button
                    type="button"
                    onClick={() => setShowAllCompleted(true)}
                    className="mt-2 min-h-8 text-xs font-semibold text-gray-500 touch-manipulation dark:text-gray-400"
                >
                    Ver {hiddenCount === 1 ? '1 desafio concluído' : `${hiddenCount} desafios concluídos`}
                </button>
            )}

            <ul className="mt-1 divide-y divide-champagne dark:divide-white/10">
                {visibleItems.map(item => (
                    <li key={item.id} className="flex items-center gap-3 py-2.5">
                        <span
                            aria-hidden="true"
                            className={cn(
                                'grid size-6 shrink-0 place-items-center rounded-full border',
                                item.completed
                                    ? 'border-soft-gold bg-soft-gold text-matte-black'
                                    : 'border-champagne-dark dark:border-white/20',
                            )}
                        >
                            {item.completed && <CheckIcon className="size-3.5" />}
                        </span>

                        <p
                            className={cn(
                                'min-w-0 flex-1 break-words text-sm font-semibold leading-snug',
                                item.completed
                                    ? 'text-gray-400 line-through dark:text-gray-500'
                                    : 'text-matte-black dark:text-snow-white',
                            )}
                        >
                            <span className="sr-only">{item.completed ? 'Concluído: ' : 'Pendente: '}</span>
                            {item.title}
                        </p>

                        {!item.completed && (
                            <CameraButton
                                disabled={!!image}
                                onImageCapture={() => setChallenge({ id: item.id, title: item.title })}
                                className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-matte-black text-snow-white dark:bg-soft-gold dark:text-matte-black"
                            >
                                <CameraIcon className="size-4" />
                                <span className="sr-only">Fotografar o desafio {item.title}</span>
                            </CameraButton>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
