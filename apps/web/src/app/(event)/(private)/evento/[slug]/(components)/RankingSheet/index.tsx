'use client';

import { useEffect, useId, useRef, useState } from 'react';
import useEvent from '@/shared/context/EventContext';
import { useGuestChallengeRanking } from '@/shared/hooks';
import { GuestRankingEntryDTO, GuestRankingSelfDTO } from '@/shared/types/dtos';
import { cn } from '@/shared/utils/helpers/cn';
import { CloseIcon, GiftIcon, RefreshIcon } from '../GuestIcons';
import { PODIUM_SIZE, formatPosition, formatShortPoints, initials, selfDetail } from '../../(utils)/ranking';

interface RankingSheetProps {
    open: boolean;
    onClose: () => void;
}

const PODIUM_STYLES: Record<number, { column: string; avatar: string; step: string }> = {
    1: {
        column: 'order-2',
        avatar: 'size-[54px] border-soft-gold text-[17px]',
        step: 'h-[72px] bg-soft-gold text-matte-black',
    },
    2: {
        column: 'order-1',
        avatar: 'size-11 border-champagne-dark/40 text-[15px] dark:border-white/15',
        step: 'h-[54px] bg-champagne-dark/60 text-matte-black dark:bg-champagne-dark/50 dark:text-snow-white',
    },
    3: {
        column: 'order-3',
        avatar: 'size-11 border-champagne-dark/40 text-[15px] dark:border-white/15',
        step: 'h-[42px] bg-champagne text-matte-black dark:bg-champagne-dark/25 dark:text-snow-white',
    },
};

function formatUpdatedAt(timestamp: number) {
    return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(timestamp);
}

