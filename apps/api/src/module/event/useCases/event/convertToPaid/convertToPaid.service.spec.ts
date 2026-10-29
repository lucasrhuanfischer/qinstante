import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';
import { addDays, endOfDay } from 'date-fns';

import ConvertToPaidErrors from './convertToPaid.error';
import { ConvertToPaidService } from './convertToPaid.service';

import Payment from '@/module/billing/domain/payment/payment';
import PaymentStatus from '@/module/billing/domain/payment/paymentStatus';
import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';
import { fakePlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { FakePlanRepository } from '@/module/billing/repositories/tests/repositories/fakePlan.repository';
import { CreatePaymentService } from '@/module/billing/useCases/payment/createPayment/createPayment.service';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { EventStatusEnum, PaymentStatusEnum } from '@/shared/types';

const makePayment = (status = PaymentStatusEnum.PENDING) =>
  Payment.create({
    planId: UniqueEntityID.create(),
    integratorId: 'pi_test',
    status: PaymentStatus.create(status),
    amount: 1000,
    paymentUrl: 'https://stripe.test/checkout',
  });

describe('ConvertToPaidService', () => {
  let service: ConvertToPaidService;

  const eventRepoMock = new FakeEventRepository();
  const planRepoMock = new FakePlanRepository();
  const createPaymentMock = { execute: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConvertToPaidService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IPlanRepositorySymbol, useValue: planRepoMock },
        { provide: CreatePaymentService, useValue: createPaymentMock },
      ],
    }).compile();

    service = module.get<ConvertToPaidService>(ConvertToPaidService);
    jest.clearAllMocks();
  });

  it('should throw EventNotFound when the event does not exist', async () => {
    eventRepoMock.findCompleteById.mockResolvedValueOnce(null);

    await expect(
      service.execute({ eventId: faker.string.uuid(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(ConvertToPaidErrors.EventNotFound);
  });

  it('should throw EventNotFound when a non-admin is not the owner', async () => {
    const event = fakeEvent({ userId: faker.string.uuid(), isTrial: true });
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ eventId: event.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(ConvertToPaidErrors.EventNotFound);

    expect(createPaymentMock.execute).not.toHaveBeenCalled();
  });

  it('should throw EventNotConvertible when the event is not a trial', async () => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, isTrial: false, status: EventStatusEnum.DRAFT });
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(service.execute({ eventId: event.id.toValue(), userId, isAdmin: false })).rejects.toThrow(
      ConvertToPaidErrors.EventNotConvertible,
    );

    expect(createPaymentMock.execute).not.toHaveBeenCalled();
    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it.each([
    EventStatusEnum.PUBLISHED,
    EventStatusEnum.IN_PROGRESS,
    EventStatusEnum.COMPLETED,
    EventStatusEnum.CANCELLED,
  ])('should throw EventNotConvertible when the trial is %s', async (status) => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, isTrial: true, status });
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(service.execute({ eventId: event.id.toValue(), userId, isAdmin: false })).rejects.toThrow(
      ConvertToPaidErrors.EventNotConvertible,
    );

    expect(createPaymentMock.execute).not.toHaveBeenCalled();
  });

  it('should return the same event when the trial already has an open checkout', async () => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, isTrial: true, status: EventStatusEnum.PENDING_PAYMENT });
    event.payment = makePayment();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    const result = await service.execute({ eventId: event.id.toValue(), userId, isAdmin: false });

    expect(createPaymentMock.execute).not.toHaveBeenCalled();
    expect(eventRepoMock.update).not.toHaveBeenCalled();
    expect(result).toBe(event);
  });

  it('should create a new checkout when the pending trial payment is no longer open', async () => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, isTrial: true, status: EventStatusEnum.PENDING_PAYMENT });
    event.payment = makePayment(PaymentStatusEnum.EXPIRED);
    const newPayment = makePayment();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    planRepoMock.findByType.mockResolvedValueOnce(fakePlan({ price: 14990 }));
    createPaymentMock.execute.mockResolvedValueOnce(newPayment);

    const result = await service.execute({ eventId: event.id.toValue(), userId, isAdmin: false });

    expect(createPaymentMock.execute).toHaveBeenCalled();
    expect(result.payment).toBe(newPayment);
    expect(result.status.value).toBe(EventStatusEnum.PENDING_PAYMENT);
  });

  it('should create a payment and mark a draft trial as pending payment', async () => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, isTrial: true, status: EventStatusEnum.DRAFT });
    const payment = makePayment();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    planRepoMock.findByType.mockResolvedValueOnce(fakePlan({ price: 14990 }));
    createPaymentMock.execute.mockResolvedValueOnce(payment);
    eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

    const result = await service.execute({ eventId: event.id.toValue(), userId, isAdmin: false });

    expect(createPaymentMock.execute).toHaveBeenCalled();
    expect(eventRepoMock.update).toHaveBeenCalled();
    expect(result.status.value).toBe(EventStatusEnum.PENDING_PAYMENT);
    expect(result.payment).toBe(payment);
    expect(result.isTrial).toBe(true);
  });

  it('should let an admin convert a trial owned by another user', async () => {
    const event = fakeEvent({ userId: faker.string.uuid(), isTrial: true, status: EventStatusEnum.DRAFT });

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    planRepoMock.findByType.mockResolvedValueOnce(fakePlan({ price: 14990 }));
    createPaymentMock.execute.mockResolvedValueOnce(makePayment());

    const result = await service.execute({
      eventId: event.id.toValue(),
      userId: faker.string.uuid(),
      isAdmin: true,
    });

    expect(result.status.value).toBe(EventStatusEnum.PENDING_PAYMENT);
  });

  it('should publish the trial and lift its limits when the plan is free', async () => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, isTrial: true, status: EventStatusEnum.DRAFT });

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    planRepoMock.findByType.mockResolvedValueOnce(fakePlan({ price: 0, accessDays: 30 }));
    createPaymentMock.execute.mockResolvedValueOnce(null);

    const result = await service.execute({ eventId: event.id.toValue(), userId, isAdmin: false });

    expect(result.status.value).toBe(EventStatusEnum.PUBLISHED);
    expect(result.isTrial).toBe(false);
    expect(result.availableUntil).toEqual(endOfDay(addDays(event.endAt, 30)));
    expect(eventRepoMock.update).toHaveBeenCalledWith(result);
  });

  it('should throw PlanNotFound when there is no plan to charge', async () => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, isTrial: true, status: EventStatusEnum.DRAFT });

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    planRepoMock.findByType.mockResolvedValueOnce(null);

    await expect(service.execute({ eventId: event.id.toValue(), userId, isAdmin: false })).rejects.toThrow(
      ConvertToPaidErrors.PlanNotFound,
    );

    expect(createPaymentMock.execute).not.toHaveBeenCalled();
  });
});
