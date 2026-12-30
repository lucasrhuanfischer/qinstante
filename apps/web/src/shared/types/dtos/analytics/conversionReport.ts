import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from './siteInteraction';

export interface ConversionTotalsDTO {
    visits: number;
    createEventSessions: number;
    createEventClicks: number;
    accounts: number;
    events: number;
    paidEvents: number;
    unpaidEvents: number;
    freeEvents: number;
}

export interface ConversionDayDTO extends ConversionTotalsDTO {
    date: string;
}

export interface InteractionCountDTO {
    type: SiteInteractionTypeEnum;
    source: SiteInteractionSourceEnum;
    sessions: number;
    total: number;
}

export interface ConversionReportDTO {
    totals: ConversionTotalsDTO;
    days: ConversionDayDTO[];
    interactions: InteractionCountDTO[];
}
