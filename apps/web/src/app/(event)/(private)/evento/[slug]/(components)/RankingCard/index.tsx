'use client';

import { useGuestChallengeRanking } from '@/shared/hooks';
import { RankingButton } from '../RankingButton';
import { ChevronRightIcon } from '../GuestIcons';
import { formatPosition, rankingCardText } from '../../(utils)/ranking';

export function RankingCard() {
    const { data: ranking, isPending } = useGuestChallengeRanking(true);

    if (isPending) {
        return <div className="h-[62px] w-full animate-pulse rounded-[14px] bg-gray-200 dark:bg-white/10" />;
    }

    if (!ranking?.enabled) return null;

    const { title, detail } = rankingCardText(ranking);

    return (
        <RankingButton className="flex w-full items-center gap-3 rounded-[14px] border border-champagne bg-white px-3 py-2.5 text-left dark:border-white/10 dark:bg-matte-black-contrast">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-matte-black text-[15px] font-bold text-soft-gold dark:bg-soft-gold dark:text-matte-black">
                {formatPosition(ranking.me?.position ?? null)}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-matte-black dark:text-snow-white">{title}</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">{detail}</span>
            </span>
            <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-soft-gold-dark dark:text-soft-gold">
                Ranking <ChevronRightIcon className="size-3.5" />
            </span>
        </RankingButton>
    );
}
