import { EventGuestDTO } from '@/shared/types/dtos';
import { EventTokenDTO } from '@/shared/types/dtos/user/auth';

export interface IdentifyEventGuestRequest {
    name: string;
    phone: string;
    acceptedTerms: boolean;
}

export interface IdentifyEventGuestResponse {
    data: EventGuestDTO;
    meta: {
        token: EventTokenDTO;
        returning: boolean;
    };
}
