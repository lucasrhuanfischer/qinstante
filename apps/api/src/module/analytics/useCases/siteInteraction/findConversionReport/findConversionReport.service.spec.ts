import FindConversionReportErrors from './findConversionReport.error';
import { FindConversionReportService } from './findConversionReport.service';

import { FakeSiteInteractionRepository } from '@/module/analytics/repositories/tests/repositories/fakeSiteInteraction.repository';

describe('FindConversionReportService', () => {
  const siteInteractionRepo = new FakeSiteInteractionRepository();
  const service = new FindConversionReportService(siteInteractionRepo);

  beforeEach(() => {
    jest.clearAllMocks();
    siteInteractionRepo.countInteractions.mockResolvedValue([]);
    siteInteractionRepo.sumInteractions.mockResolvedValue({
      visits: 9,
      createEventSessions: 3,
      createEventClicks: 4,
    });
    siteInteractionRepo.sumInteractionsByDay.mockResolvedValue([
      { date: '2026-12-01', visits: 5, createEventSessions: 1, createEventClicks: 1 },
      { date: '2026-12-02', visits: 5, createEventSessions: 2, createEventClicks: 3 },
    ]);
    siteInteractionRepo.countAccountsByDay.mockResolvedValue([{ date: '2026-12-02', accounts: 2 }]);
    siteInteractionRepo.countEventsByDay.mockResolvedValue([
      { date: '2026-12-02', events: 3, paidEvents: 1, unpaidEvents: 1, freeEvents: 1 },
      { date: '2026-12-03', events: 1, paidEvents: 0, unpaidEvents: 1, freeEvents: 0 },
    ]);
  });

  it('should merge every source by day, newest first, and total the period', async () => {
    const report = await service.execute({
      startDate: '2026-12-01T03:00:00.000Z',
      endDate: '2026-12-03T03:00:00.000Z',
    });

    expect(report.days.map(({ date }) => date)).toEqual(['2026-12-03', '2026-12-02', '2026-12-01']);
    expect(report.days[1]).toEqual({
      date: '2026-12-02',
      visits: 5,
      createEventSessions: 2,
      createEventClicks: 3,
      accounts: 2,
      events: 3,
      paidEvents: 1,
      unpaidEvents: 1,
      freeEvents: 1,
    });
    expect(report.totals).toEqual({
      visits: 9,
      createEventSessions: 3,
      createEventClicks: 4,
      accounts: 2,
      events: 4,
      paidEvents: 1,
      unpaidEvents: 2,
      freeEvents: 1,
    });
  });

  it('should cover whole days in Brasília time', async () => {
    await service.execute({ startDate: '2026-12-01T03:00:00.000Z', endDate: '2026-12-01T03:00:00.000Z' });

    expect(siteInteractionRepo.sumInteractions).toHaveBeenCalledWith({
      start: new Date('2026-12-01T03:00:00.000Z'),
      end: new Date('2026-12-02T02:59:59.999Z'),
    });
  });

  it('should reject an end date before the start date', async () => {
    await expect(
      service.execute({ startDate: '2026-12-02T03:00:00.000Z', endDate: '2026-12-01T03:00:00.000Z' }),
    ).rejects.toThrow(FindConversionReportErrors.InvalidPeriod);
  });

  it('should reject a period longer than a year', async () => {
    await expect(
      service.execute({ startDate: '2025-01-01T03:00:00.000Z', endDate: '2026-12-01T03:00:00.000Z' }),
    ).rejects.toThrow(FindConversionReportErrors.PeriodTooLong);
  });
});
