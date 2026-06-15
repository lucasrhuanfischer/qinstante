import { faker } from '@faker-js/faker';
import { Test, TestingModule } from '@nestjs/testing';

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

const makePayment = () =>
  Payment.create({
    planId: UniqueEntityID.create(),
    integratorId: 'pi_test',
    status: PaymentStatus.create(PaymentStatusEnum.PENDING),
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

  it('should throw NotEventOwner when a non-admin is not the owner', async () => {
    const event = fakeEvent({ userId: faker.string.uuid(), isTrial: true });
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ eventId: event.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(ConvertToPaidErrors.NotEventOwner);
  });

  it('should be idempotent when a pending payment with url already exists', async () => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, status: EventStatusEnum.PENDING_PAYMENT });
    event.payment = makePayment();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    const result = await service.execute({ eventId: event.id.toValue(), userId, isAdmin: false });

    expect(createPaymentMock.execute).not.toHaveBeenCalled();
    expect(result).toBe(event);
  });

  it('should create a payment and mark the trial event as pending payment', async () => {
    const userId = faker.string.uuid();
    const event = fakeEvent({ userId, isTrial: true, status: EventStatusEnum.PUBLISHED });
    const payment = makePayment();

    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    planRepoMock.findByType.mockResolvedValueOnce(fakePlan());
    createPaymentMock.execute.mockResolvedValueOnce(payment);
    eventRepoMock.update.mockResolvedValueOnce(event.id.toValue());

    const result = await service.execute({ eventId: event.id.toValue(), userId, isAdmin: false });

    expect(createPaymentMock.execute).toHaveBeenCalled();
    expect(eventRepoMock.update).toHaveBeenCalled();
    expect(result.status.value).toBe(EventStatusEnum.PENDING_PAYMENT);
    expect(result.payment).toBe(payment);
  });
});
