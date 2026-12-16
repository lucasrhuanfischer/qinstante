import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

import { Readable } from 'stream';

import DownloadMemoriesErrors from './downloadMemories.error';
import { DownloadMemoriesService } from './downloadMemories.service';
import { DownloadMemoriesDTO } from './dto/downloadMemories.dto';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import { RegisterLogService } from '@/module/shared/domain/log/service/registerLog/registerLog.service';
import { fakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { FakeLogRepository } from '@/module/shared/repositories/tests/repositories/fakeLog.repository';
import { IFileStoreServiceSymbol } from '@/shared/services/fileStore/fileStore.service.interface';
import { FakeAlsService, FakeFileStoreService, FakeLoggerService } from '@/shared/test/services';

const makePayload = (overrides?: Partial<DownloadMemoriesDTO>): DownloadMemoriesDTO => {
  return {
    memoryIds: [faker.string.uuid(), faker.string.uuid()],
    isAdmin: true,
    ...overrides,
  };
};

const createMockReadableStream = (): Readable => {
  const stream = new Readable({
    read() {
      this.push('mock file content');
      this.push(null);
    },
  });
  return stream;
};

describe('DownloadMemoriesService', () => {
  let service: DownloadMemoriesService;
  let memoryRepoMock: FakeMemoryRepository;
  let eventRepoMock: FakeEventRepository;
  let logRepositoryMock: FakeLogRepository;
  let fileStoreServiceMock: FakeFileStoreService;
  let registerLogServiceMock: RegisterLogService;

  beforeEach(async () => {
    memoryRepoMock = new FakeMemoryRepository();
    eventRepoMock = new FakeEventRepository();
    logRepositoryMock = new FakeLogRepository();
    fileStoreServiceMock = new FakeFileStoreService();
    registerLogServiceMock = new RegisterLogService(
      logRepositoryMock,
      new FakeAlsService(),
      // @ts-expect-error: FakeLoggerService is used for testing purposes only
      new FakeLoggerService(),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DownloadMemoriesService,
        {
          provide: IMemoryRepositorySymbol,
          useValue: memoryRepoMock,
        },
        {
          provide: IEventRepositorySymbol,
          useValue: eventRepoMock,
        },
        {
          provide: IFileStoreServiceSymbol,
          useValue: fileStoreServiceMock,
        },
        {
          provide: RegisterLogService,
          useValue: registerLogServiceMock,
        },
      ],
    }).compile();

    service = module.get<DownloadMemoriesService>(DownloadMemoriesService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should download memories successfully', async () => {
    const payload = makePayload();
    const memories = [fakeMemory({ id: payload.memoryIds[0] }), fakeMemory({ id: payload.memoryIds[1] })];

    memories[0].file = fakeFile();
    memories[1].file = fakeFile();

    memoryRepoMock.findAllForDownload.mockResolvedValue(memories);
    fileStoreServiceMock.getFile.mockResolvedValue(createMockReadableStream());

    const spyLog = jest.spyOn(registerLogServiceMock, 'execute');

    const result = await service.execute(payload);

    expect(memoryRepoMock.findAllForDownload).toHaveBeenCalledWith(payload.memoryIds);
    expect(fileStoreServiceMock.getFile).toHaveBeenCalledTimes(2);
    expect(result).toBeDefined();
    expect(spyLog).not.toHaveBeenCalled();
  });

  it('should throw error when too many memory ids are provided', async () => {
    const payload = makePayload({
      memoryIds: Array(26).fill(faker.string.uuid()),
    });

    await expect(service.execute(payload)).rejects.toThrow(
      DownloadMemoriesErrors.MaxMemoryIdsToDownloadExceeded,
    );
  });

  it('should throw error when memories are not found', async () => {
    const payload = makePayload();

    memoryRepoMock.findAllForDownload.mockResolvedValue([]);

    await expect(service.execute(payload)).rejects.toThrow(DownloadMemoriesErrors.MemoriesNotFound);
  });

  it('should throw error when no files are found', async () => {
    const payload = makePayload();
    const memories = [fakeMemory({ id: payload.memoryIds[0] }), fakeMemory({ id: payload.memoryIds[1] })];

    memories[0].file = null;
    memories[1].file = null;

    memoryRepoMock.findAllForDownload.mockResolvedValue(memories);

    await expect(service.execute(payload)).rejects.toThrow(DownloadMemoriesErrors.NoFilesToDownload);
  });

  describe('ownership', () => {
    const ownerId = faker.string.uuid();
    const ownedEvent = fakeEvent({ userId: ownerId });

    const memoryOf = (eventId: string, hidden = false) => {
      const memory = fakeMemory({ eventId, hidden });

      memory.file = fakeFile();

      return memory;
    };

    beforeEach(() => {
      fileStoreServiceMock.getFile.mockImplementation(async () => createMockReadableStream());
    });

    it('should let the owner download memories of their event', async () => {
      const memories = [memoryOf(ownedEvent.id.toValue()), memoryOf(ownedEvent.id.toValue(), true)];

      memoryRepoMock.findAllForDownload.mockResolvedValue(memories);
      eventRepoMock.findByIds.mockResolvedValue([ownedEvent]);

      const result = await service.execute({
        memoryIds: memories.map(({ id }) => id.toValue()),
        userId: ownerId,
        isAdmin: false,
      });

      expect(eventRepoMock.findByIds).toHaveBeenCalledWith([ownedEvent.id.toValue()]);
      expect(result.contentType).toBe('application/zip');
    });

    it('should throw MemoryNotFound without reading files when a memory belongs to another user', async () => {
      const otherEvent = fakeEvent();
      const memories = [memoryOf(ownedEvent.id.toValue()), memoryOf(otherEvent.id.toValue())];

      memoryRepoMock.findAllForDownload.mockResolvedValue(memories);
      eventRepoMock.findByIds.mockResolvedValue([ownedEvent, otherEvent]);

      await expect(
        service.execute({ memoryIds: memories.map(({ id }) => id.toValue()), userId: ownerId, isAdmin: false }),
      ).rejects.toThrow(DownloadMemoriesErrors.MemoryNotFound);

      expect(fileStoreServiceMock.getFile).not.toHaveBeenCalled();
    });

    it('should throw MemoryNotFound when the event of a memory no longer exists', async () => {
      const memories = [memoryOf(ownedEvent.id.toValue())];

      memoryRepoMock.findAllForDownload.mockResolvedValue(memories);
      eventRepoMock.findByIds.mockResolvedValue([]);

      await expect(
        service.execute({ memoryIds: [memories[0].id.toValue()], userId: ownerId, isAdmin: false }),
      ).rejects.toThrow(DownloadMemoriesErrors.MemoryNotFound);

      expect(fileStoreServiceMock.getFile).not.toHaveBeenCalled();
    });

    it('should let an admin download memories of any event', async () => {
      const memories = [memoryOf(ownedEvent.id.toValue())];

      memoryRepoMock.findAllForDownload.mockResolvedValue(memories);

      await service.execute({
        memoryIds: [memories[0].id.toValue()],
        userId: faker.string.uuid(),
        isAdmin: true,
      });

      expect(eventRepoMock.findByIds).not.toHaveBeenCalled();
      expect(fileStoreServiceMock.getFile).toHaveBeenCalledTimes(1);
    });

    it('should let the guest download visible memories of the event of the token', async () => {
      const eventId = ownedEvent.id.toValue();
      const memories = [memoryOf(eventId)];

      memoryRepoMock.findAllForDownload.mockResolvedValue(memories);

      await service.execute({ memoryIds: [memories[0].id.toValue()], guestEventId: eventId });

      expect(eventRepoMock.findByIds).not.toHaveBeenCalled();
      expect(fileStoreServiceMock.getFile).toHaveBeenCalledTimes(1);
    });

    it('should throw MemoryNotFound when the guest asks for a hidden memory', async () => {
      const eventId = ownedEvent.id.toValue();
      const memories = [memoryOf(eventId), memoryOf(eventId, true)];

      memoryRepoMock.findAllForDownload.mockResolvedValue(memories);

      await expect(
        service.execute({ memoryIds: memories.map(({ id }) => id.toValue()), guestEventId: eventId }),
      ).rejects.toThrow(DownloadMemoriesErrors.MemoryNotFound);

      expect(fileStoreServiceMock.getFile).not.toHaveBeenCalled();
    });

    it('should throw MemoryNotFound when the guest asks for a memory of another event', async () => {
      const memories = [memoryOf(faker.string.uuid())];

      memoryRepoMock.findAllForDownload.mockResolvedValue(memories);

      await expect(
        service.execute({ memoryIds: [memories[0].id.toValue()], guestEventId: ownedEvent.id.toValue() }),
      ).rejects.toThrow(DownloadMemoriesErrors.MemoryNotFound);

      expect(fileStoreServiceMock.getFile).not.toHaveBeenCalled();
    });
  });

  describe('handleMultipleMemories', () => {
    const readAll = async (stream: Readable): Promise<Buffer> => {
      const chunks: Buffer[] = [];
      for await (const chunk of stream) chunks.push(Buffer.from(chunk));
      return Buffer.concat(chunks);
    };

    it('should name the zip and its entries with the given options', async () => {
      const memories = [fakeMemory(), fakeMemory()];
      memories[0].file = fakeFile({ name: 'first.jpg' });
      memories[1].file = fakeFile({ name: 'second.jpg' });
      fileStoreServiceMock.getFile.mockImplementation(async () => createMockReadableStream());

      const result = await service.handleMultipleMemories(
        memories,
        {},
        {
          filename: 'mais-curtidas.zip',
          entryName: (memory, index) => `${String(index + 1).padStart(2, '0')}_${memory.file.name}`,
        },
      );

      const zip = await readAll(result.stream);
      expect(result.filename).toBe('mais-curtidas.zip');
      expect(result.contentType).toBe('application/zip');
      expect(zip.includes('01_first.jpg')).toBe(true);
      expect(zip.includes('02_second.jpg')).toBe(true);
    });

    it('should keep the default zip and entry names without options', async () => {
      const memories = [fakeMemory()];
      memories[0].file = fakeFile({ name: 'photo.jpg' });
      fileStoreServiceMock.getFile.mockImplementation(async () => createMockReadableStream());

      const result = await service.handleMultipleMemories(memories, {});

      const zip = await readAll(result.stream);
      expect(result.filename).toBe('memories.zip');
      expect(zip.includes(`${memories[0].id.toValue()}_photo.jpg`)).toBe(true);
    });
  });
});
