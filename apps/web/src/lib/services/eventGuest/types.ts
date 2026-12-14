import { EventGuestCountDTO, EventGuestDTO, EventGuestLookupDTO } from '@/shared/types/dtos';
import { EventTokenDTO } from '@/shared/types/dtos/user/auth';

export interface IdentifyEventGuestRequest {
    phone: string;
    name?: string;
    acceptedTerms?: boolean;
}

export interface LookupEventGuestResponse {
    data: EventGuestLookupDTO;
}

export interface IdentifyEventGuestResponse {
    data: EventGuestDTO;
    meta: {
        token: EventTokenDTO;
        returning: boolean;
    };
}

export interface FindEventGuestCountResponse {
    data: EventGuestCountDTO;
}
