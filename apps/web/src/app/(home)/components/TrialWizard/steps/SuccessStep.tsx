'use client';

import { Button } from '@/shared/components/ui';
import { EventDTO } from '@/shared/types/dtos';
import { TrialLimitsNotice } from '@/shared/components/common/TrialLimitsNotice';

interface SuccessStepProps {
    event: EventDTO;
    email: string;
}

export function SuccessStep({ event, email }: SuccessStepProps) {
    // Navegação completa para o painel bootar com a sessão recém-criada (cookies + initializeAuth).
    // Vai para a tela de acessos: lá o usuário vê o QR code / link para acessar o evento.
    const goToEvent = () => {
        window.location.href = `/painel/eventos/${event.id}/acessos`;
    };
    const goToPanel = () => {
        window.location.href = '/painel';
    };

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
                <h3 className="text-lg font-bold text-matte-black dark:text-snow-white">
                    Seu evento de teste está pronto! 🎉
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Também enviamos um link de acesso para <span className="font-semibold">{email}</span>. Ele
                    vale por 30 minutos e funciona uma vez. Para voltar depois, use &quot;Receber link de acesso
                    por e-mail&quot; na tela de entrar.
                </p>
            </div>

            <div className="rounded-xl border border-soft-gold/40 bg-soft-gold/10 dark:bg-soft-gold/5 p-4">
                <p className="text-sm font-semibold text-matte-black dark:text-snow-white mb-2">
                    No teste você tem:
                </p>
                <TrialLimitsNotice />
            </div>

            <div className="flex flex-col gap-2">
                <Button type="primary" onClick={goToEvent} className="w-full">
                    Acessar meu evento
                </Button>
                <Button type="secondary" onClick={goToPanel} className="w-full">
                    Ir para o painel
                </Button>
            </div>
        </div>
    );
}
