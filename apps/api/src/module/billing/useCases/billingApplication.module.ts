import { Module } from '@nestjs/common';

import { CouponModule } from './coupon/coupon.module';
import { PaymentModule } from './payment/payment.module';
import { PlanModule } from './plan/plan.module';

@Module({
  imports: [CouponModule, PaymentModule, PlanModule],
})
export class BillingApplicationModule {}
