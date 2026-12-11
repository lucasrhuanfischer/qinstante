import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import FindMemoryByIdErrors from './findMemoryById.error';
import { FindMemoryByIdService } from './findMemoryById.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';

describe('FindMemoryByIdService', () => {
  let service: FindMemoryByIdService;

  const memoryRepoMock = new FakeMemoryRepository();
  const eventRepoMock = new FakeEventRepository();

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId });
  const memory = fakeMemory({ eventId: event.id.toValue() });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FindMemoryByIdService,
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
      ],
    }).compile();

    service = module.get<FindMemoryByIdService>(FindMemoryByIdService);
    jest.resetAllMocks();
  });

  it('should return a memory of an event owned by the user', async () => {
    memoryRepoMock.findCompleteById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(event);

    const result = await service.execute({ id: memory.id.toValue(), userId: ownerId, isAdmin: false });

    expect(result).toBe(memory);
    expect(eventRepoMock.findById).toHaveBeenCalledWith(memory.eventId);
  });

  it('should throw MemoryNotFound when the event belongs to another user', async () => {
    memoryRepoMock.findCompleteById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ id: memory.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(FindMemoryByIdErrors.MemoryNotFound);
  });

  it('should let an admin read a memory of any event', async () => {
    memoryRepoMock.findCompleteById.mockResolvedValueOnce(memory);

    const result = await service.execute({
      id: memory.id.toValue(),
      userId: faker.string.uuid(),
      isAdmin: true,
    });

    expect(result).toBe(memory);
    expect(eventRepoMock.findById).not.toHaveBeenCalled();
  });

  it('should throw MemoryNotFound when the memory does not exist', async () => {
    memoryRepoMock.findCompleteById.mockResolvedValueOnce(null);

    await expect(service.execute({ id: faker.string.uuid(), userId: ownerId })).rejects.toThrow(
      FindMemoryByIdErrors.MemoryNotFound,
    );
  });
});
