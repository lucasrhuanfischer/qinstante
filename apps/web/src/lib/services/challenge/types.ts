import {
    ChallengeDTO,
    CurrentChallengeDTO,
    GuestChallengeRankingDTO,
    OrganizerChallengeRankingDTO,
} from '@/shared/types/dtos';

export interface SaveChallengeRequest {
    title: string;
}

export interface UpdateChallengePrizeRequest {
    prize: string | null;
}

export interface ListChallengesResponse {
    data: ChallengeDTO[];
}

export interface CreateChallengeResponse {
    data: ChallengeDTO;
}

export interface FindOrganizerChallengeRankingResponse {
    data: OrganizerChallengeRankingDTO;
}

export interface FindCurrentChallengeResponse {
    data: CurrentChallengeDTO;
}

export interface FindGuestChallengeRankingResponse {
    data: GuestChallengeRankingDTO;
}
