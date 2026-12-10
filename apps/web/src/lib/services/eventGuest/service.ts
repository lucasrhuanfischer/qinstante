import { AxiosInstance } from 'axios';
import { BaseService } from '@/lib/baseService';
import { IdentifyEventGuestRequest, IdentifyEventGuestResponse } from './types';

export default class EventGuestService extends BaseService {
    private readonly baseUrl = '/event-guest';

    constructor(private readonly client: AxiosInstance) {
        super();
    }

    async identify(dto: IdentifyEventGuestRequest): Promise<IdentifyEventGuestResponse> {
        const { data } = await this.client.post<IdentifyEventGuestResponse>(`${this.baseUrl}/identify`, dto);
        return data;
    }
}
