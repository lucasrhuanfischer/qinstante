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
    eventRepoMock.findByIds.mockResolvedValue([fakeEvent(), fakeEvent()]);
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
      memoryIds: Array(11).fill(faker.string.uuid()),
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
    eventRepoMock.findByIds.mockResolvedValue([fakeEvent(), fakeEvent()]);

    await expect(service.execute(payload)).rejects.toThrow(DownloadMemoriesErrors.NoFilesToDownload);
  });

  it('should block the download when any requested memory belongs to a trial event', async () => {
    const paidEvent = fakeEvent({ isTrial: false });
    const trialEvent = fakeEvent({ isTrial: true });
    const payload = makePayload();
    const memories = [
      fakeMemory({ id: payload.memoryIds[0], eventId: paidEvent.id.toValue() }),
      fakeMemory({ id: payload.memoryIds[1], eventId: trialEvent.id.toValue() }),
    ];

    memoryRepoMock.findAllForDownload.mockResolvedValue(memories);
    eventRepoMock.findByIds.mockResolvedValue([paidEvent, trialEvent]);

    await expect(service.execute(payload)).rejects.toThrow(DownloadMemoriesErrors.DownloadNotAllowedOnTrial);

    expect(eventRepoMock.findByIds).toHaveBeenCalledWith([paidEvent.id.toValue(), trialEvent.id.toValue()]);
    expect(fileStoreServiceMock.getFile).not.toHaveBeenCalled();
  });

  it('should throw MemoriesNotFound when an event of the requested memories is missing', async () => {
    const event = fakeEvent({ isTrial: false });
    const payload = makePayload();
    const memories = [
      fakeMemory({ id: payload.memoryIds[0], eventId: event.id.toValue() }),
      fakeMemory({ id: payload.memoryIds[1] }),
    ];

    memoryRepoMock.findAllForDownload.mockResolvedValue(memories);
    eventRepoMock.findByIds.mockResolvedValue([event]);

    await expect(service.execute(payload)).rejects.toThrow(DownloadMemoriesErrors.MemoriesNotFound);

    expect(fileStoreServiceMock.getFile).not.toHaveBeenCalled();
  });

  it('should query each event once when several memories share it', async () => {
    const event = fakeEvent({ isTrial: false });
    const payload = makePayload();
    const memories = payload.memoryIds.map((id) => fakeMemory({ id, eventId: event.id.toValue() }));

    memories.forEach((memory) => (memory.file = fakeFile()));

    memoryRepoMock.findAllForDownload.mockResolvedValue(memories);
    eventRepoMock.findByIds.mockResolvedValue([event]);
    fileStoreServiceMock.getFile.mockResolvedValue(createMockReadableStream());

    await service.execute(payload);

    expect(eventRepoMock.findByIds).toHaveBeenCalledWith([event.id.toValue()]);
    expect(fileStoreServiceMock.getFile).toHaveBeenCalledTimes(2);
  });
});
