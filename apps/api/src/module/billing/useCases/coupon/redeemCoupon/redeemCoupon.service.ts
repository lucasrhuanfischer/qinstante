import { Inject, Injectable } from '@nestjs/common';

import RedeemCouponErrors from './redeemCoupon.error';

import Coupon from '@/module/billing/domain/coupon/coupon';
import {
  ICouponRepository,
  ICouponRepositorySymbol,
} from '@/module/billing/repositories/coupon.repository.interface';
import { isEmpty } from '@/shared/core/utils/undefinedHelpers';

export interface RedeemCouponRequest {
  code: string;
  userId: string;
}

@Injectable()
export class RedeemCouponService {
  constructor(@Inject(ICouponRepositorySymbol) private readonly couponRepo: ICouponRepository) {}

  async execute({ code, userId }: RedeemCouponRequest): Promise<Coupon> {
    const coupon = await this.couponRepo.findByCode(code);

    if (!coupon) {
      throw new RedeemCouponErrors.NotFound();
    }

    if (!coupon.enabled) {
      throw new RedeemCouponErrors.Disabled();
    }

    if (coupon.isExpired()) {
      throw new RedeemCouponErrors.Expired();
    }

    if (!isEmpty(coupon.maxUses)) {
      const totalUses = await this.couponRepo.countRedemptions({ couponId: coupon.id });

      if (totalUses >= coupon.maxUses) {
        throw new RedeemCouponErrors.UsageLimitReached();
      }
    }

    if (!coupon.allowMultipleUsesPerUser) {
      const userUses = await this.couponRepo.countRedemptions({ couponId: coupon.id, userId });

      if (userUses > 0) {
        throw new RedeemCouponErrors.AlreadyUsedByUser();
      }
    }

    return coupon;
  }
}
