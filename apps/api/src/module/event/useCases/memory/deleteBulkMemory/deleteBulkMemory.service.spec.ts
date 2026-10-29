import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import DeleteBulkMemoryErrors from './deleteBulkMemory.error';
import { DeleteBulkMemoryService } from './deleteBulkMemory.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import { IFileRepositorySymbol } from '@/module/shared/repositories/file.repository.interface';
import { fakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { FakeFileRepository } from '@/module/shared/repositories/tests/repositories/fakeFile.repository';
import { IFileStoreServiceSymbol } from '@/shared/services/fileStore/fileStore.service.interface';
import { FakeFileStoreService } from '@/shared/test/services';

describe('DeleteBulkMemoryService', () => {
  let service: DeleteBulkMemoryService;

  const memoryRepoMock = new FakeMemoryRepository();
  const eventRepoMock = new FakeEventRepository();
  const fileRepoMock = new FakeFileRepository();
  const fileStoreServiceMock = new FakeFileStoreService();

  const ownerId = faker.string.uuid();
  const ownedEvent = fakeEvent({ userId: ownerId });
  const ownedMemory = (overrides: Parameters<typeof fakeMemory>[0] = {}) =>
    fakeMemory({ ...overrides, eventId: ownedEvent.id.toValue() });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DeleteBulkMemoryService,
        {
          provide: IMemoryRepositorySymbol,
          useValue: memoryRepoMock,
        },
        {
          provide: IEventRepositorySymbol,
          useValue: eventRepoMock,
        },
        {
          provide: IFileRepositorySymbol,
          useValue: fileRepoMock,
        },
        {
          provide: IFileStoreServiceSymbol,
          useValue: fileStoreServiceMock,
        },
      ],
    }).compile();

    service = module.get<DeleteBulkMemoryService>(DeleteBulkMemoryService);

    jest.resetAllMocks();

    memoryRepoMock.deleteBulk.mockResolvedValue(true);
    fileRepoMock.deleteBulk.mockResolvedValue(true);
    eventRepoMock.findByIds.mockResolvedValue([ownedEvent]);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should delete a memory successfully', async () => {
    const memory = ownedMemory();

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([memory]);

    await service.execute({ memoryIds: [memory.id.toValue()], userId: ownerId, isAdmin: false });

    expect(memoryRepoMock.findAllByIds).toHaveBeenCalled();
    expect(eventRepoMock.findByIds).toHaveBeenCalledWith([ownedEvent.id.toValue()]);
    expect(memoryRepoMock.deleteBulk).toHaveBeenCalled();
  });

  it('should delete multiple memories successfully', async () => {
    const memory1 = ownedMemory({ fileId: fakeFile().id.toValue() });
    const memory2 = ownedMemory({ fileId: fakeFile().id.toValue() });

    const memories = [memory1, memory2];

    const file1 = fakeFile({ id: memory1.fileId?.toValue() });
    const file2 = fakeFile({ id: memory2.fileId?.toValue() });

    memory1.file = file1;
    memory2.file = file2;

    const files = [file1, file2];

    memoryRepoMock.findAllByIds.mockResolvedValueOnce(memories);

    await service.execute({
      memoryIds: memories.map(({ id }) => id.toValue()),
      userId: ownerId,
      isAdmin: false,
    });

    expect(memoryRepoMock.findAllByIds).toHaveBeenCalled();
    expect(fileStoreServiceMock.deleteBulk).toHaveBeenCalled();
    expect(memoryRepoMock.deleteBulk).toHaveBeenCalledWith(memories.map(({ id }) => id.toValue()));
    expect(fileRepoMock.deleteBulk).toHaveBeenCalledWith(files.map(({ id }) => id));
    expect(fileStoreServiceMock.deleteBulk).toHaveBeenCalledWith(files.map(({ path }) => path));
  });

  it('should throw an error if the max memory ids to delete is exceeded', async () => {
    const memoriesIds = Array.from({ length: 31 }, () => faker.string.uuid());

    await expect(service.execute({ memoryIds: memoriesIds, userId: ownerId, isAdmin: false })).rejects.toThrow(
      DeleteBulkMemoryErrors.MaxMemoryIdsToDeleteExceeded,
    );

    expect(memoryRepoMock.findAllByIds).not.toHaveBeenCalled();
    expect(fileStoreServiceMock.deleteBulk).not.toHaveBeenCalled();
    expect(memoryRepoMock.deleteBulk).not.toHaveBeenCalled();
  });

  it('should throw an error if the memory is not found', async () => {
    const memory1 = ownedMemory();
    const memory2 = ownedMemory();

    const memoryIds = [memory1.id.toValue(), memory2.id.toValue()];

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([memory1]);

    await expect(service.execute({ memoryIds, userId: ownerId, isAdmin: false })).rejects.toThrow(
      DeleteBulkMemoryErrors.MemoriesNotFound,
    );

    expect(memoryRepoMock.findAllByIds).toHaveBeenCalled();
    expect(fileStoreServiceMock.deleteBulk).not.toHaveBeenCalled();
    expect(memoryRepoMock.deleteBulk).not.toHaveBeenCalled();
  });

  it('should throw MemoriesNotFound when every memory belongs to an event of another user', async () => {
    const memory = ownedMemory();

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([memory]);

    await expect(
      service.execute({ memoryIds: [memory.id.toValue()], userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(DeleteBulkMemoryErrors.MemoriesNotFound);

    expect(fileRepoMock.deleteBulk).not.toHaveBeenCalled();
    expect(fileStoreServiceMock.deleteBulk).not.toHaveBeenCalled();
    expect(memoryRepoMock.deleteBulk).not.toHaveBeenCalled();
  });

  it('should throw MemoriesNotFound when the selection mixes own memories with memories of another user', async () => {
    const otherEvent = fakeEvent({ userId: faker.string.uuid() });
    const own = ownedMemory({ fileId: fakeFile().id.toValue() });
    const foreign = fakeMemory({ eventId: otherEvent.id.toValue(), fileId: fakeFile().id.toValue() });

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([own, foreign]);
    eventRepoMock.findByIds.mockResolvedValueOnce([ownedEvent, otherEvent]);

    await expect(
      service.execute({ memoryIds: [own.id.toValue(), foreign.id.toValue()], userId: ownerId, isAdmin: false }),
    ).rejects.toThrow(DeleteBulkMemoryErrors.MemoriesNotFound);

    expect(eventRepoMock.findByIds).toHaveBeenCalledWith([ownedEvent.id.toValue(), otherEvent.id.toValue()]);
    expect(fileRepoMock.deleteBulk).not.toHaveBeenCalled();
    expect(fileStoreServiceMock.deleteBulk).not.toHaveBeenCalled();
    expect(memoryRepoMock.deleteBulk).not.toHaveBeenCalled();
  });

  it('should throw MemoriesNotFound when the event of a memory no longer exists', async () => {
    const memory = ownedMemory();

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([memory]);
    eventRepoMock.findByIds.mockResolvedValueOnce([]);

    await expect(
      service.execute({ memoryIds: [memory.id.toValue()], userId: ownerId, isAdmin: false }),
    ).rejects.toThrow(DeleteBulkMemoryErrors.MemoriesNotFound);

    expect(memoryRepoMock.deleteBulk).not.toHaveBeenCalled();
  });

  it('should let an admin delete memories of any event', async () => {
    const memory = ownedMemory();

    memoryRepoMock.findAllByIds.mockResolvedValueOnce([memory]);

    await service.execute({ memoryIds: [memory.id.toValue()], userId: faker.string.uuid(), isAdmin: true });

    expect(eventRepoMock.findByIds).not.toHaveBeenCalled();
    expect(memoryRepoMock.deleteBulk).toHaveBeenCalledWith([memory.id.toValue()]);
  });
});
