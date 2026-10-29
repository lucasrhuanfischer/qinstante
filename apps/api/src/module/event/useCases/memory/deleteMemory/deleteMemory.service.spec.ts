import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import DeleteMemoryErrors from './deleteMemory.error';
import { DeleteMemoryService } from './deleteMemory.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';

describe('DeleteMemoryService', () => {
  let service: DeleteMemoryService;

  const memoryRepoMock = new FakeMemoryRepository();
  const eventRepoMock = new FakeEventRepository();

  const ownerId = faker.string.uuid();

  const makeOwnedMemory = () => {
    const event = fakeEvent({ userId: ownerId });
    const memory = fakeMemory({ eventId: event.id.toValue() });

    return { event, memory };
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteMemoryService,
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
      ],
    }).compile();

    service = module.get<DeleteMemoryService>(DeleteMemoryService);
    jest.resetAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should delete a memory of an event owned by the user', async () => {
    const { event, memory } = makeOwnedMemory();

    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(event);
    memoryRepoMock.delete.mockResolvedValueOnce(true);

    const result = await service.execute({ id: memory.id.toValue(), userId: ownerId, isAdmin: false });

    expect(result).toBeUndefined();
    expect(eventRepoMock.findById).toHaveBeenCalledWith(memory.eventId);
    expect(memoryRepoMock.delete).toHaveBeenCalledWith(memory.id.toValue());
  });

  it('should throw MemoryNotFound when the memory does not exist', async () => {
    memoryRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ id: faker.string.uuid(), userId: ownerId, isAdmin: false })).rejects.toThrow(
      DeleteMemoryErrors.MemoryNotFound,
    );

    expect(memoryRepoMock.delete).not.toHaveBeenCalled();
  });

  it('should throw MemoryNotFound when the event belongs to another user', async () => {
    const { event, memory } = makeOwnedMemory();

    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ id: memory.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(DeleteMemoryErrors.MemoryNotFound);

    expect(memoryRepoMock.delete).not.toHaveBeenCalled();
  });

  it('should throw MemoryNotFound when the event of the memory no longer exists', async () => {
    const { memory } = makeOwnedMemory();

    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ id: memory.id.toValue(), userId: ownerId, isAdmin: false })).rejects.toThrow(
      DeleteMemoryErrors.MemoryNotFound,
    );

    expect(memoryRepoMock.delete).not.toHaveBeenCalled();
  });

  it('should let an admin delete a memory of any event', async () => {
    const { memory } = makeOwnedMemory();

    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    memoryRepoMock.delete.mockResolvedValueOnce(true);

    await service.execute({ id: memory.id.toValue(), userId: faker.string.uuid(), isAdmin: true });

    expect(eventRepoMock.findById).not.toHaveBeenCalled();
    expect(memoryRepoMock.delete).toHaveBeenCalledWith(memory.id.toValue());
  });

  it('should throw MemoryNotFound when the repository deletes nothing', async () => {
    const { event, memory } = makeOwnedMemory();

    memoryRepoMock.findById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(event);
    memoryRepoMock.delete.mockResolvedValueOnce(false);

    await expect(service.execute({ id: memory.id.toValue(), userId: ownerId, isAdmin: false })).rejects.toThrow(
      DeleteMemoryErrors.MemoryNotFound,
    );
  });
});
