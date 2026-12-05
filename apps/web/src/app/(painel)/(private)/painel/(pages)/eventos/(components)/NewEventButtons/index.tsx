'use client';

import { AddButton } from '@/shared/components/ui';
import { useClientRouter } from '@/shared/hooks';
import { useAuth } from '@/shared/store/useAuth';
import { UserTypeEnum } from '@/shared/types/dtos';

export function NewEventButtons() {
    const router = useClientRouter();
    const isAdmin = useAuth(state => state.user?.type === UserTypeEnum.ADMIN);

    return (
        <div className="flex flex-col gap-2 sm:flex-row">
            <AddButton type="primary" onClick={() => router.push('/criar-evento')}>
                Novo evento
            </AddButton>
            {isAdmin && (
                <AddButton
                    type="primary"
                    className="bg-salmon border-salmon dark:bg-salmon-dark dark:border-salmon-dark"
                    onClick={() => router.push('/painel/eventos/cadastrar')}
                >
                    Novo evento (antigo fluxo)
                </AddButton>
            )}
        </div>
    );
}
