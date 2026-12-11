'use client';

import useEvent from '@/shared/context/EventContext';
import { GuestIdentity } from '../GuestIdentity';
import { ChallengeCard } from '../ChallengeCard';
import { RankingCard } from '../RankingCard';

interface GuestChallengesProps {
    hidden?: boolean;
}

export function GuestChallenges({ hidden = false }: GuestChallengesProps) {
    const { event, guestId } = useEvent();

    if (hidden || !event?.challengesEnabled) return null;

    return (
        <div className="flex flex-col gap-2.5 px-4 pt-3">
            {guestId ? (
                <>
                    <RankingCard />
                    <ChallengeCard />
                </>
            ) : (
                <GuestIdentity />
            )}
        </div>
    );
}
