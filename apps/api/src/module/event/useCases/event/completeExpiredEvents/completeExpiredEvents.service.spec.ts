import { Test, TestingModule } from '@nestjs/testing';
import { startOfDay } from 'date-fns';

import { CompleteExpiredEventsService } from './completeExpiredEvents.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';

describe('CompleteExpiredEventsService', () => {
  let service: CompleteExpiredEventsService;

  const eventRepoMock = new FakeEventRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompleteExpiredEventsService,
        {
          provide: IEventRepositorySymbol,
          useValue: eventRepoMock,
        },
      ],
    }).compile();

    service = module.get<CompleteExpiredEventsService>(CompleteExpiredEventsService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should complete events whose access ended before the start of the given day', async () => {
    const now = new Date('2026-10-30T15:30:00');

    eventRepoMock.completeExpired.mockResolvedValueOnce(3);

    const result = await service.execute(now);

    expect(result).toBe(3);
    expect(eventRepoMock.completeExpired).toHaveBeenCalledWith(startOfDay(now));
  });

  it('should use the current date when none is given', async () => {
    eventRepoMock.completeExpired.mockResolvedValueOnce(0);

    const result = await service.execute();

    expect(result).toBe(0);
    expect(eventRepoMock.completeExpired).toHaveBeenCalledWith(startOfDay(new Date()));
  });
});
