import { ICouponRepository } from '../../coupon.repository.interface';

import Coupon from '@/module/billing/domain/coupon/coupon';
import { FakeBaseRepository } from '@/shared/test/fakeBase.repository';

export class FakeCouponRepository extends FakeBaseRepository<Coupon> implements ICouponRepository {
  findByCode = jest.fn();
  list = jest.fn();
  countRedemptions = jest.fn();
  countRedemptionsByCouponIds = jest.fn();
}
