'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { TrophyOutlined } from '@ant-design/icons';
import { cn } from '@/shared/utils/helpers/cn';

const RankingModal = dynamic(() => import('../RankingModal'), { ssr: false });

interface RankingButtonProps {
    className?: string;
}

export function RankingButton({ className }: RankingButtonProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [hasOpened, setHasOpened] = useState(false);

    const open = () => {
        setHasOpened(true);
        setIsOpen(true);
    };

    return (
        <>
            <button
                type="button"
                onClick={open}
                className={cn(
                    'flex min-h-10 items-center justify-center gap-2 rounded-lg border border-soft-gold px-3 text-sm font-semibold text-soft-gold touch-manipulation dark:border-soft-gold-dark dark:text-soft-gold-dark',
                    className,
                )}
            >
                <TrophyOutlined /> Ver ranking
            </button>

            {hasOpened && <RankingModal open={isOpen} onClose={() => setIsOpen(false)} />}
        </>
    );
}
