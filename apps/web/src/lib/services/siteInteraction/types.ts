import {
    ConversionReportDTO,
    SiteInteractionSourceEnum,
    SiteInteractionTypeEnum,
} from '@/shared/types/dtos/analytics';

export interface RegisterSiteInteractionRequest {
    sessionId: string;
    type: SiteInteractionTypeEnum;
    source: SiteInteractionSourceEnum;
}

export interface FindConversionReportRequest {
    startDate: string;
    endDate: string;
}

export interface FindConversionReportResponse {
    data: ConversionReportDTO;
}
