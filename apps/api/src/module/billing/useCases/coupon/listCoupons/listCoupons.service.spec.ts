import { ListCouponsService } from './listCoupons.service';

import { fakeCoupon } from '@/module/billing/repositories/tests/entities/fakeCoupon';
import { FakeCouponRepository } from '@/module/billing/repositories/tests/repositories/fakeCoupon.repository';

describe('ListCouponsService', () => {
  const couponRepo = new FakeCouponRepository();
  const service = new ListCouponsService(couponRepo);

  it('should attach the uses count to each coupon', async () => {
    const used = fakeCoupon();
    const unused = fakeCoupon();
    const meta = { page: 1, total: 2 };
    couponRepo.list.mockResolvedValueOnce({ data: [used, unused], meta });
    couponRepo.countRedemptionsByCouponIds.mockResolvedValueOnce(new Map([[used.id.toValue(), 3]]));

    const result = await service.execute({});

    expect(result.meta).toBe(meta);
    expect(result.data).toEqual([
      { coupon: used, usesCount: 3 },
      { coupon: unused, usesCount: 0 },
    ]);
  });
});
