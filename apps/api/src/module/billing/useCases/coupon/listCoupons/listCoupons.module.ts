import { Module } from '@nestjs/common';

import { ListCouponsController } from './listCoupons.controller';
import { ListCouponsService } from './listCoupons.service';

import { ICouponRepositorySymbol } from '@/module/billing/repositories/coupon.repository.interface';
import { CouponRepository } from '@/module/billing/repositories/implementations/coupon.repository';

@Module({
  controllers: [ListCouponsController],
  providers: [
    ListCouponsService,
    {
      provide: ICouponRepositorySymbol,
      useClass: CouponRepository,
    },
  ],
})
export class ListCouponsModule {}
