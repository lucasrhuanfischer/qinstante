import { useState } from 'react';
import { Input } from '@/shared/components/form';
import { Button } from '@/shared/components/ui';
import { CouponValidationDTO } from '@/shared/types/dtos/billing/coupon';
import { handleClientError } from '@/shared/utils';

interface CouponFieldProps {
    appliedCoupon: CouponValidationDTO | null;
    onApply: (code: string) => Promise<CouponValidationDTO>;
    onRemove: () => void;
    isApplying?: boolean;
}

export function CouponField({ appliedCoupon, onApply, onRemove, isApplying }: CouponFieldProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [code, setCode] = useState('');
    const [error, setError] = useState<string | null>(null);

    if (appliedCoupon) {
        return (
            <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                <span className="text-gray-700 dark:text-white/70">
                    Cupom{' '}
                    <strong className="font-mono text-matte-black dark:text-snow-white">
                        {appliedCoupon.code}
                    </strong>{' '}
                    aplicado
                </span>
                <button
                    type="button"
                    onClick={onRemove}
                    className="font-medium text-champagne-dark hover:underline dark:text-soft-gold"
                >
                    Remover
                </button>
            </div>
        );
    }

    if (!isOpen) {
        return (
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="mt-3 text-sm font-medium text-champagne-dark hover:underline dark:text-soft-gold"
            >
                Tem um cupom de desconto?
            </button>
        );
    }

    const handleApply = async () => {
        const trimmedCode = code.trim();

        if (!trimmedCode) {
            setError('Digite o código do cupom');
            return;
        }

        setError(null);

        try {
            await onApply(trimmedCode);
            setCode('');
            setIsOpen(false);
        } catch (applyError) {
            setError(handleClientError(applyError));
        }
    };

    return (
        <div className="mt-3">
            <div className="flex items-start gap-2">
                <div className="flex-1">
                    <Input
                        aria-label="Cupom de desconto"
                        placeholder="Código do cupom"
                        value={code}
                        autoCapitalize="characters"
                        autoComplete="off"
                        className="uppercase"
                        onChange={event => setCode(event.target.value)}
                        onPressEnter={event => {
                            event.preventDefault();
                            handleApply();
                        }}
                        status={error ? 'error' : undefined}
                    />
                </div>
                <Button className="h-11" loading={isApplying} onClick={handleApply}>
                    Aplicar
                </Button>
            </div>
            {error && (
                <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {error}
                </p>
            )}
        </div>
    );
}
