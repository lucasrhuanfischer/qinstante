import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { Test, TestingModule } from '@nestjs/testing';

import UpdateMemoryErrors from './updateMemory.error';
import { UpdateMemoryService } from './updateMemory.service';

import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import { ReplaceFileService } from '@/module/shared/domain/file/services/replaceFile/replaceFile.service';
import { IFileRepositorySymbol } from '@/module/shared/repositories/file.repository.interface';
import { fakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { FakeFileRepository } from '@/module/shared/repositories/tests/repositories/fakeFile.repository';
import { IFileStoreServiceSymbol } from '@/shared/services/fileStore/fileStore.service.interface';
import { FakeFileStoreService } from '@/shared/test/services';

const makeFile = (overrides?: File) => {
  return {
    fieldname: 'file',
    originalname: 'test.jpg',
    encoding: '7bit',
    mimetype: 'image/jpeg',
    buffer: Buffer.from('test'),
    size: 100,
    ...overrides,
  };
};

describe('UpdateMemoryService', () => {
  let service: UpdateMemoryService;

  const memoryRepoMock = new FakeMemoryRepository();
  const eventRepoMock = new FakeEventRepository();
  const fileRepoMock = new FakeFileRepository();
  const fileStoreServiceMock = new FakeFileStoreService();

  const replaceFileService = new ReplaceFileService(fileRepoMock, fileStoreServiceMock);

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateMemoryService,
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
        {
          provide: ReplaceFileService,
          useValue: replaceFileService,
        },
      ],
    }).compile();

    service = module.get<UpdateMemoryService>(UpdateMemoryService);

    fileRepoMock.create.mockResolvedValueOnce(fakeFile());
    fileStoreServiceMock.upload.mockResolvedValueOnce(faker.internet.url());

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should update a memory successfully', async () => {
    const memory = fakeMemory();

    memoryRepoMock.findCompleteById.mockResolvedValueOnce(memory);
    memoryRepoMock.update.mockResolvedValueOnce(memory.id.toValue());

    const result = await service.execute({
      id: memory.id.toValue(),
      message: faker.lorem.words(3),
      description: faker.lorem.paragraph(),
      identifier: faker.lorem.words(3),
      isAdmin: true,
    });

    expect(result).toBe(memory.id.toValue());
    expect(memoryRepoMock.update).toHaveBeenCalled();
    expect(fileStoreServiceMock.upload).not.toHaveBeenCalled();
    expect(fileStoreServiceMock.delete).not.toHaveBeenCalled();
  });

  it('should replace the file if a new one is provided', async () => {
    const file = fakeFile();
    const memory = fakeMemory({ fileId: file.id.toValue() });

    memory.file = file;

    memoryRepoMock.update.mockResolvedValueOnce(memory.id.toValue());
    memoryRepoMock.findCompleteById.mockResolvedValueOnce(memory);

    const spyReplaceFileService = jest.spyOn(replaceFileService, 'execute');

    const result = await service.execute({
      id: memory.id.toValue(),
      message: faker.lorem.words(3),
      description: faker.lorem.paragraph(),
      identifier: faker.lorem.words(3),
      image: makeFile(),
      isAdmin: true,
    });

    expect(result).toBe(memory.id.toValue());
    expect(memoryRepoMock.update).toHaveBeenCalled();
    expect(spyReplaceFileService).toHaveBeenCalled();
  });

  it('should throw a not found error if memory does not exist', async () => {
    await expect(
      service.execute({
        id: faker.string.uuid(),
      }),
    ).rejects.toThrow(UpdateMemoryErrors.MemoryNotFound);
  });

  it('should update a memory of an event owned by the user', async () => {
    const event = fakeEvent();
    const memory = fakeMemory({ eventId: event.id.toValue() });

    memoryRepoMock.findCompleteById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(event);
    memoryRepoMock.update.mockResolvedValueOnce(memory.id.toValue());

    const result = await service.execute({
      id: memory.id.toValue(),
      hidden: true,
      userId: event.userId.toValue(),
      isAdmin: false,
    });

    expect(result).toBe(memory.id.toValue());
    expect(eventRepoMock.findById).toHaveBeenCalledWith(memory.eventId);
    expect(memoryRepoMock.update).toHaveBeenCalledWith(expect.objectContaining({ hidden: true }));
  });

  it('should throw MemoryNotFound without touching the memory when the event belongs to another user', async () => {
    const event = fakeEvent();
    const memory = fakeMemory({ eventId: event.id.toValue() });
    const spyReplaceFileService = jest.spyOn(replaceFileService, 'execute');

    memoryRepoMock.findCompleteById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(event);

    await expect(
      service.execute({
        id: memory.id.toValue(),
        hidden: true,
        image: makeFile(),
        userId: faker.string.uuid(),
        isAdmin: false,
      }),
    ).rejects.toThrow(UpdateMemoryErrors.MemoryNotFound);

    expect(spyReplaceFileService).not.toHaveBeenCalled();
    expect(memoryRepoMock.update).not.toHaveBeenCalled();
  });

  it('should throw MemoryNotFound when the event of the memory no longer exists', async () => {
    const memory = fakeMemory();

    memoryRepoMock.findCompleteById.mockResolvedValueOnce(memory);
    eventRepoMock.findById.mockResolvedValueOnce(null);

    await expect(
      service.execute({ id: memory.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(UpdateMemoryErrors.MemoryNotFound);

    expect(memoryRepoMock.update).not.toHaveBeenCalled();
  });
});
