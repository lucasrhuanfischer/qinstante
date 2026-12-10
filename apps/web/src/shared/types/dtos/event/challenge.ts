import { BaseDTO } from '../../utils';

export interface ChallengeDTO extends BaseDTO {
    eventId: string;
    title: string;
}

export type ChallengeWindowState = 'not_started' | 'active' | 'finished';

export interface CurrentChallengeDTO {
    enabled: boolean;
    state: ChallengeWindowState;
    startAt: string;
    identified: boolean;
    challenge: { id: string; title: string } | null;
    completed: number;
    total: number;
}

export interface GuestRankingEntryDTO {
    position: number;
    name: string;
    points: number;
}

export interface GuestChallengeRankingDTO {
    enabled: boolean;
    state: ChallengeWindowState;
    prize: string | null;
    top: GuestRankingEntryDTO[];
    me: { position: number | null; points: number } | null;
}

export interface OrganizerRankingEntryDTO {
    guestId: string;
    name: string;
    points: number;
    position: number | null;
    phone: string | null;
    disqualified: boolean;
}

export interface OrganizerChallengeRankingDTO {
    enabled: boolean;
    prize: string | null;
    participants: OrganizerRankingEntryDTO[];
}
