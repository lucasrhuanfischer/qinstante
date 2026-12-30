import SiteInteraction from '../domain/siteInteraction/siteInteraction';
import { InteractionCountDTO } from '../dto/conversionReport.dto';

import { IBaseRepository } from '@/shared/core/infra/repository.interface';

export interface ReportPeriod {
  start: Date;
  end: Date;
}

export interface InteractionTotals {
  visits: number;
  createEventSessions: number;
  createEventClicks: number;
}

export interface SalesTotals {
  events: number;
  paidEvents: number;
  unpaidEvents: number;
  freeEvents: number;
}

export type ByDay<T> = T & { date: string };

export interface ISiteInteractionRepository extends IBaseRepository<SiteInteraction> {
  countInteractions(period: ReportPeriod): Promise<InteractionCountDTO[]>;
  sumInteractions(period: ReportPeriod): Promise<InteractionTotals>;
  sumInteractionsByDay(period: ReportPeriod): Promise<ByDay<InteractionTotals>[]>;
  countAccountsByDay(period: ReportPeriod): Promise<ByDay<{ accounts: number }>[]>;
  countEventsByDay(period: ReportPeriod): Promise<ByDay<SalesTotals>[]>;
}

export const ISiteInteractionRepositorySymbol = Symbol('ISiteInteractionRepository');
