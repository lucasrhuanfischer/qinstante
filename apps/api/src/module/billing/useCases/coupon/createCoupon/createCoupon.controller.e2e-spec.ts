import { prisma } from '@database/index';
import { HttpStatus } from '@nestjs/common';
import { v4 as uuid } from 'uuid';

import getAuthenticatedUser, { IAuthenticatedUserData } from '@/shared/test/helpers/getAuthenticatedUser';
import { request } from '@/shared/test/utils';
import { UserTypeEnum } from '@/shared/types/user';

describe('CreateCouponController (e2e)', () => {
  let admin: IAuthenticatedUserData;
  let organizer: IAuthenticatedUserData;

  beforeAll(async () => {
    admin = await getAuthenticatedUser(uuid(), UserTypeEnum.ADMIN);
    organizer = await getAuthenticatedUser(uuid());
  });

  it('should let an admin create a coupon and list it with the uses count', async () => {
    const code = `ADM${Date.now()}`;

    const created = await request()
      .post('/v1/coupon')
      .set('authorization', `Bearer ${admin.accessToken}`)
      .send({
        code: code.toLowerCase(),
        discountAmount: 2500,
        maxUses: 3,
        expiresAt: '2099-01-01T15:30:00.000Z',
      })
      .expect(HttpStatus.CREATED);

    expect(created.body.data).toMatchObject({
      code,
      discountAmount: 2500,
      maxUses: 3,
      allowMultipleUsesPerUser: false,
      enabled: true,
      expiresAt: '2099-01-01T15:30:00.000Z',
    });

    const list = await request()
      .get('/v1/coupon')
      .query({ term: code })
      .set('authorization', `Bearer ${admin.accessToken}`)
      .expect(HttpStatus.OK);

    expect(list.body.data).toEqual([expect.objectContaining({ code, usesCount: 0 })]);
  });

  it('should reject a duplicated code', async () => {
    const code = `DUP${Date.now()}`;
    await prisma.couponModel.create({ data: { code, discountAmount: 1000 } });

    const result = await request()
      .post('/v1/coupon')
      .set('authorization', `Bearer ${admin.accessToken}`)
      .send({ code, discountAmount: 1000 })
      .expect(HttpStatus.CONFLICT);

    expect(result.body.message).toBe(`Já existe um cupom com o código ${code}`);
  });

  it('should forbid organizers from creating coupons', async () => {
    await request()
      .post('/v1/coupon')
      .set('authorization', `Bearer ${organizer.accessToken}`)
      .send({ code: 'NAOPODE', discountAmount: 1000 })
      .expect(HttpStatus.FORBIDDEN);
  });
});
