import { faker } from '@faker-js/faker';

import { FindCouponByIdService } from './findCouponById.service';

import { fakeCoupon } from '@/module/billing/repositories/tests/entities/fakeCoupon';
import { FakeCouponRepository } from '@/module/billing/repositories/tests/repositories/fakeCoupon.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';

describe('FindCouponByIdService', () => {
  const couponRepo = new FakeCouponRepository();
  const service = new FindCouponByIdService(couponRepo);

  it('should return the coupon with its uses count', async () => {
    const coupon = fakeCoupon();
    couponRepo.findById.mockResolvedValueOnce(coupon);
    couponRepo.countRedemptions.mockResolvedValueOnce(4);

    await expect(service.execute(coupon.id.toValue())).resolves.toEqual({ coupon, usesCount: 4 });
  });

  it('should throw when the coupon does not exist', async () => {
    couponRepo.findById.mockResolvedValueOnce(null);

    await expect(service.execute(faker.string.uuid())).rejects.toThrow(GenericErrors.NotFound);
  });
});
