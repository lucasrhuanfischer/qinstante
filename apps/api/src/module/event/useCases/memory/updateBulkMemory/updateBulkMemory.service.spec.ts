import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import UpdateBulkMemoryErrors from './updateBulkMemory.error';
import { UpdateBulkMemoryService } from './updateBulkMemory.service';

import { UpdateMemoryService } from '../updateMemory/updateMemory.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';

describe('UpdateBulkMemoryService', () => {
  let service: UpdateBulkMemoryService;

  const memoryRepoMock = new FakeMemoryRepository();
  const eventRepoMock = new FakeEventRepository();
  const updateMemoryMock = { execute: jest.fn() };

  const ownerId = faker.string.uuid();
  const ownedEvent = fakeEvent({ userId: ownerId });
  const ownedMemory = () => fakeMemory({ eventId: ownedEvent.id.toValue() });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateBulkMemoryService,
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: UpdateMemoryService, useValue: updateMemoryMock },
      ],
    }).compile();

    service = module.get<UpdateBulkMemoryService>(UpdateBulkMemoryService);

    jest.resetAllMocks();

    eventRepoMock.findByIds.mockResolvedValue([ownedEvent]);
    updateMemoryMock.execute.mockImplementation(async ({ id }) => id);
  });

  it('should update every memory of events owned by the user', async () => {
    const memories = [ownedMemory(), ownedMemory()];

    memoryRepoMock.findAllByIds.mockResolvedValueOnce(memories);

    const result = await service.execute({
      memories: memories.map(({ id }) => ({ id: id.toValue(), hidden: true })),
      userId: ownerId,
      isAdmin: false,
    });

    expect(result).toEqual(memories.map(({ id }) => id.toValue()));
    expect(eventRepoMock.findByIds).toHaveBeenCalledWith([ownedEvent.id.toValue()]);
    expect(updateMemoryMock.execute).toHaveBeenCalledTimes(2);
    expect(updateMemoryMock.execute).toHaveBeenCalledWith(
      expect.objectContaining({ hidden: true, userId: ownerId, isAdmin: false }),
    );
  });

  it('should throw MemoriesNotFound and update nothing when one memory belongs to another user', async () => {
    const otherEvent = fakeEvent();
    const own = ownedMemory();
    const foreign = fakeMemory({ eventId: otherEvent.id.toValue() });

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([own, foreign]);
    eventRepoMock.findByIds.mockResolvedValueOnce([ownedEvent, otherEvent]);

    await expect(
      service.execute({
        memories: [own, foreign].map(({ id }) => ({ id: id.toValue(), hidden: true })),
        userId: ownerId,
        isAdmin: false,
      }),
    ).rejects.toThrow(UpdateBulkMemoryErrors.MemoriesNotFound);

    expect(updateMemoryMock.execute).not.toHaveBeenCalled();
  });

  it('should throw MemoriesNotFound and update nothing when a memory does not exist', async () => {
    const own = ownedMemory();

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([own]);

    await expect(
      service.execute({
        memories: [{ id: own.id.toValue() }, { id: faker.string.uuid() }],
        userId: ownerId,
        isAdmin: false,
      }),
    ).rejects.toThrow(UpdateBulkMemoryErrors.MemoriesNotFound);

    expect(updateMemoryMock.execute).not.toHaveBeenCalled();
  });

  it('should throw MemoriesNotFound when the event of a memory no longer exists', async () => {
    const own = ownedMemory();

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([own]);
    eventRepoMock.findByIds.mockResolvedValueOnce([]);

    await expect(
      service.execute({ memories: [{ id: own.id.toValue() }], userId: ownerId, isAdmin: false }),
    ).rejects.toThrow(UpdateBulkMemoryErrors.MemoriesNotFound);

    expect(updateMemoryMock.execute).not.toHaveBeenCalled();
  });

  it('should throw MaxMemoryIdsToUpdateExceeded above 30 memories', async () => {
    const memories = Array.from({ length: 31 }, () => ({ id: faker.string.uuid() }));

    await expect(service.execute({ memories, userId: ownerId, isAdmin: false })).rejects.toThrow(
      UpdateBulkMemoryErrors.MaxMemoryIdsToUpdateExceeded,
    );

    expect(memoryRepoMock.findAllByIds).not.toHaveBeenCalled();
  });

  it('should let an admin update memories of any event', async () => {
    const memory = ownedMemory();

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([memory]);

    await service.execute({
      memories: [{ id: memory.id.toValue(), hidden: true }],
      userId: faker.string.uuid(),
      isAdmin: true,
    });

    expect(eventRepoMock.findByIds).not.toHaveBeenCalled();
    expect(updateMemoryMock.execute).toHaveBeenCalledWith(expect.objectContaining({ isAdmin: true }));
  });
});
