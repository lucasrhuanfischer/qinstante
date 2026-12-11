import { AxiosInstance } from 'axios';
import { BaseService } from '@/lib/baseService';
import { UpdateResponse } from '@/shared/types/utils';
import {
    CreateChallengeResponse,
    FindCurrentChallengeResponse,
    FindGuestChallengeRankingResponse,
    FindOrganizerChallengeRankingResponse,
    ListChallengesResponse,
    SaveChallengeRequest,
    UpdateChallengePrizeRequest,
} from './types';

export default class ChallengeService extends BaseService {
    constructor(private readonly client: AxiosInstance) {
        super();
    }

    async listByEvent(eventId: string): Promise<ListChallengesResponse> {
        const { data } = await this.client.get<ListChallengesResponse>(`/event/${eventId}/challenge`);
        return data;
    }

    async create(eventId: string, dto: SaveChallengeRequest): Promise<CreateChallengeResponse> {
        const { data } = await this.client.post<CreateChallengeResponse>(`/event/${eventId}/challenge`, dto);
        return data;
    }

    async update(eventId: string, id: string, dto: SaveChallengeRequest): Promise<UpdateResponse> {
        const { data } = await this.client.put<UpdateResponse>(`/event/${eventId}/challenge/${id}`, dto);
        return data;
    }

    async delete(eventId: string, id: string): Promise<void> {
        await this.client.delete<void>(`/event/${eventId}/challenge/${id}`);
    }

    async updatePrize(eventId: string, dto: UpdateChallengePrizeRequest): Promise<UpdateResponse> {
        const { data } = await this.client.put<UpdateResponse>(`/event/${eventId}/challenge-prize`, dto);
        return data;
    }

    async findOrganizerRanking(eventId: string): Promise<FindOrganizerChallengeRankingResponse> {
        const { data } = await this.client.get<FindOrganizerChallengeRankingResponse>(
            `/event/${eventId}/challenge-ranking`,
        );
        return data;
    }

    async findCurrent(): Promise<FindCurrentChallengeResponse> {
        const { data } = await this.client.get<FindCurrentChallengeResponse>('/challenge/current');
        return data;
    }

    async skip(id: string): Promise<FindCurrentChallengeResponse> {
        const { data } = await this.client.post<FindCurrentChallengeResponse>(`/challenge/${id}/skip`);
        return data;
    }

    async findRanking(): Promise<FindGuestChallengeRankingResponse> {
        const { data } = await this.client.get<FindGuestChallengeRankingResponse>('/challenge/ranking');
        return data;
    }
}
