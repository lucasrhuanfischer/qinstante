import { AxiosInstance } from 'axios';
import { BaseService } from '@/lib/baseService';
import { UpdateResponse } from '@/shared/types/utils';
import { FindEventGuestCountResponse, IdentifyEventGuestRequest, IdentifyEventGuestResponse } from './types';

export default class EventGuestService extends BaseService {
    private readonly baseUrl = '/event-guest';

    constructor(private readonly client: AxiosInstance) {
        super();
    }

    async identify(dto: IdentifyEventGuestRequest): Promise<IdentifyEventGuestResponse> {
        const { data } = await this.client.post<IdentifyEventGuestResponse>(`${this.baseUrl}/identify`, dto);
        return data;
    }

    async countByEvent(eventId: string): Promise<FindEventGuestCountResponse> {
        const { data } = await this.client.get<FindEventGuestCountResponse>(`/event/${eventId}/guest-count`);
        return data;
    }

    async disqualify(id: string, disqualified: boolean): Promise<UpdateResponse> {
        const { data } = await this.client.put<UpdateResponse>(`${this.baseUrl}/${id}/disqualification`, {
            disqualified,
        });
        return data;
    }
}
