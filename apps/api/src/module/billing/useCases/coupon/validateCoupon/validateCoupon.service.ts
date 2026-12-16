import { Inject, Injectable } from '@nestjs/common';

import { ValidateCouponResponseDTO } from './dto/validateCoupon.dto';
import ValidateCouponErrors from './validateCoupon.error';

import {
  IPlanRepository,
  IPlanRepositorySymbol,
} from '@/module/billing/repositories/plan.repository.interface';
import { RedeemCouponService } from '@/module/billing/useCases/coupon/redeemCoupon/redeemCoupon.service';
import { PlanTypeEnum } from '@/shared/types/billing/plan';

interface ValidateCouponRequest {
  code: string;
  userId: string;
}

@Injectable()
export class ValidateCouponService {
  constructor(
    @Inject(IPlanRepositorySymbol) private readonly planRepo: IPlanRepository,
    private readonly redeemCoupon: RedeemCouponService,
  ) {}

  async execute({ code, userId }: ValidateCouponRequest): Promise<ValidateCouponResponseDTO> {
    const plan = await this.planRepo.findByType(PlanTypeEnum.EVENT_BASIC);

    if (!plan) {
      throw new ValidateCouponErrors.PlanNotFound();
    }

    const coupon = await this.redeemCoupon.execute({ code, userId });

    return {
      code: coupon.code,
      discountAmount: coupon.discountAmount,
      planPrice: plan.price,
      finalAmount: coupon.applyTo(plan.price),
    };
  }
}
