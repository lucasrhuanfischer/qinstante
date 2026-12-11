'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import useEvent from '@/shared/context/EventContext';
import { cn } from '@/shared/utils/helpers/cn';

const GuestIdentityForm = dynamic(() => import('../GuestIdentityForm'), { ssr: false });

interface GuestIdentityProps {
    className?: string;
}

export function GuestIdentity({ className }: GuestIdentityProps) {
    const { event } = useEvent();
    const [isOpen, setIsOpen] = useState(false);
    const [hasOpened, setHasOpened] = useState(false);

    const openForm = () => {
        setHasOpened(true);
        setIsOpen(true);
    };

    return (
        <div
            className={cn(
                'flex w-full items-center gap-3 rounded-[14px] bg-matte-black p-3.5 text-snow-white dark:bg-matte-black-contrast',
                className,
            )}
        >
            <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">
                    {event?.challengePrize ? 'Desafios valendo prêmio' : 'Desafios da festa'}
                </p>
                <p className="text-xs text-snow-white/70">Cumpra desafios e suba no ranking da festa</p>
            </div>
            <button
                type="button"
                onClick={openForm}
                className="shrink-0 rounded-[10px] bg-soft-gold px-3.5 py-[9px] text-[13px] font-bold text-matte-black touch-manipulation transition active:scale-95"
            >
                Participar
            </button>

            {hasOpened && <GuestIdentityForm open={isOpen} onClose={() => setIsOpen(false)} />}
        </div>
    );
}
