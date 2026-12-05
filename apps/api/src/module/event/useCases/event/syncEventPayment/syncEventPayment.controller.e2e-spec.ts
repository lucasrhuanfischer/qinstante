import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';

import { upsertEventBasicPlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import * as paymentGatewayFactory from '@/shared/infra/paymentGateway/factories/paymentGateway';
import { IPaymentGateway } from '@/shared/infra/paymentGateway/paymentGateway.interface';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventStatusEnum, PaymentStatusEnum } from '@/shared/types';

const insertPendingEvent = async (userId: string) => {
  const plan = await upsertEventBasicPlan();
  const payment = await prisma.paymentModel.create({
    data: {
      integrator: 'stripe',
      integratorId: `cs_test_${Date.now()}`,
      planId: plan.id,
      status: PaymentStatusEnum.PENDING,
      amount: 20000,
      paymentUrl: 'https://checkout.stripe.test',
    },
  });

  return insertFakeEvent({ userId, status: EventStatusEnum.PENDING_PAYMENT, paymentId: payment.id });
};

describe('SyncEventPaymentController (e2e)', () => {
  let authInfos: IAuthenticatedUserData;

  beforeAll(async () => {
    authInfos = await getAuthenticatedUser();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('POST /v1/event/:id/payment/sync', () => {
    it('should publish the event when the checkout was paid', async () => {
      const event = await insertPendingEvent(authInfos.userId);
      const gateway = { getPaymentLinkStatus: jest.fn().mockResolvedValue('paid') };
      jest
        .spyOn(paymentGatewayFactory, 'makePaymentGatewayByType')
        .mockReturnValue(gateway as unknown as IPaymentGateway);

      const response = await request()
        .post(`/v1/event/${event.id}/payment/sync`)
        .set('authorization', `Bearer ${authInfos.accessToken}`)
        .expect(HttpStatus.CREATED);

      expect(response.body.data.status).toBe(EventStatusEnum.PUBLISHED);

      const saved = await prisma.eventModel.findUnique({ where: { id: event.id }, include: { payment: true } });
      expect(saved.status).toBe(EventStatusEnum.PUBLISHED);
      expect(saved.payment.status).toBe(PaymentStatusEnum.APPROVED);
      expect(saved.payment.paidAt).not.toBeNull();
    });

    it('should not let a user sync an event from another user', async () => {
      const event = await insertPendingEvent(authInfos.userId);
      const otherUser = await getAuthenticatedUser(crypto.randomUUID());

      await request()
        .post(`/v1/event/${event.id}/payment/sync`)
        .set('authorization', `Bearer ${otherUser.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });

    it('should require authentication', async () => {
      const event = await insertPendingEvent(authInfos.userId);

      await request().post(`/v1/event/${event.id}/payment/sync`).expect(HttpStatus.UNAUTHORIZED);
    });
  });
});
