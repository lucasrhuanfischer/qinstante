import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { Test, TestingModule } from '@nestjs/testing';
import { addDays } from 'date-fns';

import UpdateEventErrors from './updateEvent.error';
import { UpdateEventService } from './updateEvent.service';

import { AddAccessToEvent } from '@/module/event/domain/eventAccess/services/addAccessToEvent/addAccessToEvent.service';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { SeedDefaultChallengesService } from '@/module/event/useCases/challenge/seedDefaultChallenges/seedDefaultChallenges.service';
import { ReplaceFileService } from '@/module/shared/domain/file/services/replaceFile/replaceFile.service';
import { fakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { FakeFileRepository } from '@/module/shared/repositories/tests/repositories/fakeFile.repository';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import { FakeFileStoreService } from '@/shared/test/services';
import { EventStatusEnum } from '@/shared/types';
import { ChallengeModeEnum, EventTypeEnum } from '@/shared/types/event/event';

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

describe('UpdateEventService', () => {
  let service: UpdateEventService;
  let replaceFileService: ReplaceFileService;

  const eventRepoMock = new FakeEventRepository();
  const userRepoMock = new FakeUserRepository();

  const fileRepoMock = new FakeFileRepository();
  const fileStoreServiceMock = new FakeFileStoreService();

  replaceFileService = new ReplaceFileService(fileRepoMock, fileStoreServiceMock);
  const seedDefaultChallengesMock = { execute: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateEventService,
        {
          provide: IEventRepositorySymbol,
          useValue: eventRepoMock,
        },
        {
          provide: IUserRepositorySymbol,
          useValue: userRepoMock,
        },
        {
          provide: ReplaceFileService,
          useValue: replaceFileService,
        },
        AddAccessToEvent,
        { provide: SeedDefaultChallengesService, useValue: seedDefaultChallengesMock },
      ],
    }).compile();

    service = module.get<UpdateEventService>(UpdateEventService);
    replaceFileService = module.get<ReplaceFileService>(ReplaceFileService);

    fileRepoMock.create.mockResolvedValueOnce(fakeFile());

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should update a event successfully', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

    const spyReplaceFileService = jest.spyOn(replaceFileService, 'execute');

    const result = await service.execute({
      id: event.id.toValue(),
      name: faker.lorem.words(3),
      description: faker.lorem.paragraph(),
      slug: faker.lorem.words(3),
      image: makeFile(),
      isAdmin: true,
    });

    expect(result).toBe(event.id.toValue());
    expect(eventRepoMock.update).toHaveBeenCalled();
    expect(spyReplaceFileService).toHaveBeenCalled();
  });

  it('should throw a slug change not allowed error if a non admin user changes the slug', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(
      service.execute({
        id: event.id.toValue(),
        userId: event.userId.toValue(),
        slug: `${event.slug.value}-novo`,
        isAdmin: false,
      }),
    ).rejects.toThrow(UpdateEventErrors.SlugChangeNotAllowed);

    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should keep the slug when a non admin user sends the current slug', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

    const result = await service.execute({
      id: event.id.toValue(),
      userId: event.userId.toValue(),
      slug: event.slug.value,
      isAdmin: false,
    });

    expect(result).toBe(event.id.toValue());
    expect(eventRepoMock.update).toHaveBeenCalledWith(
      expect.objectContaining({ slug: expect.objectContaining({ value: event.slug.value }) }),
    );
  });

  it('should throw a not found error if a non admin user edits an event of another user', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(
      service.execute({
        id: event.id.toValue(),
        userId: faker.string.uuid(),
        name: 'Outro nome',
        isAdmin: false,
      }),
    ).rejects.toThrow(UpdateEventErrors.NotFoundError);

    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should let an admin edit an event of another user', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

    const result = await service.execute({
      id: event.id.toValue(),
      name: 'Outro nome',
      isAdmin: true,
    });

    expect(result).toBe(event.id.toValue());
    expect(eventRepoMock.update).toHaveBeenCalledWith(expect.objectContaining({ name: 'Outro nome' }));
  });

  it('should throw a not found error if event does not exist', async () => {
    await expect(
      service.execute({
        id: faker.string.uuid(),
      }),
    ).rejects.toThrow(UpdateEventErrors.NotFoundError);
  });

  // it('should throw a invalid param error if event is in progress or completed', async () => {
  //   const event = fakeEvent({ status: EventStatusEnum.IN_PROGRESS });

  //   eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

  //   await expect(service.execute({ id: event.id.toValue() })).rejects.toThrow(UpdateEventErrors.InvalidParam);

  //   expect(eventRepoMock.findCompleteById).toHaveBeenCalled();
  //   expect(eventRepoMock.update).not.toHaveBeenCalled();
  // });

  it('should throw a slug already in use error if event slug is already in use', async () => {
    const event = fakeEvent();
    const otherEvent = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    eventRepoMock.findBySlug.mockResolvedValueOnce(otherEvent);

    await expect(
      service.execute({ id: event.id.toValue(), slug: event.slug.value, userId: event.userId.toValue() }),
    ).rejects.toThrow(UpdateEventErrors.SlugAlreadyInUse);

    expect(eventRepoMock.findCompleteById).toHaveBeenCalled();
    expect(eventRepoMock.findBySlug).toHaveBeenCalled();
    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should throw a invalid event days range error if event days range is greater than the maximum allowed', async () => {
    const event = fakeEvent();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(
      service.execute({
        id: event.id.toValue(),
        userId: event.userId.toValue(),
        startAt: new Date(),
        endAt: addDays(new Date(), 8),
      }),
    ).rejects.toThrow(UpdateEventErrors.InvalidEventDaysRange);

    expect(eventRepoMock.findCompleteById).toHaveBeenCalled();
    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should not allow to update the event status if the user is not an admin', async () => {
    const event = fakeEvent();
    const newStatus = EventStatusEnum.IN_PROGRESS;

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

    const result = await service.execute({
      id: event.id.toValue(),
      userId: event.userId.toValue(),
      status: newStatus,
    });

    expect(result).toBe(event.id.toValue());
    expect(eventRepoMock.findCompleteById).toHaveBeenCalled();
    expect(eventRepoMock.update).toHaveBeenCalled();

    expect(eventRepoMock.update).toHaveBeenCalledWith(expect.objectContaining({ status: event.status }));
  });

  describe('likes', () => {
    const ownerId = faker.string.uuid();

    const execute = (event: ReturnType<typeof fakeEvent>, overrides = {}) => {
      eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
      eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

      return service.execute({ id: event.id.toValue(), userId: ownerId, ...overrides });
    };

    it('should keep likes on when the field is not sent', async () => {
      await execute(fakeEvent({ userId: ownerId, likesEnabled: true }));

      expect(eventRepoMock.update.mock.calls[0][0].likesEnabled).toBe(true);
    });

    it('should keep likes off when the field is not sent', async () => {
      await execute(fakeEvent({ userId: ownerId, likesEnabled: false }));

      expect(eventRepoMock.update.mock.calls[0][0].likesEnabled).toBe(false);
    });

    it('should turn likes off when the organizer asks', async () => {
      await execute(fakeEvent({ userId: ownerId, likesEnabled: true }), { likesEnabled: false });

      expect(eventRepoMock.update.mock.calls[0][0].likesEnabled).toBe(false);
    });
  });

  describe('event days', () => {
    const ownerId = faker.string.uuid();

    it('should close the last day at midnight in Brasília', async () => {
      const event = fakeEvent({ userId: ownerId, availableUntil: new Date('2027-01-14T23:59:59.999Z') });
      eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
      eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

      await service.execute({
        id: event.id.toValue(),
        userId: ownerId,
        startAt: new Date('2026-12-13T03:00:00.000Z'),
        endAt: new Date('2026-12-15T03:00:00.000Z'),
      });

      const updated = eventRepoMock.update.mock.calls[0][0];
      expect(updated.startAt.toISOString()).toBe('2026-12-13T03:00:00.000Z');
      expect(updated.endAt.toISOString()).toBe('2026-12-16T02:59:59.999Z');
      expect(updated.availableUntil.toISOString()).toBe('2027-01-15T02:59:59.999Z');
    });
  });

  describe('challenges', () => {
    const ownerId = faker.string.uuid();

    const execute = (event: ReturnType<typeof fakeEvent>, overrides = {}) => {
      eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
      eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

      return service.execute({ id: event.id.toValue(), userId: ownerId, ...overrides });
    };

    it('should seed the default challenges when the organizer turns them on', async () => {
      const event = fakeEvent({ userId: ownerId, challengesEnabled: false });

      await execute(event, { challengesEnabled: true });

      expect(eventRepoMock.update.mock.calls[0][0].challengesEnabled).toBe(true);
      expect(seedDefaultChallengesMock.execute).toHaveBeenCalledWith({
        eventId: event.id,
        eventType: EventTypeEnum.OTHER,
      });
    });

    it('should not seed again when challenges were already on', async () => {
      const event = fakeEvent({ userId: ownerId, challengesEnabled: true });

      await execute(event, { challengesEnabled: true });

      expect(seedDefaultChallengesMock.execute).not.toHaveBeenCalled();
    });

    it('should keep the current flag and prize when the form does not send the flag', async () => {
      const event = fakeEvent({ userId: ownerId, challengesEnabled: true, challengePrize: 'Espumante' });

      await execute(event, { name: 'Novo nome' });

      const updated = eventRepoMock.update.mock.calls[0][0];
      expect(updated.challengesEnabled).toBe(true);
      expect(updated.challengePrize).toBe('Espumante');
      expect(seedDefaultChallengesMock.execute).not.toHaveBeenCalled();
    });

    it('should turn challenges off without touching the prize', async () => {
      const event = fakeEvent({ userId: ownerId, challengesEnabled: true, challengePrize: 'Espumante' });

      await execute(event, { challengesEnabled: false });

      const updated = eventRepoMock.update.mock.calls[0][0];
      expect(updated.challengesEnabled).toBe(false);
      expect(updated.challengePrize).toBe('Espumante');
    });

    it('should switch the challenge mode', async () => {
      const event = fakeEvent({
        userId: ownerId,
        challengesEnabled: true,
        challengeMode: ChallengeModeEnum.DRAW,
      });

      await execute(event, { challengeMode: ChallengeModeEnum.LIST });

      expect(eventRepoMock.update.mock.calls[0][0].challengeMode).toBe(ChallengeModeEnum.LIST);
    });

    it('should keep the challenge mode when the form does not send it', async () => {
      const event = fakeEvent({
        userId: ownerId,
        challengesEnabled: true,
        challengeMode: ChallengeModeEnum.DRAW,
      });

      await execute(event, { name: 'Novo nome' });

      expect(eventRepoMock.update.mock.calls[0][0].challengeMode).toBe(ChallengeModeEnum.DRAW);
    });
  });
});
