import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { Test, TestingModule } from '@nestjs/testing';
import { addDays, endOfDay, subDays } from 'date-fns';

import CreateEventErrors from './createEvent.error';
import { CreateEventService } from './createEvent.service';
import { CreateEventDTO } from './dto/createEvent.dto';

import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';
import { fakePlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { FakePlanRepository } from '@/module/billing/repositories/tests/repositories/fakePlan.repository';
import { CreatePaymentService } from '@/module/billing/useCases/payment/createPayment/createPayment.service';
import EventSlug from '@/module/event/domain/event/eventSlug';
import { AddAccessToEvent } from '@/module/event/domain/eventAccess/services/addAccessToEvent/addAccessToEvent.service';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { AddFileService } from '@/module/shared/domain/file/services/addFile/addFile.service';
import { BuildPathService } from '@/module/shared/domain/file/services/buildPath/buildPath';
import { fakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { FakeFileRepository } from '@/module/shared/repositories/tests/repositories/fakeFile.repository';
import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { FakeFileStoreService } from '@/shared/test/services';
import { EventStatusEnum } from '@/shared/types/event/event';

const makePayload = (overrides?: Partial<CreateEventDTO>): CreateEventDTO => {
  return {
    userId: faker.string.uuid(),
    name: faker.person.fullName(),
    slug: faker.string.uuid(),
    startAt: new Date(),
    endAt: new Date(),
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

describe('CreateEventService', () => {
  let service: CreateEventService;
  let addAccessToEvent: AddAccessToEvent;

  const eventRepoMock = new FakeEventRepository();
  const userRepoMock = new FakeUserRepository();
  const planRepoMock = new FakePlanRepository();

  const fileRepoMock = new FakeFileRepository();
  const fileStoreServiceMock = new FakeFileStoreService();
  const buildPathServiceMock = new BuildPathService();

  const addFileService = new AddFileService(fileRepoMock, fileStoreServiceMock, buildPathServiceMock);

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CreateEventService,
        {
          provide: IEventRepositorySymbol,
          useValue: eventRepoMock,
        },
        {
          provide: AddFileService,
          useValue: addFileService,
        },
        {
          provide: IUserRepositorySymbol,
          useValue: userRepoMock,
        },
        {
          provide: IPlanRepositorySymbol,
          useValue: planRepoMock,
        },
        AddAccessToEvent,
        {
          provide: CreatePaymentService,
          useValue: {
            /**@todo: create a instance of the create payment service and create tests scenes for the payment service */
            execute: jest.fn().mockResolvedValue(null),
          },
        },
      ],
    }).compile();

    eventRepoMock.findBySlug.mockResolvedValue(null);
    eventRepoMock.countTrialsByUserIdSince.mockResolvedValue(0);
    userRepoMock.findById.mockResolvedValue(fakeUser());
    planRepoMock.findByType.mockResolvedValue(fakePlan());

    service = module.get<CreateEventService>(CreateEventService);
    addAccessToEvent = module.get<AddAccessToEvent>(AddAccessToEvent);

    fileRepoMock.create.mockResolvedValue(fakeFile());

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a event successfully', async () => {
    const payload = makePayload();

    const event = fakeEvent(payload);

    eventRepoMock.save.mockResolvedValueOnce(event);

    const spyAccessService = jest.spyOn(addAccessToEvent, 'execute');

    const result = await service.execute(payload);

    expect(eventRepoMock.save).toHaveBeenCalled();
    expect(result.userId.toValue()).toEqual(event.userId.toValue());
    expect(result.slug.value).toEqual(event.slug.value);
    expect(spyAccessService).toHaveBeenCalled();
  });

  it('should throw an error if the event slug is not valid', async () => {
    const payload = makePayload({ slug: '-invalid' });

    await expect(service.execute(payload)).rejects.toThrow(GenericErrors.InvalidParam);

    expect(eventRepoMock.save).not.toHaveBeenCalled();
  });

  it('should throw an error if the event startAt is not valid', async () => {
    const payload = makePayload({ startAt: null });

    await expect(service.execute(payload)).rejects.toThrow(GenericErrors.InvalidParam);

    expect(eventRepoMock.save).not.toHaveBeenCalled();
  });

  it('should throw an error if the event slug is already in use', async () => {
    const payload = makePayload({ slug: 'existing-slug' });

    eventRepoMock.findBySlug.mockResolvedValueOnce(fakeEvent(payload));

    await expect(service.execute(payload)).rejects.toThrow(CreateEventErrors.SlugAlreadyInUse);

    expect(eventRepoMock.findBySlug).toHaveBeenCalledWith(EventSlug.create(payload.slug));
    expect(eventRepoMock.save).not.toHaveBeenCalled();
  });

  it('should throw an error if the event days range is greater than the maximum allowed', async () => {
    const payload = makePayload({ startAt: new Date(), endAt: addDays(new Date(), 8) });

    await expect(service.execute(payload)).rejects.toThrow(CreateEventErrors.InvalidEventDaysRange);

    expect(eventRepoMock.save).not.toHaveBeenCalled();
  });

  it('should create a trial event in DRAFT status (no payment)', async () => {
    const payload = makePayload({ isTrial: true });

    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    const result = await service.execute(payload);

    expect(result.isTrial).toBe(true);
    expect(result.status.value).toBe(EventStatusEnum.DRAFT);
    expect(result.paymentId).toBeUndefined();
  });

  it('should throw TrialMaxDurationExceeded when a trial exceeds the max duration', async () => {
    const payload = makePayload({ isTrial: true, startAt: new Date(), endAt: addDays(new Date(), 8) });

    await expect(service.execute(payload)).rejects.toThrow(CreateEventErrors.TrialMaxDurationExceeded);

    expect(eventRepoMock.save).not.toHaveBeenCalled();
  });

  describe('trial guest window', () => {
    it.each([
      { accessDays: 30, expectedDays: 7 },
      { accessDays: 3, expectedDays: 3 },
      { accessDays: null, expectedDays: 7 },
      { accessDays: 0, expectedDays: 7 },
    ])('should give $expectedDays days after the end when the plan gives $accessDays', async (scenario) => {
      const payload = makePayload({ isTrial: true });

      planRepoMock.findByType.mockResolvedValueOnce(fakePlan({ accessDays: scenario.accessDays }));
      eventRepoMock.save.mockImplementationOnce(async (event) => event);

      const result = await service.execute(payload);

      expect(result.availableUntil).toEqual(endOfDay(addDays(payload.endAt, scenario.expectedDays)));
    });

    it('should give 7 days after the end when there is no plan', async () => {
      const payload = makePayload({ isTrial: true });

      planRepoMock.findByType.mockResolvedValueOnce(null);
      eventRepoMock.save.mockImplementationOnce(async (event) => event);

      const result = await service.execute(payload);

      expect(result.availableUntil).toEqual(endOfDay(addDays(payload.endAt, 7)));
    });
  });

  describe('trial slug', () => {
    it('should append a suffix when the trial slug is already in use', async () => {
      const payload = makePayload({ isTrial: true, slug: 'casamento-ana-e-joao' });

      eventRepoMock.findBySlug.mockResolvedValueOnce(fakeEvent());
      eventRepoMock.save.mockImplementationOnce(async (event) => event);

      const result = await service.execute(payload);

      expect(result.slug.value).toBe('casamento-ana-e-joao-2');
    });

    it('should keep the suffixed slug within 50 characters and without a separator before the suffix', async () => {
      const base = `${'a'.repeat(47)}-bb`;
      const payload = makePayload({ isTrial: true, slug: base });

      eventRepoMock.findBySlug.mockResolvedValueOnce(fakeEvent());
      eventRepoMock.save.mockImplementationOnce(async (event) => event);

      const result = await service.execute(payload);

      expect(base).toHaveLength(50);
      expect(result.slug.value.length).toBeLessThanOrEqual(50);
      expect(result.slug.value).toBe(`${'a'.repeat(47)}-2`);
    });
  });

  describe('trial weekly limit', () => {
    it('should throw TrialWeeklyLimitReached when the account created a trial in the last 7 days', async () => {
      const payload = makePayload({ isTrial: true, isAdmin: false });

      eventRepoMock.countTrialsByUserIdSince.mockResolvedValueOnce(1);

      await expect(service.execute(payload)).rejects.toThrow(CreateEventErrors.TrialWeeklyLimitReached);

      const [userId, since] = eventRepoMock.countTrialsByUserIdSince.mock.calls[0];

      expect(userId).toBe(payload.userId);
      expect(Math.abs(since.getTime() - subDays(new Date(), 7).getTime())).toBeLessThan(60 * 1000);
      expect(eventRepoMock.save).not.toHaveBeenCalled();
    });

    it('should create the trial when the account has no trial in the last 7 days', async () => {
      const payload = makePayload({ isTrial: true, isAdmin: false });

      eventRepoMock.save.mockImplementationOnce(async (event) => event);

      const result = await service.execute(payload);

      expect(eventRepoMock.countTrialsByUserIdSince).toHaveBeenCalled();
      expect(result.isTrial).toBe(true);
    });

    it('should not limit trials created by an admin', async () => {
      const payload = makePayload({ isTrial: true, isAdmin: true });

      eventRepoMock.save.mockImplementationOnce(async (event) => event);

      await service.execute(payload);

      expect(eventRepoMock.countTrialsByUserIdSince).not.toHaveBeenCalled();
    });

    it('should not count trials when the event is not a trial', async () => {
      const payload = makePayload({ isAdmin: false });

      eventRepoMock.save.mockImplementationOnce(async (event) => event);

      await service.execute(payload);

      expect(eventRepoMock.countTrialsByUserIdSince).not.toHaveBeenCalled();
    });
  });
});
