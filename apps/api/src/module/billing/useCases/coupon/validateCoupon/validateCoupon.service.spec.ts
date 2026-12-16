import { faker } from '@faker-js/faker';

import ValidateCouponErrors from './validateCoupon.error';
import { ValidateCouponService } from './validateCoupon.service';

import { fakeCoupon } from '@/module/billing/repositories/tests/entities/fakeCoupon';
import { fakePlan } from '@/module/billing/repositories/tests/entities/fakePlan';
import { FakePlanRepository } from '@/module/billing/repositories/tests/repositories/fakePlan.repository';
import RedeemCouponErrors from '@/module/billing/useCases/coupon/redeemCoupon/redeemCoupon.error';
import { RedeemCouponService } from '@/module/billing/useCases/coupon/redeemCoupon/redeemCoupon.service';

describe('ValidateCouponService', () => {
  const planRepo = new FakePlanRepository();
  const redeemCoupon = { execute: jest.fn() } as unknown as jest.Mocked<RedeemCouponService>;
  const service = new ValidateCouponService(planRepo, redeemCoupon);
  const userId = faker.string.uuid();

  beforeEach(() => jest.clearAllMocks());

  it('should return the price with the discount applied', async () => {
    planRepo.findByType.mockResolvedValueOnce(fakePlan({ price: 14990 } as never));
    redeemCoupon.execute.mockResolvedValueOnce(fakeCoupon({ code: 'NATAL', discountAmount: 5000 }));

    await expect(service.execute({ code: 'natal', userId })).resolves.toEqual({
      code: 'NATAL',
      discountAmount: 5000,
      planPrice: 14990,
      finalAmount: 9990,
    });
    expect(redeemCoupon.execute).toHaveBeenCalledWith({ code: 'natal', userId });
  });

  it('should throw when there is no plan to apply the coupon to', async () => {
    planRepo.findByType.mockResolvedValueOnce(null);

    await expect(service.execute({ code: 'NATAL', userId })).rejects.toThrow(ValidateCouponErrors.PlanNotFound);
  });

  it('should propagate the coupon rule errors', async () => {
    planRepo.findByType.mockResolvedValueOnce(fakePlan({ price: 14990 } as never));
    redeemCoupon.execute.mockRejectedValueOnce(new RedeemCouponErrors.Expired());

    await expect(service.execute({ code: 'NATAL', userId })).rejects.toThrow(RedeemCouponErrors.Expired);
  });
});
