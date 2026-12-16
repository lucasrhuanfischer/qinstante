import { Inject, Injectable } from '@nestjs/common';

import CreateCouponErrors from './createCoupon.error';
import { CreateCouponDTO } from './dto/createCoupon.dto';

import Coupon from '@/module/billing/domain/coupon/coupon';
import {
  ICouponRepository,
  ICouponRepositorySymbol,
} from '@/module/billing/repositories/coupon.repository.interface';

@Injectable()
export class CreateCouponService {
  constructor(@Inject(ICouponRepositorySymbol) private readonly couponRepo: ICouponRepository) {}

  async execute(dto: CreateCouponDTO) {
    const coupon = Coupon.create({
      code: dto.code,
      discountAmount: dto.discountAmount,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      maxUses: dto.maxUses ?? null,
      allowMultipleUsesPerUser: dto.allowMultipleUsesPerUser ?? false,
      enabled: dto.enabled ?? true,
    });

    const existingCoupon = await this.couponRepo.findByCode(coupon.code);

    if (existingCoupon) {
      throw new CreateCouponErrors.CodeAlreadyInUse(coupon.code);
    }

    return this.couponRepo.create(coupon);
  }
}
