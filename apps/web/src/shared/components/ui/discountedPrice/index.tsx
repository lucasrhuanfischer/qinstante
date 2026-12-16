import { cn, formatPrice } from '@/shared/utils/helpers';

export const PRICE_ANCHOR_MARKUP_IN_CENTS = 100_00;

interface DiscountedPriceProps {
    priceInCents: number;
    className?: string;
    priceClassName?: string;
}

export function DiscountedPrice({ priceInCents, className, priceClassName }: DiscountedPriceProps) {
    const anchorPriceInCents = priceInCents + PRICE_ANCHOR_MARKUP_IN_CENTS;

    return (
        <span className={cn('inline-flex flex-col items-end leading-tight', className)}>
            <span className="text-sm text-gray-500 dark:text-white/50">
                De <s>{formatPrice(anchorPriceInCents / 100)}</s> por
            </span>
            <span className={cn('font-bold text-matte-black dark:text-snow-white', priceClassName)}>
                {formatPrice(priceInCents / 100)}
            </span>
        </span>
    );
}
