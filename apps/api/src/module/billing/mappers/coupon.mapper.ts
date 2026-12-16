import { CouponModel } from '@prisma/client';

import Coupon from '../domain/coupon/coupon';
import { CouponDTO } from '../dto/coupon.dto';

import Mapper from '@/shared/core/domain/Mapper';
import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';

class BaseCouponMapper extends Mapper<Coupon, CouponModel, CouponDTO> {
  toDomain(coupon: CouponModel): Coupon {
    return Coupon.create(
      {
        code: coupon.code,
        discountAmount: coupon.discountAmount,
        expiresAt: coupon.expiresAt,
        maxUses: coupon.maxUses,
        allowMultipleUsesPerUser: coupon.allowMultipleUsesPerUser,
        enabled: coupon.enabled,
        createdAt: coupon.createdAt,
        updatedAt: coupon.updatedAt,
        deletedAt: coupon.deletedAt,
      },
      new UniqueEntityID(coupon.id),
    );
  }

  toPersistence(coupon: Coupon): CouponModel {
    return {
      id: coupon.id.toValue(),
      code: coupon.code,
      discountAmount: coupon.discountAmount,
      expiresAt: coupon.expiresAt ?? null,
      maxUses: coupon.maxUses ?? null,
      allowMultipleUsesPerUser: coupon.allowMultipleUsesPerUser,
      enabled: coupon.enabled,
      createdAt: coupon.createdAt,
      updatedAt: coupon.updatedAt,
      deletedAt: coupon.deletedAt,
    };
  }

  toDTO(coupon: Coupon): CouponDTO {
    return {
      id: coupon.id.toValue(),
      code: coupon.code,
      discountAmount: coupon.discountAmount,
      expiresAt: coupon.expiresAt ?? null,
      maxUses: coupon.maxUses ?? null,
      allowMultipleUsesPerUser: coupon.allowMultipleUsesPerUser,
      enabled: coupon.enabled,
      createdAt: coupon.createdAt,
      updatedAt: coupon.updatedAt,
      deletedAt: coupon.deletedAt,
    };
  }
}

const CouponMapper = new BaseCouponMapper();

export default CouponMapper;
