import { Test, TestingModule } from '@nestjs/testing';
import { startOfDay } from 'date-fns';

import { AnonymizeExpiredEventGuestsService } from './anonymizeExpiredEventGuests.service';

import { IEventGuestRepositorySymbol } from '@/module/event/repositories/eventGuest.repository.interface';
import { FakeEventGuestRepository } from '@/module/event/repositories/tests/repositories/fakeEventGuest.repository';

describe('AnonymizeExpiredEventGuestsService', () => {
  let service: AnonymizeExpiredEventGuestsService;

  const eventGuestRepoMock = new FakeEventGuestRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnonymizeExpiredEventGuestsService,
        { provide: IEventGuestRepositorySymbol, useValue: eventGuestRepoMock },
      ],
    }).compile();

    service = module.get<AnonymizeExpiredEventGuestsService>(AnonymizeExpiredEventGuestsService);
    jest.clearAllMocks();
  });

  it('should anonymize guests of events whose access ended before the start of the given day', async () => {
    const now = new Date('2026-12-10T15:30:00');

    eventGuestRepoMock.anonymizeExpired.mockResolvedValueOnce(4);

    const result = await service.execute(now);

    expect(result).toBe(4);
    expect(eventGuestRepoMock.anonymizeExpired).toHaveBeenCalledWith(startOfDay(now));
  });

  it('should use the current date when none is given', async () => {
    eventGuestRepoMock.anonymizeExpired.mockResolvedValueOnce(0);

    await service.execute();

    expect(eventGuestRepoMock.anonymizeExpired).toHaveBeenCalledWith(startOfDay(new Date()));
  });
});
