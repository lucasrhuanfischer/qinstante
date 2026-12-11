'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { CheckCircleFilled } from '@ant-design/icons';
import { Button } from '@/shared/components/ui';
import useEvent from '@/shared/context/EventContext';
import { cn } from '@/shared/utils/helpers/cn';

const GuestIdentityForm = dynamic(() => import('../GuestIdentityForm'), { ssr: false });

interface GuestIdentityProps {
    hidden?: boolean;
    className?: string;
}

export function GuestIdentity({ hidden = false, className }: GuestIdentityProps) {
    const { guestId } = useEvent();
    const [isOpen, setIsOpen] = useState(false);
    const [hasOpened, setHasOpened] = useState(false);

    if (hidden) return null;

    const openForm = () => {
        setHasOpened(true);
        setIsOpen(true);
    };

    return (
        <div className={cn('w-full', className)}>
            {guestId ? (
                <p className="flex items-center justify-center gap-2 text-sm text-gray-700 dark:text-white/80">
                    <CheckCircleFilled className="text-soft-gold dark:text-soft-gold-dark" />
                    Você está participando com seu nome e telefone.
                </p>
            ) : (
                <div className="flex flex-col gap-3 rounded-lg border border-champagne bg-snow-white p-4 dark:border-white/10 dark:bg-matte-black">
                    <p className="text-sm text-gray-700 dark:text-white/80">
                        Quer participar dos desafios e do ranking? Informe seu nome e telefone.
                    </p>
                    <Button type="secondary" className="w-full touch-manipulation" onClick={openForm}>
                        Participar
                    </Button>
                </div>
            )}

            {hasOpened && <GuestIdentityForm open={isOpen} onClose={() => setIsOpen(false)} />}
        </div>
    );
}
