import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import FindEventByIdErrors from './findEventById.error';
import { FindEventByIdService } from './findEventById.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';

describe('FindEventByIdService', () => {
  let service: FindEventByIdService;

  const eventRepoMock = new FakeEventRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FindEventByIdService, { provide: IEventRepositorySymbol, useValue: eventRepoMock }],
    }).compile();

    service = module.get<FindEventByIdService>(FindEventByIdService);
    jest.resetAllMocks();
  });

  it('should return the event to its owner', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    const result = await service.execute({ id: event.id.toValue(), userId: event.userId.toValue() });

    expect(result).toBe(event);
    expect(eventRepoMock.findCompleteById).toHaveBeenCalledWith(event.id.toValue());
  });

  it('should throw NotFound when the event belongs to another user', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ id: event.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(FindEventByIdErrors.NotFound);
  });

  it('should let an admin read an event of another user', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    const result = await service.execute({
      id: event.id.toValue(),
      userId: faker.string.uuid(),
      isAdmin: true,
    });

    expect(result).toBe(event);
  });

  it('should throw NotFound when the event does not exist', async () => {
    eventRepoMock.findCompleteById.mockResolvedValueOnce(null);

    await expect(service.execute({ id: faker.string.uuid(), isAdmin: true })).rejects.toThrow(
      FindEventByIdErrors.NotFound,
    );
  });
});
