'use client';

import { Loading } from '@/shared/components/ui';

export function CreatingStep() {
    return (
        <div className="flex flex-col items-center justify-center gap-4 py-8">
            <Loading size="large" />
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
                Criando seu evento de teste...
            </p>
        </div>
    );
}
