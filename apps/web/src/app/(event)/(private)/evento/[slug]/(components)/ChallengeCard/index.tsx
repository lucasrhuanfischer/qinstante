'use client';

import { useEffect, useRef } from 'react';
import { TrophyOutlined } from '@ant-design/icons';
import { useMemoryStore } from '@/shared/store/useMemory';
import { useCurrentChallenge } from '@/shared/hooks';
import { formatDate } from '@/shared/utils';
import { CameraButton } from '../CameraButton';
import { RankingButton } from '../RankingButton';

// Um segundo toque logo depois da troca pularia um desafio que o convidado nem chegou a ler.
const MIN_MS_BEFORE_SKIP = 500;

const cardClassName =
    'flex w-full flex-col gap-3 rounded-lg border border-soft-gold/40 bg-snow-white p-4 dark:border-soft-gold-dark/50 dark:bg-matte-black';

export function ChallengeCard() {
    const { currentQuery, skipMutation } = useCurrentChallenge();
    const { setChallenge, image, isCapturing } = useMemoryStore(state => ({
        setChallenge: state.setChallenge,
        image: state.image,
        isCapturing: state.isCapturing,
    }));

    const current = currentQuery.data;
    const currentChallengeId = current?.challenge?.id;
    const skipInFlightRef = useRef(false);
    const challengeShownAtRef = useRef(0);

    useEffect(() => {
        challengeShownAtRef.current = Date.now();
    }, [currentChallengeId]);

    if (currentQuery.isPending) {
        return <div className="h-40 w-full animate-pulse rounded-lg bg-gray-200 dark:bg-white/10" />;
    }

    if (!current?.enabled || current.state === 'finished') return null;

    const { state, challenge, completed, total } = current;

    if (state === 'not_started') {
        return (
            <div className={cardClassName}>
                <p className="text-sm text-gray-700 dark:text-white/80">
                    Os desafios começam em {formatDate(current.startAt, { day: 'numeric', month: 'long' })}.
                </p>
                <RankingButton />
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
                <RankingButton />
            </div>
        );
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
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-soft-gold dark:text-soft-gold-dark">
                <TrophyOutlined /> Desafio {Math.min(completed + 1, total)} de {total}
            </p>
            <p className="break-words text-lg font-bold text-matte-black dark:text-snow-white">
                {challenge.title}
            </p>

            <CameraButton
                label="Tirar a foto do desafio"
                disabled={!!image || skipMutation.isPending}
                loading={isCapturing}
                onImageCapture={() => setChallenge(challenge)}
                className="p-4 text-base"
            />

            <div className="flex items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={handleSkip}
                    disabled={skipMutation.isPending}
                    className="min-h-10 px-2 text-sm font-semibold text-gray-600 underline touch-manipulation disabled:opacity-50 dark:text-white/70"
                >
                    {skipMutation.isPending ? 'Pulando…' : 'Pular'}
                </button>
                <RankingButton />
            </div>
        </div>
    );
}
