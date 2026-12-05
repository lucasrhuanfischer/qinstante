import { faker } from '@faker-js/faker';

import SyncEventPaymentErrors from './syncEventPayment.error';
import { SyncEventPaymentService } from './syncEventPayment.service';

import Payment from '@/module/billing/domain/payment/payment';
import PaymentStatus from '@/module/billing/domain/payment/paymentStatus';
import { fakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { FakeEventRepository } from '@/module/event/repositories/tests/repositories/fakeEvent.repository';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import * as paymentGatewayFactory from '@/shared/infra/paymentGateway/factories/paymentGateway';
import { EventStatusEnum, PaymentStatusEnum } from '@/shared/types';

const makePendingEvent = (userId = faker.string.uuid()) => {
  const event = fakeEvent({ status: EventStatusEnum.PENDING_PAYMENT, userId });

  event.payment = Payment.create({
    planId: UniqueEntityID.create(),
    integratorId: 'cs_test_123',
    status: PaymentStatus.create(PaymentStatusEnum.PENDING),
    amount: 20000,
    paymentUrl: 'https://checkout.stripe.test/cs_test_123',
  });

  return event;
};

describe('SyncEventPaymentService', () => {
  const eventRepoMock = new FakeEventRepository();
  const service = new SyncEventPaymentService(eventRepoMock);
  const getPaymentLinkStatus = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(paymentGatewayFactory, 'makePaymentGatewayByType').mockReturnValue({
      createPaymentLink: jest.fn(),
      getPaymentLinkStatus,
    });
  });

  it('should publish the event when the payment link was paid', async () => {
    const event = makePendingEvent();
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    getPaymentLinkStatus.mockResolvedValueOnce('paid');

    const result = await service.execute({
      id: event.id.toValue(),
      userId: event.userId.toValue(),
      isAdmin: false,
    });

    expect(getPaymentLinkStatus).toHaveBeenCalledWith('cs_test_123');
    expect(result.status.value).toBe(EventStatusEnum.PUBLISHED);
    expect(result.payment.status.value).toBe(PaymentStatusEnum.APPROVED);
    expect(result.payment.paidAt).toBeInstanceOf(Date);
    expect(eventRepoMock.update).toHaveBeenCalledWith(event);
  });

  it('should keep the event pending when the payment link was not paid yet', async () => {
    const event = makePendingEvent();
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    getPaymentLinkStatus.mockResolvedValueOnce('unpaid');

    const result = await service.execute({
      id: event.id.toValue(),
      userId: event.userId.toValue(),
      isAdmin: false,
    });

    expect(result.status.value).toBe(EventStatusEnum.PENDING_PAYMENT);
    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should not query the gateway when the event is not pending payment', async () => {
    const event = fakeEvent({ status: EventStatusEnum.PUBLISHED });
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await service.execute({ id: event.id.toValue(), userId: event.userId.toValue(), isAdmin: false });

    expect(getPaymentLinkStatus).not.toHaveBeenCalled();
    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });

  it('should let an admin sync an event from another user', async () => {
    const event = makePendingEvent();
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    getPaymentLinkStatus.mockResolvedValueOnce('paid');

    const result = await service.execute({
      id: event.id.toValue(),
      userId: faker.string.uuid(),
      isAdmin: true,
    });

    expect(result.status.value).toBe(EventStatusEnum.PUBLISHED);
  });

  it('should throw not found when the event belongs to another user', async () => {
    const event = makePendingEvent();
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);

    await expect(
      service.execute({ id: event.id.toValue(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(SyncEventPaymentErrors.NotFound);
    expect(getPaymentLinkStatus).not.toHaveBeenCalled();
  });

  it('should throw not found when the event does not exist', async () => {
    eventRepoMock.findCompleteById.mockResolvedValueOnce(null);

    await expect(
      service.execute({ id: faker.string.uuid(), userId: faker.string.uuid(), isAdmin: false }),
    ).rejects.toThrow(SyncEventPaymentErrors.NotFound);
  });

  it('should throw gateway unavailable when the gateway fails', async () => {
    const event = makePendingEvent();
    eventRepoMock.findCompleteById.mockResolvedValueOnce(event);
    getPaymentLinkStatus.mockRejectedValueOnce(new Error('stripe down'));

    await expect(
      service.execute({ id: event.id.toValue(), userId: event.userId.toValue(), isAdmin: false }),
    ).rejects.toThrow(SyncEventPaymentErrors.GatewayUnavailable);
    expect(eventRepoMock.update).not.toHaveBeenCalled();
  });
});
