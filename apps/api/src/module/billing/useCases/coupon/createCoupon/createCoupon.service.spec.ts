import CreateCouponErrors from './createCoupon.error';
import { CreateCouponService } from './createCoupon.service';

import { fakeCoupon } from '@/module/billing/repositories/tests/entities/fakeCoupon';
import { FakeCouponRepository } from '@/module/billing/repositories/tests/repositories/fakeCoupon.repository';
import GenericErrors from '@/shared/core/logic/genericErrors';

describe('CreateCouponService', () => {
  const couponRepo = new FakeCouponRepository();
  const service = new CreateCouponService(couponRepo);

  beforeEach(() => {
    jest.clearAllMocks();
    couponRepo.create.mockImplementation(async (coupon) => coupon);
  });

  it('should create the coupon with the normalized code and the defaults', async () => {
    couponRepo.findByCode.mockResolvedValueOnce(null);

    const result = await service.execute({ code: 'bemvindo', discountAmount: 3000 });

    expect(result.code).toBe('BEMVINDO');
    expect(result.discountAmount).toBe(3000);
    expect(result.enabled).toBe(true);
    expect(result.allowMultipleUsesPerUser).toBe(false);
    expect(result.maxUses).toBeNull();
    expect(result.expiresAt).toBeNull();
  });

  it('should keep the optional rules', async () => {
    couponRepo.findByCode.mockResolvedValueOnce(null);
    const expiresAt = '2027-01-31T23:59:00.000Z';

    const result = await service.execute({
      code: 'NATAL',
      discountAmount: 2000,
      expiresAt,
      maxUses: 50,
      allowMultipleUsesPerUser: true,
      enabled: false,
    });

    expect(result.expiresAt).toEqual(new Date(expiresAt));
    expect(result.maxUses).toBe(50);
    expect(result.allowMultipleUsesPerUser).toBe(true);
    expect(result.enabled).toBe(false);
  });

  it('should reject a code that is already in use', async () => {
    couponRepo.findByCode.mockResolvedValueOnce(fakeCoupon({ code: 'NATAL' }));

    await expect(service.execute({ code: 'natal', discountAmount: 1000 })).rejects.toThrow(
      CreateCouponErrors.CodeAlreadyInUse,
    );
    expect(couponRepo.create).not.toHaveBeenCalled();
  });

  it('should reject an invalid code', async () => {
    await expect(service.execute({ code: 'a b', discountAmount: 1000 })).rejects.toThrow(
      GenericErrors.InvalidParam,
    );
  });
});
