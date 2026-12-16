import { Inject, Injectable } from '@nestjs/common';

import { UpdateCouponDTO } from './dto/updateCoupon.dto';

import Coupon from '@/module/billing/domain/coupon/coupon';
import {
  ICouponRepository,
  ICouponRepositorySymbol,
} from '@/module/billing/repositories/coupon.repository.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';
import { coalesceUndefined } from '@/shared/core/utils/undefinedHelpers';

@Injectable()
export class UpdateCouponService {
  constructor(@Inject(ICouponRepositorySymbol) private readonly couponRepo: ICouponRepository) {}

  async execute(dto: UpdateCouponDTO) {
    const currentCoupon = await this.couponRepo.findById(dto.id);

    if (!currentCoupon) {
      throw new GenericErrors.NotFound('Cupom não encontrado');
    }

    const expiresAt =
      dto.expiresAt === undefined ? currentCoupon.expiresAt : dto.expiresAt && new Date(dto.expiresAt);

    const coupon = Coupon.create(
      {
        code: currentCoupon.code,
        discountAmount: coalesceUndefined(dto.discountAmount, currentCoupon.discountAmount),
        expiresAt: expiresAt ?? null,
        maxUses: coalesceUndefined(dto.maxUses, currentCoupon.maxUses),
        allowMultipleUsesPerUser: coalesceUndefined(
          dto.allowMultipleUsesPerUser,
          currentCoupon.allowMultipleUsesPerUser,
        ),
        enabled: coalesceUndefined(dto.enabled, currentCoupon.enabled),
        createdAt: currentCoupon.createdAt,
        updatedAt: currentCoupon.updatedAt,
        deletedAt: currentCoupon.deletedAt,
      },
      currentCoupon.id,
    );

    return this.couponRepo.update(coupon);
  }
}
