import { Injectable } from '@nestjs/common';
import { CouponModel, Prisma } from '@prisma/client';

import Coupon from '../../domain/coupon/coupon';
import CouponMapper from '../../mappers/coupon.mapper';
import { CountCouponRedemptionsQuery, ICouponRepository } from '../coupon.repository.interface';

import UniqueEntityID from '@/shared/core/domain/UniqueEntityID';
import { PaginatedResult, PaginationQuery } from '@/shared/core/infra/pagination.interface';
import { BaseRepository } from '@/shared/core/infra/prisma/base.repository';
import { PrismaService } from '@/shared/infra/database/prisma/prisma.service';
import { Als } from '@/shared/services/als/als.interface';
import { GenericId } from '@/shared/types/common';
import { EventStatusEnum } from '@/shared/types/event/event';

// Evento cancelado (checkout expirado) devolve o uso do cupom.
const REDEEMED_EVENT_WHERE: Prisma.EventModelWhereInput = { status: { not: EventStatusEnum.CANCELLED } };

@Injectable()
export class CouponRepository
  extends BaseRepository<'couponModel', Coupon, CouponModel>
  implements ICouponRepository
{
  mapper = CouponMapper;
  usesSoftDelete = true;

  constructor(prisma: PrismaService, als: Als) {
    super('couponModel', prisma, als);
  }

  async findByCode(code: string) {
    const coupon = await this.manager().findFirst({ where: { code: Coupon.normalizeCode(code) } });

    return this.mapper.toDomainOrNull(coupon);
  }

  async list(query?: PaginationQuery): Promise<PaginatedResult<Coupon>> {
    const { page, take, skip } = this.getPaginationParams(query);

    const where: Prisma.CouponModelWhereInput = query?.term
      ? { code: { contains: Coupon.normalizeCode(query.term) } }
      : {};

    const [coupons, total] = await Promise.all([
      this.manager().findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.manager().count({ where }),
    ]);

    return {
      data: coupons.map(this.mapper.toDomain),
      meta: this.buildPaginationMeta(total, page, take),
    };
  }

  async countRedemptions({ couponId, userId }: CountCouponRedemptionsQuery): Promise<number> {
    return this.manager('eventModel').count({
      where: {
        ...REDEEMED_EVENT_WHERE,
        couponId: UniqueEntityID.raw(couponId),
        ...(userId ? { userId: UniqueEntityID.raw(userId) } : {}),
      },
    });
  }

  async countRedemptionsByCouponIds(couponIds: GenericId[]): Promise<Map<string, number>> {
    if (!couponIds.length) return new Map();

    const groups = await this.manager('eventModel').groupBy({
      by: ['couponId'],
      where: { ...REDEEMED_EVENT_WHERE, couponId: { in: couponIds.map(UniqueEntityID.raw) } },
      _count: { _all: true },
    });

    return new Map(groups.map((group) => [group.couponId, group._count._all]));
  }
}
