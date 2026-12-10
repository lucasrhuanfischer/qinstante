'use client';

import { ReloadOutlined, TrophyOutlined } from '@ant-design/icons';
import { Button, Modal } from '@/shared/components/ui';
import useEvent from '@/shared/context/EventContext';
import { useGuestChallengeRanking } from '@/shared/hooks';
import { cn } from '@/shared/utils/helpers/cn';

interface RankingModalProps {
    open: boolean;
    onClose: () => void;
}

function points(value: number) {
    return value === 1 ? '1 ponto' : `${value} pontos`;
}

export default function RankingModal({ open, onClose }: RankingModalProps) {
    const { guestId } = useEvent();
    const { data: ranking, isPending, isFetching, refetch } = useGuestChallengeRanking(open);

    const me = ranking?.me;
    const isMeInTop = !!me?.position && !!ranking?.top.some(entry => entry.position === me.position);

    return (
        <Modal
            open={open}
            onClose={onClose}
            hideActions
            title={ranking?.state === 'finished' ? 'Ranking final' : 'Ranking'}
            className="max-w-[calc(100vw-2rem)]"
        >
            <div className="flex w-full flex-col gap-4">
                {isPending ? (
                    <div className="h-48 w-full animate-pulse rounded-lg bg-gray-200 dark:bg-white/10" />
                ) : !ranking?.enabled ? (
                    <p className="text-sm text-gray-700 dark:text-white/80">Os desafios estão desligados.</p>
                ) : (
                    <>
                        {ranking.prize && (
                            <div className="flex items-start gap-2 rounded-lg border border-soft-gold/40 bg-champagne/40 p-3 dark:border-soft-gold-dark/50 dark:bg-soft-gold-dark/10">
                                <TrophyOutlined className="mt-0.5 text-soft-gold dark:text-soft-gold-dark" />
                                <p className="break-words text-sm text-matte-black dark:text-snow-white">
                                    {ranking.prize}
                                </p>
                            </div>
                        )}

                        {ranking.top.length === 0 ? (
                            <p className="text-sm text-gray-700 dark:text-white/80">
                                Ninguém pontuou ainda. Seja o primeiro!
                            </p>
                        ) : (
                            <ol className="flex flex-col divide-y divide-gray-200 rounded-lg border border-gray-200 dark:divide-white/10 dark:border-white/15">
                                {ranking.top.map(entry => {
                                    const isMe = isMeInTop && entry.position === me?.position;

                                    return (
                                        <li
                                            key={entry.position}
                                            className={cn(
                                                'flex items-center gap-3 px-3 py-2 text-sm text-matte-black dark:text-snow-white',
                                                isMe &&
                                                    'bg-champagne/60 font-semibold dark:bg-soft-gold-dark/20',
                                            )}
                                        >
                                            <span className="w-8 font-bold text-soft-gold dark:text-soft-gold-dark">
                                                {entry.position}º
                                            </span>
                                            <span className="flex-1 truncate">
                                                {entry.name}
                                                {isMe && ' (você)'}
                                            </span>
                                            <span className="whitespace-nowrap">{points(entry.points)}</span>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}

                        {me && !isMeInTop && (
                            <p className="text-sm text-gray-700 dark:text-white/80">
                                {me.position
                                    ? `Sua posição: ${me.position}º, com ${points(me.points)}.`
                                    : 'Você ainda não pontuou.'}
                            </p>
                        )}

                        {!me && !guestId && ranking?.state !== 'finished' && (
                            <p className="text-sm text-gray-700 dark:text-white/80">
                                Informe seu nome e telefone na tela de envio para participar.
                            </p>
                        )}
                    </>
                )}

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button type="secondary" onClick={onClose} className="w-full sm:w-auto sm:px-6">
                        Fechar
                    </Button>
                    <Button
                        type="primary"
                        onClick={() => refetch()}
                        loading={isFetching}
                        disabled={isFetching}
                        className="w-full gap-2 sm:w-auto sm:px-6"
                    >
                        <ReloadOutlined /> Atualizar
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
