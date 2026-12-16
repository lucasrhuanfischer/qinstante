import { CouponSchema } from '@/lib/services/coupon';

export function toCouponRequest(data: CouponSchema) {
    return {
        discountAmount: Math.round(data.discountAmount * 100),
        expiresAt: data.expiresAt || null,
        maxUses: data.maxUses ?? null,
        allowMultipleUsesPerUser: Boolean(data.allowMultipleUsesPerUser),
        enabled: data.enabled ?? true,
    };
}
