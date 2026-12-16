import { IsOptional } from 'class-validator';

import Coupon from '@/module/billing/domain/coupon/coupon';
import Plan from '@/module/billing/domain/plan/plan';
import Event from '@/module/event/domain/event/event';

export class CreatePaymentDTO {
  plan: Plan;

  @IsOptional()
  event?: Event;

  @IsOptional()
  successPath?: string;

  @IsOptional()
  coupon?: Coupon;
}
