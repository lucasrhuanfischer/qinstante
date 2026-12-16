import Coupon from '../domain/coupon/coupon';

import { PaginatedResult, PaginationQuery } from '@/shared/core/infra/pagination.interface';
import { IBaseRepository, SingleEntityResponse } from '@/shared/core/infra/repository.interface';
import { GenericId } from '@/shared/types/common';

export interface CountCouponRedemptionsQuery {
  couponId: GenericId;
  userId?: GenericId;
}

export interface ICouponRepository extends IBaseRepository<Coupon> {
  findByCode(code: string): SingleEntityResponse<Coupon>;
  list(query?: PaginationQuery): Promise<PaginatedResult<Coupon>>;
  countRedemptions(query: CountCouponRedemptionsQuery): Promise<number>;
  countRedemptionsByCouponIds(couponIds: GenericId[]): Promise<Map<string, number>>;
}

export const ICouponRepositorySymbol = Symbol('ICouponRepository');
