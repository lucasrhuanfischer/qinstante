import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import { upsertEventBasicPlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { insertFakeEvent } from '@/module/event/repositories/tests/entities/fakeEvent';
import { StripePaymentGateway } from '@/shared/infra/paymentGateway/implementations/stripe/stripe';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventStatusEnum } from '@/shared/types/event/event';

describe('ConvertToPaidController (e2e)', () => {
  let owner: IAuthenticatedUserData;
  let createPaymentLinkSpy: jest.SpyInstance;

  beforeAll(async () => {
    owner = await getAuthenticatedUser(uuid());
    await upsertEventBasicPlan();

    createPaymentLinkSpy = jest
      .spyOn(StripePaymentGateway.prototype, 'createPaymentLink')
      .mockImplementation(async () => ({
        integratorId: `cs_test_${faker.string.alphanumeric(16)}`,
        paymentUrl: faker.internet.url(),
      }));
  });

  describe('POST /v1/event/:id/convert-to-paid', () => {
    it('should return 401 without a token', async () => {
      const event = await insertFakeEvent({ userId: owner.userId, isTrial: true });

      await request().post(`/v1/event/${event.id}/convert-to-paid`).expect(HttpStatus.UNAUTHORIZED);
    });

    it('should return 404 for an event owned by someone else', async () => {
      const otherUser = await getAuthenticatedUser(uuid());
      const event = await insertFakeEvent({ userId: otherUser.userId, isTrial: true });

      const response = await request()
        .post(`/v1/event/${event.id}/convert-to-paid`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .expect(HttpStatus.NOT_FOUND);

      expect(response.body.message).toBe('Evento não encontrado');
    });

    it('should return 400 EVENT_NOT_CONVERTIBLE for a published event without charging again', async () => {
      const event = await insertFakeEvent({
        userId: owner.userId,
        isTrial: false,
        status: EventStatusEnum.PUBLISHED,
      });
      createPaymentLinkSpy.mockClear();

      const response = await request()
        .post(`/v1/event/${event.id}/convert-to-paid`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body).toMatchObject({
        statusCode: HttpStatus.BAD_REQUEST,
        code: 'EVENT_NOT_CONVERTIBLE',
      });
      expect(createPaymentLinkSpy).not.toHaveBeenCalled();

      const stored = await prisma.eventModel.findUnique({ where: { id: event.id } });

      expect(stored.paymentId).toBeNull();
    });

    it('should open a checkout for a draft trial and reuse it on a second call', async () => {
      const event = await insertFakeEvent({
        userId: owner.userId,
        isTrial: true,
        status: EventStatusEnum.DRAFT,
      });
      createPaymentLinkSpy.mockClear();

      const first = await request()
        .post(`/v1/event/${event.id}/convert-to-paid`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .expect(HttpStatus.OK);

      expect(first.body.data.status).toBe(EventStatusEnum.PENDING_PAYMENT);
      expect(first.body.data.isTrial).toBe(true);
      expect(first.body.data.payment.paymentUrl).toEqual(expect.any(String));

      const afterFirst = await prisma.eventModel.findUnique({
        where: { id: event.id },
        include: { payment: true },
      });

      expect(afterFirst.status).toBe(EventStatusEnum.PENDING_PAYMENT);
      expect(afterFirst.payment.paymentUrl).toBe(first.body.data.payment.paymentUrl);

      const second = await request()
        .post(`/v1/event/${event.id}/convert-to-paid`)
        .set('authorization', `Bearer ${owner.accessToken}`)
        .expect(HttpStatus.OK);

      const afterSecond = await prisma.eventModel.findUnique({ where: { id: event.id } });

      expect(second.body.data.payment.paymentUrl).toBe(first.body.data.payment.paymentUrl);
      expect(afterSecond.paymentId).toBe(afterFirst.paymentId);
      expect(createPaymentLinkSpy).toHaveBeenCalledTimes(1);
    });
  });
});
