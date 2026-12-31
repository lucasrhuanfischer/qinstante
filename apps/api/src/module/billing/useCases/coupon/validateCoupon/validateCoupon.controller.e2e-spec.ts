import { prisma } from '@database/index';
import { faker } from '@faker-js/faker';
import { HttpStatus } from '@nestjs/common';
import { addDays, subMinutes } from 'date-fns';
import { v4 as uuid } from 'uuid';

import { upsertEventBasicPlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import * as paymentGatewayFactory from '@/shared/infra/paymentGateway/factories/paymentGateway';
import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { EventStatusEnum } from '@/shared/types/event/event';

const createCoupon = (data: Partial<Parameters<typeof prisma.couponModel.create>[0]['data']> = {}) =>
  prisma.couponModel.create({
    data: { code: `C${uuid().slice(0, 8)}`.toUpperCase(), discountAmount: 5000, ...data },
  });

describe('Coupon at checkout (e2e)', () => {
  let organizer: IAuthenticatedUserData;
  let planPrice: number;
  const createPaymentLink = jest.fn();

  const createEvent = (couponCode?: string, auth = organizer) => {
    const startAt = addDays(new Date(), 10);
    const req = request()
      .post('/v1/event')
      .set('authorization', `Bearer ${auth.accessToken}`)
      .field('name', faker.lorem.words(3))
      .field('slug', faker.lorem.slug() + uuid().slice(0, 4))
      .field('termsVersion', '2026-12-31')
      .field('startAt', startAt.toISOString())
      .field('endAt', addDays(startAt, 1).toISOString());

    return couponCode ? req.field('couponCode', couponCode) : req;
  };

  beforeAll(async () => {
    organizer = await getAuthenticatedUser(uuid());
    planPrice = (await upsertEventBasicPlan()).price;

    createPaymentLink.mockResolvedValue({
      integratorId: faker.string.uuid(),
      paymentUrl: faker.internet.url(),
    });
    jest
      .spyOn(paymentGatewayFactory, 'makePaymentGatewayByType')
      .mockReturnValue({ createPaymentLink, getPaymentLinkStatus: jest.fn() });
  });

  beforeEach(() => createPaymentLink.mockClear());

  it('should validate a coupon and show the discounted price', async () => {
    const coupon = await createCoupon();

    const result = await request()
      .post('/v1/coupon/validate')
      .set('authorization', `Bearer ${organizer.accessToken}`)
      .send({ code: coupon.code.toLowerCase() })
      .expect(HttpStatus.OK);

    expect(result.body.data).toEqual({
      code: coupon.code,
      discountAmount: 5000,
      planPrice,
      finalAmount: planPrice - 5000,
    });
  });

  it('should require authentication to validate', async () => {
    await request().post('/v1/coupon/validate').send({ code: 'X' }).expect(HttpStatus.UNAUTHORIZED);
  });

  it.each([
    ['inexistente', () => Promise.resolve({ code: 'NAOEXISTE' }), HttpStatus.NOT_FOUND, 'Cupom não encontrado'],
    [
      'desativado',
      () => createCoupon({ enabled: false }),
      HttpStatus.BAD_REQUEST,
      'Este cupom não está mais disponível',
    ],
    [
      'expirado',
      () => createCoupon({ expiresAt: subMinutes(new Date(), 1) }),
      HttpStatus.BAD_REQUEST,
      'Este cupom expirou',
    ],
  ])('should reject a coupon %s', async (_, makeCoupon, status, message) => {
    const coupon = await makeCoupon();

    const result = await request()
      .post('/v1/coupon/validate')
      .set('authorization', `Bearer ${organizer.accessToken}`)
      .send({ code: coupon.code })
      .expect(status);

    expect(result.body.message).toBe(message);
  });

  it('should charge the discounted price and block a second use by the same organizer', async () => {
    const coupon = await createCoupon();

    const created = await createEvent(coupon.code).expect(HttpStatus.CREATED);

    expect(createPaymentLink).toHaveBeenCalledWith(expect.objectContaining({ amount: planPrice - 5000 }));
    const event = await prisma.eventModel.findUnique({
      where: { id: created.body.data.id },
      include: { payment: true },
    });
    expect(event.couponId).toBe(coupon.id);
    expect(event.payment.amount).toBe(planPrice - 5000);

    const again = await createEvent(coupon.code).expect(HttpStatus.BAD_REQUEST);
    expect(again.body.message).toBe('Você já usou este cupom');
  });

  it('should give the use back when the checkout expires', async () => {
    const coupon = await createCoupon();

    const created = await createEvent(coupon.code).expect(HttpStatus.CREATED);
    await prisma.eventModel.update({
      where: { id: created.body.data.id },
      data: { status: EventStatusEnum.CANCELLED },
    });

    await createEvent(coupon.code).expect(HttpStatus.CREATED);
  });

  it('should stop accepting the coupon when the usage limit is reached', async () => {
    const coupon = await createCoupon({ maxUses: 1, allowMultipleUsesPerUser: true });
    const otherOrganizer = await getAuthenticatedUser(uuid());

    await createEvent(coupon.code).expect(HttpStatus.CREATED);
    const result = await createEvent(coupon.code, otherOrganizer).expect(HttpStatus.BAD_REQUEST);

    expect(result.body.message).toBe('Este cupom atingiu o limite de usos');
  });

  it('should publish the event without checkout when the coupon covers the price', async () => {
    const coupon = await createCoupon({ discountAmount: planPrice + 10000 });

    const created = await createEvent(coupon.code).expect(HttpStatus.CREATED);

    expect(created.body.data.status).toBe(EventStatusEnum.PUBLISHED);
    expect(createPaymentLink).not.toHaveBeenCalled();
    const event = await prisma.eventModel.findUnique({ where: { id: created.body.data.id } });
    expect(event.couponId).toBe(coupon.id);
    expect(event.paymentId).toBeNull();
  });
});
