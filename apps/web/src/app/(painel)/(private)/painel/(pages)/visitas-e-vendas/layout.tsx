'use client';

import { useEffect } from 'react';
import { LoadingScreen } from '@/shared/components/ui';
import { useClientRouter } from '@/shared/hooks';
import { useAuth } from '@/shared/store/useAuth';
import { UserTypeEnum } from '@/shared/types/dtos';

export default function VisitsAndSalesLayout({ children }: { children: React.ReactNode }) {
    const router = useClientRouter();
    const user = useAuth(state => state.user);
    const isInitialized = useAuth(state => state.isInitialized);
    const isAdmin = user?.type === UserTypeEnum.ADMIN;

    useEffect(() => {
        if (isInitialized && !isAdmin) {
            router.replace('/painel');
        }
    }, [isInitialized, isAdmin, router]);

    if (!isAdmin) {
        return <LoadingScreen />;
    }

    return <>{children}</>;
}
