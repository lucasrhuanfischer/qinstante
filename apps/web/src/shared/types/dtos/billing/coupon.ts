import { BaseDTO } from '../../utils';

export interface CouponDTO extends BaseDTO {
    code: string;
    discountAmount: number; // cents
    expiresAt?: string | null;
    maxUses?: number | null;
    allowMultipleUsesPerUser: boolean;
    enabled: boolean;
    usesCount?: number;
}

export interface CouponValidationDTO {
    code: string;
    discountAmount: number; // cents
    planPrice: number; // cents
    finalAmount: number; // cents
}
