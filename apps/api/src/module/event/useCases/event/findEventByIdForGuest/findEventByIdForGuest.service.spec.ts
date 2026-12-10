import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import FindEventByIdForGuestErrors from './findEventByIdForGuest.error';
import { FindEventByIdForGuestService } from './findEventByIdForGuest.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';

describe('FindEventByIdForGuestService', () => {
  let service: FindEventByIdForGuestService;

  const eventRepoMock = new FakeEventRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FindEventByIdForGuestService, { provide: IEventRepositorySymbol, useValue: eventRepoMock }],
    }).compile();

    service = module.get<FindEventByIdForGuestService>(FindEventByIdForGuestService);
    jest.resetAllMocks();
  });

  it('should return the event of the guest token', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    const result = await service.execute({ id: event.id.toValue(), guestEventId: event.id.toValue() });

    expect(result).toBe(event);
  });

  it('should throw NotFound when the id is not the event of the guest token', async () => {
    await expect(
      service.execute({ id: faker.string.uuid(), guestEventId: faker.string.uuid() }),
    ).rejects.toThrow(FindEventByIdForGuestErrors.NotFound);

    expect(eventRepoMock.findCompleteById).not.toHaveBeenCalled();
  });

  it('should throw NotFound when the event does not exist', async () => {
    const id = faker.string.uuid();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(null);

    await expect(service.execute({ id, guestEventId: id })).rejects.toThrow(
      FindEventByIdForGuestErrors.NotFound,
    );
  });
});
