import { Inject, Injectable } from '@nestjs/common';

import {
  ICouponRepository,
  ICouponRepositorySymbol,
} from '@/module/billing/repositories/coupon.repository.interface';
import { PaginationQuery } from '@/shared/core/infra/pagination.interface';

@Injectable()
export class ListCouponsService {
  constructor(@Inject(ICouponRepositorySymbol) private readonly couponRepo: ICouponRepository) {}

  async execute(query: PaginationQuery) {
    const result = await this.couponRepo.list(query);
    const usesByCouponId = await this.couponRepo.countRedemptionsByCouponIds(
      result.data.map((coupon) => coupon.id),
    );

    return {
      data: result.data.map((coupon) => ({ coupon, usesCount: usesByCouponId.get(coupon.id.toValue()) ?? 0 })),
      meta: result.meta,
    };
  }
}
