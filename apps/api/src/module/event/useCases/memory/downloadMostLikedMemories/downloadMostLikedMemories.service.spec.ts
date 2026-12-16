import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import { Readable } from 'stream';

import DownloadMostLikedMemoriesErrors from './downloadMostLikedMemories.error';
import { DownloadMostLikedMemoriesService } from './downloadMostLikedMemories.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import {
  DownloadMemoriesService,
  ZipMemoriesOptions,
} from '@/module/event/useCases/memory/downloadMemories/downloadMemories.service';
import { fakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';

describe('DownloadMostLikedMemoriesService', () => {
  let service: DownloadMostLikedMemoriesService;

  const eventRepoMock = new FakeEventRepository();
  const memoryRepoMock = new FakeMemoryRepository();
  const downloadMemoriesMock = { handleMultipleMemories: jest.fn() };

  const ownerId = faker.string.uuid();
  const event = fakeEvent({ userId: ownerId, likesEnabled: true });
  const eventId = event.id.toValue();
  const zip = { stream: Readable.from([]), contentType: 'application/zip', filename: 'mais-curtidas.zip' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DownloadMostLikedMemoriesService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IMemoryRepositorySymbol, useValue: memoryRepoMock },
        { provide: DownloadMemoriesService, useValue: downloadMemoriesMock },
      ],
    }).compile();

    service = module.get(DownloadMostLikedMemoriesService);

    jest.resetAllMocks();
  });

  it('should zip up to 25 most liked photos ranked by position', async () => {
    const memories = [fakeMemory({ eventId }), fakeMemory({ eventId })];
    memories[0].file = fakeFile({ name: 'noivos.jpg' });
    memories[1].file = fakeFile({ name: 'bolo.jpg' });
    eventRepoMock.findById.mockResolvedValueOnce(event);
    memoryRepoMock.listMostLiked.mockResolvedValueOnce(memories);
    downloadMemoriesMock.handleMultipleMemories.mockResolvedValueOnce(zip);

    const dto = { eventId, userId: ownerId, isAdmin: false };
    const result = await service.execute(dto);

    expect(memoryRepoMock.listMostLiked).toHaveBeenCalledWith(event.id, 25);
    const [zipped, payload, options] = downloadMemoriesMock.handleMultipleMemories.mock.calls[0] as [
      unknown,
      unknown,
      ZipMemoriesOptions,
    ];
    expect(zipped).toBe(memories);
    expect(payload).toEqual(dto);
    expect(options.filename).toBe('mais-curtidas.zip');
    expect(options.entryName(memories[0], 0)).toBe('01_noivos.jpg');
    expect(options.entryName(memories[1], 1)).toBe('02_bolo.jpg');
    expect(result).toBe(zip);
  });

  it('should let an admin download from any event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    memoryRepoMock.listMostLiked.mockResolvedValueOnce([fakeMemory({ eventId })]);
    downloadMemoriesMock.handleMultipleMemories.mockResolvedValueOnce(zip);

    await expect(service.execute({ eventId, userId: faker.string.uuid(), isAdmin: true })).resolves.toBe(zip);
  });

  it('should answer not found when the event belongs to another organizer', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(service.execute({ eventId, userId: faker.string.uuid(), isAdmin: false })).rejects.toThrow(
      DownloadMostLikedMemoriesErrors.EventNotFound,
    );
    expect(memoryRepoMock.listMostLiked).not.toHaveBeenCalled();
  });

  it('should answer not found when the event does not exist', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ eventId, userId: ownerId, isAdmin: true })).rejects.toThrow(
      DownloadMostLikedMemoriesErrors.EventNotFound,
    );
  });

  it('should refuse when likes are off for the event', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(fakeEvent({ userId: ownerId, likesEnabled: false }));

    await expect(service.execute({ eventId, userId: ownerId, isAdmin: false })).rejects.toThrow(
      DownloadMostLikedMemoriesErrors.LikesDisabled,
    );
    expect(memoryRepoMock.listMostLiked).not.toHaveBeenCalled();
  });

  it('should refuse when no photo was liked yet', async () => {
    eventRepoMock.findById.mockResolvedValueOnce(event);
    memoryRepoMock.listMostLiked.mockResolvedValueOnce([]);

    await expect(service.execute({ eventId, userId: ownerId, isAdmin: false })).rejects.toThrow(
      DownloadMostLikedMemoriesErrors.NoLikedMemories,
    );
    expect(downloadMemoriesMock.handleMultipleMemories).not.toHaveBeenCalled();
  });
});
