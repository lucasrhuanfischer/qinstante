import { faker } from '@faker-js/faker';
import { subMinutes } from 'date-fns';

import RedeemCouponErrors from './redeemCoupon.error';
import { RedeemCouponService } from './redeemCoupon.service';

import { fakeCoupon } from '@/module/billing/repositories/tests/entities/fakeCoupon';
import { FakeCouponRepository } from '@/module/billing/repositories/tests/repositories/fakeCoupon.repository';

describe('RedeemCouponService', () => {
  const couponRepo = new FakeCouponRepository();
  const service = new RedeemCouponService(couponRepo);
  const userId = faker.string.uuid();

  beforeEach(() => {
    jest.clearAllMocks();
    couponRepo.countRedemptions.mockResolvedValue(0);
  });

  it('should return the coupon when every rule passes', async () => {
    const coupon = fakeCoupon({ maxUses: 10 });
    couponRepo.findByCode.mockResolvedValueOnce(coupon);

    await expect(service.execute({ code: coupon.code, userId })).resolves.toBe(coupon);
    expect(couponRepo.countRedemptions).toHaveBeenCalledWith({ couponId: coupon.id });
    expect(couponRepo.countRedemptions).toHaveBeenCalledWith({ couponId: coupon.id, userId });
  });

  it('should throw when the coupon does not exist', async () => {
    couponRepo.findByCode.mockResolvedValueOnce(null);

    await expect(service.execute({ code: 'NOPE', userId })).rejects.toThrow(RedeemCouponErrors.NotFound);
  });

  it('should throw when the coupon is disabled', async () => {
    couponRepo.findByCode.mockResolvedValueOnce(fakeCoupon({ enabled: false }));

    await expect(service.execute({ code: 'X', userId })).rejects.toThrow(RedeemCouponErrors.Disabled);
  });

  it('should throw when the coupon is expired', async () => {
    couponRepo.findByCode.mockResolvedValueOnce(fakeCoupon({ expiresAt: subMinutes(new Date(), 1) }));

    await expect(service.execute({ code: 'X', userId })).rejects.toThrow(RedeemCouponErrors.Expired);
  });

  it('should throw when the usage limit was reached', async () => {
    couponRepo.findByCode.mockResolvedValueOnce(fakeCoupon({ maxUses: 2 }));
    couponRepo.countRedemptions.mockResolvedValueOnce(2);

    await expect(service.execute({ code: 'X', userId })).rejects.toThrow(RedeemCouponErrors.UsageLimitReached);
  });

  it('should throw when the organizer already used a single-use coupon', async () => {
    couponRepo.findByCode.mockResolvedValueOnce(fakeCoupon());
    couponRepo.countRedemptions.mockResolvedValueOnce(1);

    await expect(service.execute({ code: 'X', userId })).rejects.toThrow(RedeemCouponErrors.AlreadyUsedByUser);
  });

  it('should let the organizer reuse a coupon that allows multiple uses', async () => {
    const coupon = fakeCoupon({ allowMultipleUsesPerUser: true });
    couponRepo.findByCode.mockResolvedValueOnce(coupon);

    await expect(service.execute({ code: coupon.code, userId })).resolves.toBe(coupon);
    expect(couponRepo.countRedemptions).not.toHaveBeenCalled();
  });
});
