import { Module } from '@nestjs/common';

import { UpdateCouponController } from './updateCoupon.controller';
import { UpdateCouponService } from './updateCoupon.service';

import { ICouponRepositorySymbol } from '@/module/billing/repositories/coupon.repository.interface';
import { CouponRepository } from '@/module/billing/repositories/implementations/coupon.repository';

@Module({
  controllers: [UpdateCouponController],
  providers: [
    UpdateCouponService,
    {
      provide: ICouponRepositorySymbol,
      useClass: CouponRepository,
    },
  ],
})
export class UpdateCouponModule {}
