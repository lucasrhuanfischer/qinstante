import { Module } from '@nestjs/common';

import { RedeemCouponService } from './redeemCoupon.service';

import { ICouponRepositorySymbol } from '@/module/billing/repositories/coupon.repository.interface';
import { CouponRepository } from '@/module/billing/repositories/implementations/coupon.repository';

@Module({
  providers: [
    RedeemCouponService,
    {
      provide: ICouponRepositorySymbol,
      useClass: CouponRepository,
    },
  ],
  exports: [RedeemCouponService],
})
export class RedeemCouponModule {}
