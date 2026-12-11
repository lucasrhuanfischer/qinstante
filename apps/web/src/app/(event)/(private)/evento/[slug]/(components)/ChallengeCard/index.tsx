'use client';

import { useEffect, useRef } from 'react';
import { useMemoryStore } from '@/shared/store/useMemory';
import { useCurrentChallenge } from '@/shared/hooks';
import { ChallengeModeEnum } from '@/shared/types/dtos';
import { formatDate } from '@/shared/utils';
import { CameraButton } from '../CameraButton';
import { CameraIcon, TrophyIcon } from '../GuestIcons';
import { ChallengeList } from '../ChallengeList';
import { ChallengeProgress, challengeCardClassName as cardClassName } from '../ChallengeProgress';

// Um segundo toque logo depois da troca pularia um desafio que o convidado nem chegou a ler.
const MIN_MS_BEFORE_SKIP = 500;

export function ChallengeCard() {
    const { currentQuery, skipMutation } = useCurrentChallenge();
    const { setChallenge, image } = useMemoryStore(state => ({
        setChallenge: state.setChallenge,
        image: state.image,
    }));

    const current = currentQuery.data;
    const currentChallengeId = current?.challenge?.id;
    const skipInFlightRef = useRef(false);
    const challengeShownAtRef = useRef(0);

    useEffect(() => {
        challengeShownAtRef.current = Date.now();
    }, [currentChallengeId]);

    if (currentQuery.isPending) {
        return <div className="h-[118px] w-full animate-pulse rounded-[14px] bg-gray-200 dark:bg-white/10" />;
    }

    if (!current?.enabled || current.state === 'finished') return null;

    const { state, challenge, completed, total } = current;

    if (state === 'not_started') {
        return (
            <div className={cardClassName}>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    Os desafios começam em {formatDate(current.startAt, { day: 'numeric', month: 'long' })}.
                </p>
            </div>
        );
    }

    if (!challenge) {
        return (
            <div className={cardClassName}>
                <p className="text-sm font-semibold text-matte-black dark:text-snow-white">
                    {total > 0 && completed >= total
                        ? 'Você completou todos os desafios!'
                        : 'Nenhum desafio por enquanto.'}
                </p>
            </div>
        );
    }

    if (current.mode === ChallengeModeEnum.LIST) {
        return <ChallengeList list={current.list} completed={completed} total={total} />;
    }

    const handleSkip = () => {
        if (skipInFlightRef.current || skipMutation.isPending) return;
        if (Date.now() - challengeShownAtRef.current < MIN_MS_BEFORE_SKIP) return;

        skipInFlightRef.current = true;
        skipMutation.mutate(challenge.id, {
            onSettled: () => {
                skipInFlightRef.current = false;
            },
        });
    };

    return (
        <div className={cardClassName}>
            <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.05em] text-soft-gold-dark dark:text-soft-gold">
                    <TrophyIcon className="size-3.5" /> Desafio {Math.min(completed + 1, total)} de {total}
                </p>
                <ChallengeProgress completed={completed} total={total} />
            </div>

            <p className="mb-2.5 mt-2 break-words text-[15px] font-semibold leading-snug text-matte-black dark:text-snow-white">
                {challenge.title}
            </p>

            <div className="flex items-center gap-2">
                <CameraButton
                    disabled={!!image || skipMutation.isPending}
                    onImageCapture={() => setChallenge(challenge)}
                    className="flex h-9 items-center gap-1.5 rounded-[10px] bg-matte-black px-3.5 text-[13px] font-semibold text-snow-white dark:bg-soft-gold dark:text-matte-black"
                >
                    <CameraIcon className="size-4" />
                    Fotografar desafio
                </CameraButton>
                <button
                    type="button"
                    onClick={handleSkip}
                    disabled={skipMutation.isPending}
                    className="min-h-9 px-2 text-[13px] font-semibold text-gray-500 touch-manipulation disabled:opacity-50 dark:text-gray-400"
                >
                    {skipMutation.isPending ? 'Pulando…' : 'Pular'}
                </button>
            </div>
        </div>
    );
}
