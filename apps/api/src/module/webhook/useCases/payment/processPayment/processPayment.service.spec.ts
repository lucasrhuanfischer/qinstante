import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';
import { addDays, endOfDay } from 'date-fns';

import { ProcessPaymentDTO } from './dto/processPayment.dto';
import { ProcessPaymentService } from './processPayment.service';

import Payment from '@/module/billing/domain/payment/payment';
import PaymentStatus from '@/module/billing/domain/payment/paymentStatus';
import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';
import { fakePlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { FakePlanRepository } from '@/module/billing/repositories/tests/repositories/fakePlan.repository';
import { IEventRepositorySymbol } from '@/module/event/repositories/event.repository.interface';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { EventStatusEnum, PaymentStatusEnum } from '@/shared/types';

const makePayload = (type: ProcessPaymentDTO['type']): ProcessPaymentDTO => ({
  id: faker.string.uuid(),
  object: 'event',
  api_version: '2024-01-01',
  created: Date.now(),
  type,
  data: {
    object: { id: 'cs_test', object: 'checkout.session', api_version: '2024-01-01', created: Date.now() },
  },
});

const makeEventWithPayment = (
  overrides: { isTrial?: boolean; status?: EventStatusEnum; paymentStatus?: PaymentStatusEnum } = {},
) => {
  const event = fakeEvent({
    isTrial: overrides.isTrial ?? true,
    status: overrides.status ?? EventStatusEnum.PENDING_PAYMENT,
  });

  event.payment = Payment.create({
    planId: UniqueEntityID.create(),
    integratorId: 'cs_test',
    status: PaymentStatus.create(overrides.paymentStatus ?? PaymentStatusEnum.PENDING),
    amount: 14990,
    paymentUrl: 'https://stripe.test/checkout',
  });

  return event;
};

describe('ProcessPaymentService', () => {
  let service: ProcessPaymentService;

  const eventRepoMock = new FakeEventRepository();
  const planRepoMock = new FakePlanRepository();

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProcessPaymentService,
        { provide: IEventRepositorySymbol, useValue: eventRepoMock },
        { provide: IPlanRepositorySymbol, useValue: planRepoMock },
      ],
    }).compile();

    service = module.get<ProcessPaymentService>(ProcessPaymentService);
    jest.clearAllMocks();
  });

  it('should publish a trial, lift its limits and recompute the guest window on approval', async () => {
    const event = makeEventWithPayment();

    eventRepoMock.findByPaymentIntegratorId.mockResolvedValueOnce(event);
    planRepoMock.findById.mockResolvedValueOnce(fakePlan({ accessDays: 30 }));

    await service.execute(makePayload('checkout.session.completed'));

    expect(event.status.value).toBe(EventStatusEnum.PUBLISHED);
    expect(event.isTrial).toBe(false);
    expect(event.availableUntil).toEqual(endOfDay(addDays(event.endAt, 30)));
    expect(event.payment.status.value).toBe(PaymentStatusEnum.APPROVED);
    expect(event.payment.paidAt).toBeInstanceOf(Date);
    expect(eventRepoMock.update).toHaveBeenCalledWith(event);
  });

  it('should return an expired trial checkout to draft', async () => {
    const event = makeEventWithPayment();

    eventRepoMock.findByPaymentIntegratorId.mockResolvedValueOnce(event);

    await service.execute(makePayload('checkout.session.expired'));

    expect(event.status.value).toBe(EventStatusEnum.DRAFT);
    expect(event.isTrial).toBe(true);
    expect(event.payment.status.value).toBe(PaymentStatusEnum.EXPIRED);
    expect(eventRepoMock.update).toHaveBeenCalledWith(event);
  });

  it('should return a trial to draft when the async payment fails', async () => {
    const event = makeEventWithPayment();

    eventRepoMock.findByPaymentIntegratorId.mockResolvedValueOnce(event);

    await service.execute(makePayload('checkout.session.async_payment_failed'));

    expect(event.status.value).toBe(EventStatusEnum.DRAFT);
    expect(event.payment.status.value).toBe(PaymentStatusEnum.REJECTED);
  });

  it('should cancel a regular event when its checkout expires', async () => {
    const event = makeEventWithPayment({ isTrial: false });

    eventRepoMock.findByPaymentIntegratorId.mockResolvedValueOnce(event);

    await service.execute(makePayload('checkout.session.expired'));

    expect(event.status.value).toBe(EventStatusEnum.CANCELLED);
    expect(event.payment.status.value).toBe(PaymentStatusEnum.EXPIRED);
  });

  it('should keep a regular event waiting for payment when the async payment fails', async () => {
    const event = makeEventWithPayment({ isTrial: false });

    eventRepoMock.findByPaymentIntegratorId.mockResolvedValueOnce(event);

    await service.execute(makePayload('checkout.session.async_payment_failed'));

    expect(event.status.value).toBe(EventStatusEnum.PENDING_PAYMENT);
    expect(event.payment.status.value).toBe(PaymentStatusEnum.REJECTED);
  });

  it('should not update when the same status is delivered again', async () => {
    const event = makeEventWithPayment({
      paymentStatus: PaymentStatusEnum.EXPIRED,
      status: EventStatusEnum.DRAFT,
    });

    eventRepoMock.findByPaymentIntegratorId.mockResolvedValueOnce(event);

    await service.execute(makePayload('checkout.session.expired'));

    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should ignore an expiration that arrives after the payment was approved', async () => {
    const event = makeEventWithPayment({
      isTrial: false,
      status: EventStatusEnum.PUBLISHED,
      paymentStatus: PaymentStatusEnum.APPROVED,
    });

    eventRepoMock.findByPaymentIntegratorId.mockResolvedValueOnce(event);

    await service.execute(makePayload('checkout.session.expired'));

    expect(event.status.value).toBe(EventStatusEnum.PUBLISHED);
    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should throw NotFound when no event matches the checkout session', async () => {
    eventRepoMock.findByPaymentIntegratorId.mockResolvedValueOnce(null);

    await expect(service.execute(makePayload('checkout.session.completed'))).rejects.toThrow(
      GenericErrors.NotFound,
    );

    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });
});
