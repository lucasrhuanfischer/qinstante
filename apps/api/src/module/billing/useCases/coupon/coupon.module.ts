import { Module } from '@nestjs/common';

import { CreateCouponModule } from './createCoupon/createCoupon.module';
import { FindCouponByIdModule } from './findCouponById/findCouponById.module';
import { ListCouponsModule } from './listCoupons/listCoupons.module';
import { UpdateCouponModule } from './updateCoupon/updateCoupon.module';
import { ValidateCouponModule } from './validateCoupon/validateCoupon.module';

@Module({
  imports: [
    ValidateCouponModule,
    CreateCouponModule,
    FindCouponByIdModule,
    ListCouponsModule,
    UpdateCouponModule,
  ],
})
export class CouponModule {}
