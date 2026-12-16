import { Module } from '@nestjs/common';

import { FindCouponByIdController } from './findCouponById.controller';
import { FindCouponByIdService } from './findCouponById.service';

import { ICouponRepositorySymbol } from '@/module/billing/repositories/coupon.repository.interface';
import { CouponRepository } from '@/module/billing/repositories/implementations/coupon.repository';

@Module({
  controllers: [FindCouponByIdController],
  providers: [
    FindCouponByIdService,
    {
      provide: ICouponRepositorySymbol,
      useClass: CouponRepository,
    },
  ],
})
export class FindCouponByIdModule {}
