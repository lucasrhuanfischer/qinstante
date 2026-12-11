import { BaseDTO } from '../../utils';
import { ChallengeModeEnum } from './event';

export interface ChallengeDTO extends BaseDTO {
    eventId: string;
    title: string;
}

export type ChallengeWindowState = 'not_started' | 'active' | 'finished';

export interface ChallengeListItemDTO {
    id: string;
    title: string;
    completed: boolean;
}

export interface CurrentChallengeDTO {
    enabled: boolean;
    mode: ChallengeModeEnum;
    state: ChallengeWindowState;
    startAt: string;
    identified: boolean;
    challenge: { id: string; title: string } | null;
    list: ChallengeListItemDTO[];
    completed: number;
    total: number;
}

export interface GuestRankingEntryDTO {
    position: number;
    name: string;
    points: number;
}

export interface GuestRankingSelfDTO {
    position: number | null;
    points: number;
    name: string;
    pointsToPodium: number | null;
}

export interface GuestChallengeRankingDTO {
    enabled: boolean;
    state: ChallengeWindowState;
    prize: string | null;
    top: GuestRankingEntryDTO[];
    me: GuestRankingSelfDTO | null;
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
