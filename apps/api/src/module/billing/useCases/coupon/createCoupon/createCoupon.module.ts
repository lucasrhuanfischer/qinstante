import { Module } from '@nestjs/common';

import { CreateCouponController } from './createCoupon.controller';
import { CreateCouponService } from './createCoupon.service';

import { ICouponRepositorySymbol } from '@/module/billing/repositories/coupon.repository.interface';
import { CouponRepository } from '@/module/billing/repositories/implementations/coupon.repository';

@Module({
  controllers: [CreateCouponController],
  providers: [
    CreateCouponService,
    {
      provide: ICouponRepositorySymbol,
      useClass: CouponRepository,
    },
  ],
})
export class CreateCouponModule {}
