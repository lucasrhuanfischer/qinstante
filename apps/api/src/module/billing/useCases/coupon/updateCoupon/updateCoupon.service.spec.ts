import { faker } from '@faker-js/faker';

import { UpdateCouponService } from './updateCoupon.service';

import Coupon from '@/module/billing/domain/coupon/coupon';
import { fakeCoupon } from '@/module/billing/repositories/tests/entities/fakeCoupon';
import { FakeCouponRepository } from '@/module/billing/repositories/tests/repositories/fakeCoupon.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';

describe('UpdateCouponService', () => {
  const couponRepo = new FakeCouponRepository();
  const service = new UpdateCouponService(couponRepo);

  beforeEach(() => {
    jest.clearAllMocks();
    couponRepo.update.mockImplementation(async (coupon: Coupon) => coupon.id.toValue());
  });

  it('should throw when the coupon does not exist', async () => {
    couponRepo.findById.mockResolvedValueOnce(null);

    await expect(service.execute({ id: faker.string.uuid() })).rejects.toThrow(GenericErrors.NotFound);
  });

  it('should disable the coupon keeping the other fields', async () => {
    const current = fakeCoupon({ maxUses: 10, discountAmount: 4000 });
    couponRepo.findById.mockResolvedValueOnce(current);

    await service.execute({ id: current.id.toValue(), enabled: false });

    const updated: Coupon = couponRepo.update.mock.calls[0][0];
    expect(updated.enabled).toBe(false);
    expect(updated.code).toBe(current.code);
    expect(updated.maxUses).toBe(10);
    expect(updated.discountAmount).toBe(4000);
  });

  it('should clear the limits when null is sent', async () => {
    const current = fakeCoupon({ maxUses: 10, expiresAt: new Date('2027-01-01T00:00:00Z') });
    couponRepo.findById.mockResolvedValueOnce(current);

    await service.execute({ id: current.id.toValue(), maxUses: null, expiresAt: null });

    const updated: Coupon = couponRepo.update.mock.calls[0][0];
    expect(updated.maxUses).toBeNull();
    expect(updated.expiresAt).toBeNull();
  });
});
