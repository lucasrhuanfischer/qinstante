import { Inject, Injectable } from '@nestjs/common';

import {
  ICouponRepository,
  ICouponRepositorySymbol,
} from '@/module/billing/repositories/coupon.repository.interface';
import GenericErrors from '@/shared/core/logic/genericErrors';

@Injectable()
export class FindCouponByIdService {
  constructor(@Inject(ICouponRepositorySymbol) private readonly couponRepo: ICouponRepository) {}

  async execute(id: string) {
    const coupon = await this.couponRepo.findById(id);

    if (!coupon) {
      throw new GenericErrors.NotFound('Cupom não encontrado');
    }

    const usesCount = await this.couponRepo.countRedemptions({ couponId: coupon.id });

    return { coupon, usesCount };
  }
}
