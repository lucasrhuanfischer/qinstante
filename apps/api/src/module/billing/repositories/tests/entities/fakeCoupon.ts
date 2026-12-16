import { faker } from '@faker-js/faker';

import Coupon, { ICouponProps } from '@/module/billing/domain/coupon/coupon';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

export function fakeCoupon(overrides: Partial<ICouponProps> = {}, id?: UniqueEntityID): Coupon {
  return Coupon.create(
    {
      code: faker.string.alphanumeric({ length: 8, casing: 'upper' }),
      discountAmount: 5000,
      expiresAt: null,
      maxUses: null,
      allowMultipleUsesPerUser: false,
      enabled: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      ...overrides,
    },
    id,
  );
}