function Podium({ entries }: { entries: GuestRankingEntryDTO[] }) {
    return (
        <div className="mt-[18px] flex items-end justify-center gap-2">
            {entries.map(entry => {
                const style = PODIUM_STYLES[entry.position];

                return (
                    <div
                        key={entry.position}
                        className={cn('flex min-w-0 flex-1 flex-col items-center gap-1.5', style.column)}
                    >
                        <span
                            aria-hidden="true"
                            className={cn(
                                'grid place-items-center rounded-full border-2 bg-white font-bold text-matte-black dark:bg-matte-black-contrast dark:text-snow-white',
                                style.avatar,
                            )}
                        >
                            {initials(entry.name)}
                        </span>
                        <span className="max-w-full truncate text-xs font-semibold text-matte-black dark:text-snow-white">
                            {entry.name}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400">
                            {formatShortPoints(entry.points)}
                        </span>
                        <span
                            className={cn(
                                'grid w-full place-items-center rounded-t-xl text-lg font-extrabold',
                                style.step,
                            )}
                        >
                            <span>
                                {entry.position}
                                <span className="sr-only">º lugar</span>
                            </span>
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

function SelfRow({ me, isFinished }: { me: GuestRankingSelfDTO; isFinished: boolean }) {
    return (
        <>
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-matte-black font-bold text-soft-gold dark:bg-soft-gold dark:text-matte-black">
                {formatPosition(me.position)}
            </span>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-matte-black dark:text-snow-white">
                    Você · {me.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{selfDetail(me, isFinished)}</p>
            </div>
        </>
    );
}

export default function RankingSheet({ open, onClose }: RankingSheetProps) {
    const titleId = useId();
    const { guestId } = useEvent();
    const { data: ranking, isPending, isFetching, refetch, dataUpdatedAt } = useGuestChallengeRanking(open);
    const [isMounted, setIsMounted] = useState(false);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setIsMounted(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    useEffect(() => {
        if (!open) return;

        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
            previouslyFocused?.focus();
        };
    }, [open, onClose]);

    const isVisible = open && isMounted;

    useEffect(() => {
        if (isVisible) closeButtonRef.current?.focus({ preventScroll: true });
    }, [isVisible]);

    const me = ranking?.me;
    const podium = ranking?.top.filter(entry => entry.position <= PODIUM_SIZE) ?? [];
    const rest = ranking?.top.filter(entry => entry.position > PODIUM_SIZE) ?? [];
    const showJoinHint = !!ranking?.enabled && !me && !guestId && ranking.state !== 'finished';

    return (
        <div
            className={cn(
                'fixed inset-0 z-[60]',
                isVisible ? 'visible' : 'invisible transition-[visibility] duration-300',
            )}
        >
            <div
                aria-hidden="true"
                onClick={onClose}
                className={cn(
                    'absolute inset-0 bg-matte-black/55 transition-opacity duration-300',
                    isVisible ? 'opacity-100' : 'opacity-0',
                )}
            />

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className={cn(
                    'absolute inset-x-0 bottom-0 mx-auto flex max-h-[85dvh] max-w-md flex-col rounded-t-3xl bg-snow-white px-4 pt-2.5 transition-transform duration-300 ease-out dark:bg-matte-black',
                    isVisible ? 'translate-y-0' : 'translate-y-full',
                )}
            >
                <div
                    aria-hidden="true"
                    className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-champagne-dark/40 dark:bg-white/20"
                />

                <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="text-[19px] font-bold text-matte-black dark:text-snow-white"
                        >
                            {ranking?.state === 'finished' ? 'Ranking final' : 'Ranking'}
                        </h2>
                        {dataUpdatedAt > 0 && (
                            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                                Atualizado às {formatUpdatedAt(dataUpdatedAt)}
                            </p>
                        )}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => refetch()}
                            disabled={isFetching}
                            aria-label="Atualizar ranking"
                            className="grid size-9 place-items-center rounded-full bg-champagne text-matte-black touch-manipulation disabled:opacity-60 dark:bg-matte-black-contrast dark:text-snow-white"
                        >
                            <RefreshIcon className={cn('size-4', isFetching && 'animate-spin')} />
                        </button>
                        <button
                            type="button"
                            ref={closeButtonRef}
                            onClick={onClose}
                            aria-label="Fechar ranking"
                            className="grid size-9 place-items-center rounded-full bg-champagne text-matte-black touch-manipulation dark:bg-matte-black-contrast dark:text-snow-white"
                        >
                            <CloseIcon className="size-4" />
                        </button>
                    </div>
                </div>

                <div className="-mx-4 mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
                    {isPending ? (
                        <div className="mt-3 h-48 w-full animate-pulse rounded-[14px] bg-gray-200 dark:bg-white/10" />
                    ) : !ranking?.enabled ? (
                        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
                            Os desafios estão desligados.
                        </p>
                    ) : (
                        <>
                            {ranking.prize && (
                                <div className="mt-3 flex items-center gap-2.5 rounded-[14px] bg-matte-black p-3 text-snow-white dark:bg-matte-black-contrast">
                                    <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-soft-gold text-matte-black">
                                        <GiftIcon />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-bold tracking-[0.05em] text-soft-gold">
                                            PRÊMIO
                                        </p>
                                        <p className="break-words text-[13px]">{ranking.prize}</p>
                                    </div>
                                </div>
                            )}

                            {podium.length === 0 ? (
                                <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                    Ninguém pontuou ainda. Seja o primeiro!
                                </p>
                            ) : (
                                <Podium entries={podium} />
                            )}

                            {rest.length > 0 && (
                                <ol className="overflow-hidden rounded-[14px] border border-champagne bg-white dark:border-white/10 dark:bg-matte-black-contrast">
                                    {rest.map(entry => {
                                        const isMe = !!me?.position && entry.position === me.position;

                                        return (
                                            <li
                                                key={entry.position}
                                                className={cn(
                                                    'flex items-center gap-3 border-b border-champagne/70 px-3 py-2.5 text-[13px] text-matte-black last:border-b-0 dark:border-white/5 dark:text-snow-white',
                                                    isMe &&
                                                        'bg-champagne/60 font-semibold dark:bg-soft-gold-dark/20',
                                                )}
                                            >
                                                <span className="w-[22px] font-bold text-soft-gold-dark dark:text-soft-gold">
                                                    {entry.position}º
                                                </span>
                                                <span className="min-w-0 flex-1 truncate">
                                                    {entry.name}
                                                    {isMe && ' (você)'}
                                                </span>
                                                <span className="whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                                                    {formatShortPoints(entry.points)}
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ol>
                            )}
                        </>
                    )}
                </div>

                {(me || showJoinHint) && (
                    <div
                        className="-mx-4 flex items-center gap-3 border-t border-champagne bg-white px-4 pt-3 dark:border-white/10 dark:bg-matte-black-contrast"
                        style={{ paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}
                    >
                        {me ? (
                            <SelfRow me={me} isFinished={ranking?.state === 'finished'} />
                        ) : (
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                Toque em Participar na tela inicial para entrar no ranking.
                            </p>
                        )}
                    </div>
                )}

                {!me && !showJoinHint && <div style={{ height: 'env(safe-area-inset-bottom)' }} />}
            </div>
        </div>
    );
}
