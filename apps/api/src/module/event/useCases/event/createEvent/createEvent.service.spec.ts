import { faker } from '@faker-js/faker';
import { File } from '@nest-lab/fastify-multer';
import { Test, TestingModule } from '@nestjs/testing';
import { addDays } from 'date-fns';

import CreateEventErrors from './createEvent.error';
import { CreateEventService } from './createEvent.service';
import { CreateEventDTO } from './dto/createEvent.dto';

import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';
import { fakeCoupon } from '@/module/billing/repositories/tests/entities/fakeCoupon';
import { fakePlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { FakePlanRepository } from '@/module/billing/repositories/tests/repositories/fakePlan.repository';
import RedeemCouponErrors from '@/module/billing/useCases/coupon/redeemCoupon/redeemCoupon.error';
import { RedeemCouponService } from '@/module/billing/useCases/coupon/redeemCoupon/redeemCoupon.service';
import { CreatePaymentService } from '@/module/billing/useCases/payment/createPayment/createPayment.service';
import EventSlug from '@/module/event/domain/event/eventSlug';
import { AddAccessToEvent } from '@/module/event/domain/eventAccess/services/addAccessToEvent/addAccessToEvent.service';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import { SeedDefaultChallengesService } from '@/module/event/useCases/challenge/seedDefaultChallenges/seedDefaultChallenges.service';
import { AddFileService } from '@/module/shared/domain/file/services/addFile/addFile.service';
import { BuildPathService } from '@/module/shared/domain/file/services/buildPath/buildPath';
import { fakeFile } from '@/module/shared/repositories/tests/entities/fakeFile';
import { FakeFileRepository } from '@/module/shared/repositories/tests/repositories/fakeFile.repository';
import { fakeUser } from '@/module/user/repositories/tests/entities/fakeUser';
import { FakeUserRepository } from '@/module/user/repositories/tests/repositories/fakeUser.repository';
import { IUserRepositorySymbol } from '@/module/user/repositories/user.repository.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { FakeFileStoreService } from '@/shared/test/services';
import { ChallengeModeEnum, EventTypeEnum } from '@/shared/types/event/event';

const makePayload = (overrides?: Partial<CreateEventDTO>): CreateEventDTO => {
  return {
    userId: faker.string.uuid(),
    name: faker.person.fullName(),
    slug: faker.string.uuid(),
    startAt: new Date(),
    endAt: new Date(),
    image: makeFile(),
    termsVersion: '2026-12-31',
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
  let createPaymentService: CreatePaymentService;

  const eventRepoMock = new FakeEventRepository();
  const userRepoMock = new FakeUserRepository();
  const planRepoMock = new FakePlanRepository();

  const fileRepoMock = new FakeFileRepository();
  const fileStoreServiceMock = new FakeFileStoreService();
  const buildPathServiceMock = new BuildPathService();

  const addFileService = new AddFileService(fileRepoMock, fileStoreServiceMock, buildPathServiceMock);
  const seedDefaultChallengesMock = { execute: jest.fn() };
  const redeemCouponMock = { execute: jest.fn() };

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
        { provide: SeedDefaultChallengesService, useValue: seedDefaultChallengesMock },
        { provide: RedeemCouponService, useValue: redeemCouponMock },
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
    userRepoMock.findById.mockResolvedValue(fakeUser());
    planRepoMock.findByType.mockResolvedValue(fakePlan());

    service = module.get<CreateEventService>(CreateEventService);
    addAccessToEvent = module.get<AddAccessToEvent>(AddAccessToEvent);
    createPaymentService = module.get<CreatePaymentService>(CreatePaymentService);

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

  it('should record which terms version was accepted and when', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    const result = await service.execute(makePayload({ termsVersion: '2026-12-31' }));

    expect(result.termsVersion).toBe('2026-12-31');
    expect(result.termsAcceptedAt).toBeInstanceOf(Date);
  });

  it('should reject an organizer who did not accept the terms', async () => {
    await expect(service.execute(makePayload({ termsVersion: undefined }))).rejects.toThrow(
      CreateEventErrors.TermsNotAccepted,
    );

    expect(eventRepoMock.save).not.toHaveBeenCalled();
  });

  it('should let an admin create an event without accepting the terms', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    const result = await service.execute(makePayload({ isAdmin: true, termsVersion: undefined }));

    expect(result.termsAcceptedAt).toBeUndefined();
  });

  it('should use Brasília day boundaries for both the date picker and the onboarding payloads', async () => {
    planRepoMock.findByType.mockResolvedValueOnce(fakePlan({ accessDays: 30 }));
    eventRepoMock.save.mockImplementation(async (event) => event);

    const fromDatePicker = await service.execute(
      makePayload({
        startAt: new Date('2026-12-13T03:00:00.000Z'),
        endAt: new Date('2026-12-15T03:00:00.000Z'),
      }),
    );

    expect(fromDatePicker.startAt.toISOString()).toBe('2026-12-13T03:00:00.000Z');
    expect(fromDatePicker.endAt.toISOString()).toBe('2026-12-16T02:59:59.999Z');
    expect(fromDatePicker.availableUntil.toISOString()).toBe('2027-01-15T02:59:59.999Z');

    const fromOnboarding = await service.execute(
      makePayload({
        startAt: new Date('2026-12-15T03:00:00.000Z'),
        endAt: new Date('2026-12-16T02:59:59.999Z'),
      }),
    );

    expect(fromOnboarding.startAt.toISOString()).toBe('2026-12-15T03:00:00.000Z');
    expect(fromOnboarding.endAt.toISOString()).toBe('2026-12-16T02:59:59.999Z');

    eventRepoMock.save.mockReset();
  });

  it('should send the onboarding return path to the payment when created from the onboarding', async () => {
    const payload = makePayload({ fromOnboarding: true });

    eventRepoMock.save.mockResolvedValueOnce(fakeEvent(payload));

    await service.execute(payload);

    expect(createPaymentService.execute).toHaveBeenCalledWith(
      expect.objectContaining({ successPath: '/criar-evento?evento={eventId}' }),
    );
  });

  it('should keep the default success url when not created from the onboarding', async () => {
    const payload = makePayload();

    eventRepoMock.save.mockResolvedValueOnce(fakeEvent(payload));

    await service.execute(payload);

    expect(createPaymentService.execute).toHaveBeenCalledWith(
      expect.objectContaining({ successPath: undefined }),
    );
  });

  it('should not touch coupons when no code is sent', async () => {
    const payload = makePayload();

    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    const result = await service.execute(payload);

    expect(redeemCouponMock.execute).not.toHaveBeenCalled();
    expect(result.couponId).toBeUndefined();
    expect(createPaymentService.execute).toHaveBeenCalledWith(expect.objectContaining({ coupon: undefined }));
  });

  it('should redeem the coupon for the organizer and send it to the payment', async () => {
    const coupon = fakeCoupon();
    const payload = makePayload({ couponCode: coupon.code });

    redeemCouponMock.execute.mockResolvedValueOnce(coupon);
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    const result = await service.execute(payload);

    expect(redeemCouponMock.execute).toHaveBeenCalledWith({ code: coupon.code, userId: payload.userId });
    expect(createPaymentService.execute).toHaveBeenCalledWith(expect.objectContaining({ coupon }));
    expect(result.couponId?.toValue()).toBe(coupon.id.toValue());
  });

  it('should publish the event right away when the coupon covers the whole price', async () => {
    const coupon = fakeCoupon();
    const payload = makePayload({ couponCode: coupon.code });

    redeemCouponMock.execute.mockResolvedValueOnce(coupon);
    (createPaymentService.execute as jest.Mock).mockResolvedValueOnce(null);
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    const result = await service.execute(payload);

    expect(result.status.value).toBe('published');
    expect(result.couponId?.toValue()).toBe(coupon.id.toValue());
  });

  it('should not create the event when the coupon is rejected', async () => {
    const payload = makePayload({ couponCode: 'EXPIRADO' });

    redeemCouponMock.execute.mockRejectedValueOnce(new RedeemCouponErrors.Expired());

    await expect(service.execute(payload)).rejects.toThrow(RedeemCouponErrors.Expired);
    expect(eventRepoMock.save).not.toHaveBeenCalled();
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

  it('should turn challenges on by default and seed the default challenges', async () => {
    const payload = makePayload();

    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    const result = await service.execute(payload);

    expect(eventRepoMock.save.mock.calls[0][0].challengesEnabled).toBe(true);
    expect(seedDefaultChallengesMock.execute).toHaveBeenCalledWith({
      eventId: result.id,
      eventType: EventTypeEnum.OTHER,
    });
  });

  it('should seed the challenges of the chosen event type', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    const result = await service.execute(makePayload({ type: EventTypeEnum.CORPORATE }));

    expect(result.type).toBe(EventTypeEnum.CORPORATE);
    expect(seedDefaultChallengesMock.execute).toHaveBeenCalledWith({
      eventId: result.id,
      eventType: EventTypeEnum.CORPORATE,
    });
  });

  it('should turn likes on by default', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    await service.execute(makePayload());

    expect(eventRepoMock.save.mock.calls[0][0].likesEnabled).toBe(true);
  });

  it('should keep likes off when the organizer turns them off', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    await service.execute(makePayload({ likesEnabled: false }));

    expect(eventRepoMock.save.mock.calls[0][0].likesEnabled).toBe(false);
  });

  it('should not seed challenges when the organizer turns them off', async () => {
    const payload = makePayload({ challengesEnabled: false });

    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    await service.execute(payload);

    expect(eventRepoMock.save.mock.calls[0][0].challengesEnabled).toBe(false);
    expect(seedDefaultChallengesMock.execute).not.toHaveBeenCalled();
  });

  it('should default new events to the challenge list', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    await service.execute(makePayload());

    expect(eventRepoMock.save.mock.calls[0][0].challengeMode).toBe(ChallengeModeEnum.LIST);
  });

  it('should keep the draw mode when the organizer picks it', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    await service.execute(makePayload({ challengeMode: ChallengeModeEnum.DRAW }));

    expect(eventRepoMock.save.mock.calls[0][0].challengeMode).toBe(ChallengeModeEnum.DRAW);
  });
  it('should save the trimmed prize described by the organizer', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    await service.execute(makePayload({ challengePrize: '  Jantar para dois  ' }));

    expect(eventRepoMock.save.mock.calls[0][0].challengePrize).toBe('Jantar para dois');
  });

  it.each([undefined, '', '   '])(
    'should leave the challenges just for fun when the prize is %p',
    async (prize) => {
      eventRepoMock.save.mockImplementationOnce(async (event) => event);

      await service.execute(makePayload({ challengePrize: prize }));

      expect(eventRepoMock.save.mock.calls[0][0].challengePrize).toBeNull();
    },
  );

  it('should drop the prize when the challenges are turned off', async () => {
    eventRepoMock.save.mockImplementationOnce(async (event) => event);

    await service.execute(makePayload({ challengesEnabled: false, challengePrize: 'Jantar para dois' }));

    expect(eventRepoMock.save.mock.calls[0][0].challengePrize).toBeNull();
  });
});
