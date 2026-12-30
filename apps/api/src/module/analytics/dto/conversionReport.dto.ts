import { SiteInteractionSourceEnum, SiteInteractionTypeEnum } from '@/shared/types/analytics';

export class ConversionTotalsDTO {
  visits: number;
  createEventSessions: number;
  createEventClicks: number;
  accounts: number;
  events: number;
  paidEvents: number;
  unpaidEvents: number;
  freeEvents: number;
}

export class ConversionDayDTO extends ConversionTotalsDTO {
  date: string;
}

export class InteractionCountDTO {
  type: SiteInteractionTypeEnum;
  source: SiteInteractionSourceEnum;
  sessions: number;
  total: number;
}

export class ConversionReportDTO {
  totals: ConversionTotalsDTO;
  days: ConversionDayDTO[];
  interactions: InteractionCountDTO[];
}
