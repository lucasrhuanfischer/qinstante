import { Module } from '@nestjs/common';

import { ValidateCouponController } from './validateCoupon.controller';
import { ValidateCouponService } from './validateCoupon.service';

import { PlanRepository } from '@/module/billing/repositories/implementations/plan.repository';
import { IPlanRepositorySymbol } from '@/module/billing/repositories/plan.repository.interface';
import { RedeemCouponModule } from '@/module/billing/useCases/coupon/redeemCoupon/redeemCoupon.module';

@Module({
  imports: [RedeemCouponModule],
  controllers: [ValidateCouponController],
  providers: [
    ValidateCouponService,
    {
      provide: IPlanRepositorySymbol,
      useClass: PlanRepository,
    },
  ],
})
export class ValidateCouponModule {}
