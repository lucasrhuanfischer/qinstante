import { Inject, Injectable } from '@nestjs/common';
import { differenceInDays } from 'date-fns';

import { FindConversionReportDTO } from './dto/findConversionReport.dto';
import FindConversionReportErrors from './findConversionReport.error';

import { ConversionDayDTO, ConversionReportDTO } from '@/module/analytics/dto/conversionReport.dto';
import {
  ISiteInteractionRepository,
  ISiteInteractionRepositorySymbol,
} from '@/module/analytics/repositories/siteInteraction.repository.interface';
import { endOfEventDay, startOfEventDay } from '@/shared/utils';

export const MAX_REPORT_DAYS = 366;

const EMPTY_TOTALS = {
  visits: 0,
  createEventSessions: 0,
  createEventClicks: 0,
  accounts: 0,
  events: 0,
  paidEvents: 0,
  unpaidEvents: 0,
  freeEvents: 0,
};

@Injectable()
export class FindConversionReportService {
  constructor(
    @Inject(ISiteInteractionRepositorySymbol)
    private readonly siteInteractionRepo: ISiteInteractionRepository,
  ) {}

  async execute({ startDate, endDate }: FindConversionReportDTO): Promise<ConversionReportDTO> {
    const period = { start: startOfEventDay(startDate), end: endOfEventDay(endDate) };

    if (period.end < period.start) {
      throw new FindConversionReportErrors.InvalidPeriod();
    }

    if (differenceInDays(period.end, period.start) >= MAX_REPORT_DAYS) {
      throw new FindConversionReportErrors.PeriodTooLong(MAX_REPORT_DAYS);
    }

    const [interactions, interactionTotals, interactionDays, accountDays, eventDays] = await Promise.all([
      this.siteInteractionRepo.countInteractions(period),
      this.siteInteractionRepo.sumInteractions(period),
      this.siteInteractionRepo.sumInteractionsByDay(period),
      this.siteInteractionRepo.countAccountsByDay(period),
      this.siteInteractionRepo.countEventsByDay(period),
    ]);

    const daysByDate = new Map<string, ConversionDayDTO>();

    for (const day of [...interactionDays, ...accountDays, ...eventDays]) {
      daysByDate.set(day.date, { ...EMPTY_TOTALS, ...daysByDate.get(day.date), ...day });
    }

    const days = [...daysByDate.values()].sort((a, b) => b.date.localeCompare(a.date));
    const sum = (key: keyof typeof EMPTY_TOTALS) => days.reduce((total, day) => total + day[key], 0);

    return {
      totals: {
        ...interactionTotals,
        accounts: sum('accounts'),
        events: sum('events'),
        paidEvents: sum('paidEvents'),
        unpaidEvents: sum('unpaidEvents'),
        freeEvents: sum('freeEvents'),
      },
      days,
      interactions,
    };
  }
}
