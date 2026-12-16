import { CouponDTO, CouponValidationDTO } from '@/shared/types/dtos/billing/coupon';
import { UpdateRequest } from '@/shared/types/utils';

export interface CreateCouponRequest {
    code: string;
    discountAmount: number;
    expiresAt?: string | null;
    maxUses?: number | null;
    allowMultipleUsesPerUser?: boolean;
    enabled?: boolean;
}

export type UpdateCouponRequest = UpdateRequest<Omit<CreateCouponRequest, 'code'>>;

export interface FindCouponByIdResponse {
    data: CouponDTO;
}

export interface CreateCouponResponse {
    data: CouponDTO;
}

export interface ValidateCouponResponse {
    data: CouponValidationDTO;
}
