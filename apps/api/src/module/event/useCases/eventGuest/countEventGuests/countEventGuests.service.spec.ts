import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import CountEventGuestsErrors from './countEventGuests.error';
import { CountEventGuestsService } from './countEventGuests.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IEventGuestRepositorySymbol } from '@/module/event/repositories/eventGuest.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeEventGuestRepository } from '@/module/event/repositories/tests/repositories/fakeEventGuest.repository';

describe('CountEventGuestsService', () => {
  let service: CountEventGuestsService;

  const eventRepoMock = new FakeEventRepository();
  const eventGuestRepoMock = new FakeEventGuestRepository();

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId });
  const eventId = event.id.toValue();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CountEventGuestsService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IEventGuestRepositorySymbol, useValue: eventGuestRepoMock },
      ],
    }).compile();

    service = module.get(CountEventGuestsService);

    jest.resetAllMocks();

    eventGuestRepoMock.countByEvent.mockResolvedValue(23);
  });

  it('should count the identified guests for the owner', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    const result = await service.execute({ eventId, userId: ownerId, isAdmin: false });

    expect(result).toEqual({ identified: 23 });
    expect(eventRepoMock.findById).toHaveBeenCalledWith(eventId);
    expect(eventGuestRepoMock.countByEvent).toHaveBeenCalledWith(event.id);
  });

  it('should throw EventNotFound when the event belongs to another organizer', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(service.execute({ eventId, userId: faker.string.uuid(), isAdmin: false })).rejects.toThrow(
      CountEventGuestsErrors.EventNotFound,
    );

    expect(eventGuestRepoMock.countByEvent).not.toHaveBeenCalled();
  });

  it('should throw EventNotFound when the event does not exist', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ eventId, userId: ownerId, isAdmin: true })).rejects.toThrow(
      CountEventGuestsErrors.EventNotFound,
    );

    expect(eventGuestRepoMock.countByEvent).not.toHaveBeenCalled();
  });

  it('should let an admin count the guests of any event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    const result = await service.execute({ eventId, userId: faker.string.uuid(), isAdmin: true });

    expect(result).toEqual({ identified: 23 });
  });
});
