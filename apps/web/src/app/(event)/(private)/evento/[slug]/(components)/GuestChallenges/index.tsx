'use client';

import useEvent from '@/shared/context/EventContext';
import { GuestIdentity } from '../GuestIdentity';
import { ChallengeCard } from '../ChallengeCard';

interface GuestChallengesProps {
    hidden?: boolean;
}

export function GuestChallenges({ hidden = false }: GuestChallengesProps) {
    const { event, guestId } = useEvent();

    if (hidden || !event?.challengesEnabled) return null;

    return guestId ? <ChallengeCard /> : <GuestIdentity />;
}
