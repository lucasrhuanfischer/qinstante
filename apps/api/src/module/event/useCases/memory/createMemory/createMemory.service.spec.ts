import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { Test, TestingModule } from '@nestjs/testing';

import { CreateMemoryService } from './createMemory.service';
import { CreateMemoryDTO } from './dto/createMemory.dto';

import { IChallengeRepositorySymbol } from '@/module/event/repositories/challenge.repository.interface';
import { IMemoryRepositorySymbol } from '@/module/event/repositories/memory.repository.interface';
import { fakeChallenge } from '@/module/event/repositories/tests/entities/fakeChallenge';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { fakeMemory } from '@/module/event/repositories/tests/entities/fakeMemory';
import { FakeChallengeRepository } from '@/module/event/repositories/tests/repositories/fakeChallenge.repository';
import { FakeMemoryRepository } from '@/module/event/repositories/tests/repositories/fakeMemory.repository';
import { AddFileService } from '@/module/shared/domain/file/services/addFile/addFile.service';
import { BuildPathService } from '@/module/shared/domain/file/services/buildPath/buildPath';
import { fakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { FakeFileRepository } from '@/module/shared/repositories/tests/repositories/fakeFile.repository';
import { ITransactionManagerSymbol } from '@/shared/core/infra/transactionManager.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { FakeFileStoreService } from '@/shared/test/services';

const makePayload = (overrides?: Partial<CreateMemoryDTO>): CreateMemoryDTO => {
  return {
    eventId: faker.string.uuid(),
    ipAddress: faker.internet.ip(),
    identifier: faker.string.uuid(),
    description: faker.lorem.sentence(),
    message: faker.lorem.sentence(),
    image: makeFile(),
    ...overrides,
  };
};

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

describe('CreateMemoryService', () => {
  let service: CreateMemoryService;

  const memoryRepoMock = new FakeMemoryRepository();
  const challengeRepoMock = new FakeChallengeRepository();
  const fileRepoMock = new FakeFileRepository();
  const fileStoreServiceMock = new FakeFileStoreService();

  const buildPathServiceMock = new BuildPathService();

  const addFileService = new AddFileService(fileRepoMock, fileStoreServiceMock, buildPathServiceMock);

  const transactionManagerMock = { run: jest.fn((callback: () => unknown) => callback()) };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateMemoryService,
        {
          provide: IMemoryRepositorySymbol,
          useValue: memoryRepoMock,
        },
        {
          provide: IChallengeRepositorySymbol,
          useValue: challengeRepoMock,
        },
        {
          provide: AddFileService,
          useValue: addFileService,
        },
        {
          provide: ITransactionManagerSymbol,
          useValue: transactionManagerMock,
        },
      ],
    }).compile();

    service = module.get<CreateMemoryService>(CreateMemoryService);

    fileRepoMock.create.mockResolvedValueOnce(fakeFile());
    fileStoreServiceMock.upload.mockResolvedValueOnce(faker.internet.url());

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a memory successfully', async () => {
    const payload = makePayload();

    const memory = fakeMemory(payload);

    memoryRepoMock.create.mockResolvedValueOnce(memory);

    const result = await service.execute(payload);

    expect(memoryRepoMock.create).toHaveBeenCalled();
    expect(fileRepoMock.create).toHaveBeenCalled();
    expect(fileStoreServiceMock.upload).toHaveBeenCalled();

    expect(result.id.toValue()).toEqual(memory.id.toValue());
    expect(result.eventId.toValue()).toEqual(memory.eventId.toValue());
    expect(result.ipAddress.value).toEqual(memory.ipAddress.value);
    expect(result.message).toEqual(memory.message);
  });

  it('should upload the photo before opening the transaction and save the rows inside it', async () => {
    const calls: string[] = [];

    fileStoreServiceMock.upload.mockReset().mockImplementationOnce(async () => {
      calls.push('upload');
      return faker.internet.url();
    });
    transactionManagerMock.run.mockImplementationOnce((callback: () => unknown) => {
      calls.push('transaction');
      return callback();
    });
    memoryRepoMock.create.mockImplementationOnce(async (memory) => memory);

    await service.execute(makePayload());

    expect(calls).toEqual(['upload', 'transaction']);
    expect(fileRepoMock.create).toHaveBeenCalled();
  });

  it('should not open the transaction when the upload fails', async () => {
    fileStoreServiceMock.upload.mockReset().mockRejectedValueOnce(new Error('S3 down'));

    await expect(service.execute(makePayload())).rejects.toThrow(GenericErrors.Unexpected);

    expect(transactionManagerMock.run).not.toHaveBeenCalled();
    expect(fileRepoMock.create).not.toHaveBeenCalled();
    expect(memoryRepoMock.create).not.toHaveBeenCalled();
  });

  it('should link the memory to the identified guest', async () => {
    const guestId = faker.string.uuid();
    const payload = makePayload({ guestId });

    memoryRepoMock.create.mockImplementationOnce(async (memory) => memory);

    const result = await service.execute(payload);

    expect(memoryRepoMock.create.mock.calls[0][0].guestId.toValue()).toBe(guestId);
    expect(result.guestId.toValue()).toBe(guestId);
  });

  it('should keep an anonymous memory without guest', async () => {
    memoryRepoMock.create.mockImplementationOnce(async (memory) => memory);

    await service.execute(makePayload());

    expect(memoryRepoMock.create.mock.calls[0][0].guestId).toBeUndefined();
  });

  it('should throw an error if the ip address is not valid', async () => {
    process.env.NODE_ENV = 'staging';

    const payload = makePayload({ ipAddress: 'invalid' });

    await expect(service.execute(payload)).rejects.toThrow(GenericErrors.InvalidParam);

    expect(memoryRepoMock.create).not.toHaveBeenCalled();

    process.env.NODE_ENV = 'test';
  });

  it('should throw an error if the event id is not valid', async () => {
    const payload = makePayload({ eventId: 'invalid' });

    await expect(service.execute(payload)).rejects.toThrow(GenericErrors.InvalidParam);

    expect(memoryRepoMock.create).not.toHaveBeenCalled();
  });

  describe('challenge photo', () => {
    const guestId = faker.string.uuid();
    const ongoingEvent = () =>
      fakeEvent({
        challengesEnabled: true,
        startAt: new Date(Date.now() - 60 * 60 * 1000),
        endAt: new Date(Date.now() + 60 * 60 * 1000),
      });

    const send = async (overrides: Partial<CreateMemoryDTO>) => {
      memoryRepoMock.create.mockImplementationOnce(async (memory) => memory);
      await service.execute(makePayload(overrides));
      return memoryRepoMock.create.mock.calls[0][0];
    };

    it('should link the photo to a valid challenge of the event', async () => {
      const event = ongoingEvent();
      const challenge = fakeChallenge({ eventId: event.id.toValue() });
      challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(challenge);

      const memory = await send({
        event,
        eventId: event.id.toValue(),
        guestId,
        challengeId: challenge.id.toValue(),
      });

      expect(challengeRepoMock.findByIdAndEvent).toHaveBeenCalledWith(
        challenge.id.toValue(),
        event.id.toValue(),
      );
      expect(memory.challengeId.equals(challenge.id)).toBe(true);
    });

    it('should save without the link when the challenge is from another event or removed', async () => {
      const event = ongoingEvent();
      challengeRepoMock.findByIdAndEvent.mockResolvedValueOnce(null);

      const memory = await send({
        event,
        eventId: event.id.toValue(),
        guestId,
        challengeId: faker.string.uuid(),
      });

      expect(memory.challengeId).toBeUndefined();
    });

    it('should save without the link for an anonymous guest', async () => {
      const event = ongoingEvent();

      const memory = await send({ event, eventId: event.id.toValue(), challengeId: faker.string.uuid() });

      expect(memory.challengeId).toBeUndefined();
      expect(challengeRepoMock.findByIdAndEvent).not.toHaveBeenCalled();
    });

    it('should save without the link when challenges are off', async () => {
      const event = fakeEvent({ challengesEnabled: false });

      const memory = await send({
        event,
        eventId: event.id.toValue(),
        guestId,
        challengeId: faker.string.uuid(),
      });

      expect(memory.challengeId).toBeUndefined();
      expect(challengeRepoMock.findByIdAndEvent).not.toHaveBeenCalled();
    });

    it('should save without the link outside the event window', async () => {
      const event = fakeEvent({
        challengesEnabled: true,
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
      });

      const memory = await send({
        event,
        eventId: event.id.toValue(),
        guestId,
        challengeId: faker.string.uuid(),
      });

      expect(memory.challengeId).toBeUndefined();
      expect(challengeRepoMock.findByIdAndEvent).not.toHaveBeenCalled();
    });
  });
});
