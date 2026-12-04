import { Button } from '@/shared/components/ui';
import { EventDTO } from '@/shared/types/dtos';
import { CreditCardOutlined } from '@ant-design/icons';
import { useState } from 'react';

interface PaymentStepProps {
    event: EventDTO;
    onCheckStatus: () => void;
    isCheckingStatus: boolean;
}

export function PaymentStep({ event, onCheckStatus, isCheckingStatus }: PaymentStepProps) {
    const [hasOpenedCheckout, setHasOpenedCheckout] = useState(false);
    const paymentUrl = event.payment?.paymentUrl;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold text-matte-black dark:text-snow-white sm:text-3xl">
                    {hasOpenedCheckout ? 'Aguardando o pagamento' : 'Agora é só pagar'}
                </h1>
                <p className="text-sm text-gray-600 dark:text-white/60 sm:text-base">
                    {hasOpenedCheckout
                        ? 'Conclua o pagamento na aba da Stripe. Assim que ele for confirmado, esta tela avança sozinha.'
                        : `O evento ${event.name} já está salvo. O pagamento abre numa nova aba, e esta tela fica esperando por você.`}
                </p>
            </div>

            <div className="rounded-xl border border-soft-gold/40 bg-champagne/40 p-4 dark:border-soft-gold-dark/40 dark:bg-soft-gold-dark/10">
                <p className="font-semibold text-matte-black dark:text-snow-white">Plano Evento</p>
                <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm text-gray-700 dark:text-white/70">
                    <li>Convidados enviam fotos sem baixar app nem criar conta</li>
                    <li>Fotos ao vivo no telão da festa</li>
                    <li>Álbum online e download das fotos</li>
                </ul>
                <p className="mt-3 text-xs text-gray-500 dark:text-white/50">
                    Pagamento único e seguro, processado pela Stripe.
                </p>
            </div>

            {hasOpenedCheckout && (
                <div
                    className="flex items-center gap-3 rounded-xl bg-snow-white p-4 text-sm text-gray-700 dark:bg-matte-black dark:text-white/70"
                    role="status"
                >
                    <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-champagne border-t-soft-gold" />
                    Esperando a confirmação da Stripe…
                </div>
            )}

            {paymentUrl ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Button
                        type="primary"
                        icon={<CreditCardOutlined />}
                        className="w-full sm:w-auto sm:px-10"
                        href={paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setHasOpenedCheckout(true)}
                    >
                        {hasOpenedCheckout ? 'Abrir o pagamento de novo' : 'Pagar agora'}
                    </Button>
                    {hasOpenedCheckout && (
                        <Button
                            className="w-full border-none shadow-none sm:w-auto"
                            loading={isCheckingStatus}
                            onClick={onCheckStatus}
                        >
                            Já paguei, verificar agora
                        </Button>
                    )}
                </div>
            ) : (
                <p className="text-sm text-red-600 dark:text-red-400">
                    Não encontramos o link de pagamento deste evento. Tente de novo em instantes ou fale com o
                    suporte.
                </p>
            )}
        </div>
    );
}
