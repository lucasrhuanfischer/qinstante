'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { cn } from '@/shared/utils/helpers/cn';

const RankingSheet = dynamic(() => import('../RankingSheet'), { ssr: false });

interface RankingButtonProps {
    className?: string;
    children: React.ReactNode;
    'aria-label'?: string;
}

export function RankingButton({ className, children, 'aria-label': ariaLabel }: RankingButtonProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [hasOpened, setHasOpened] = useState(false);

    const open = () => {
        setHasOpened(true);
        setIsOpen(true);
    };

    const close = useCallback(() => setIsOpen(false), []);

    return (
        <>
            <button
                type="button"
                onClick={open}
                aria-haspopup="dialog"
                aria-label={ariaLabel}
                className={cn('touch-manipulation', className)}
            >
                {children}
            </button>

            {hasOpened && <RankingSheet open={isOpen} onClose={close} />}
        </>
    );
}
