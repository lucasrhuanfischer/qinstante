import { BaseDTO } from '../../utils';

export interface EventGuestDTO extends BaseDTO {
    eventId: string;
    name: string;
}

export interface EventGuestCountDTO {
    identified: number;
}
