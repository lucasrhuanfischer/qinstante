import { Button } from '@/shared/components/ui';
import { CreditCardOutlined } from '@ant-design/icons';
import { Modal as AntdModal } from 'antd';

interface PaymentWaitingModalProps {
    open: boolean;
    paymentUrl?: string;
    isCheckingStatus: boolean;
    onCheckStatus: () => void;
    onClose: () => void;
}

export function PaymentWaitingModal({
    open,
    paymentUrl,
    isCheckingStatus,
    onCheckStatus,
    onClose,
}: PaymentWaitingModalProps) {
    return (
        <AntdModal
            centered
            open={open}
            footer={null}
            onCancel={onClose}
            maskClosable={false}
            styles={{ mask: { backdropFilter: 'blur(4px)' } }}
        >
            <div className="flex flex-col items-center gap-4 px-1 py-4 text-center" role="status">
                <span className="h-12 w-12 animate-spin rounded-full border-4 border-champagne border-t-soft-gold dark:border-champagne-dark dark:border-t-soft-gold" />
                <h2 className="text-xl font-semibold text-matte-black dark:text-snow-white">
                    Aguardando o pagamento
                </h2>
                <p className="text-sm text-gray-600 dark:text-white/60">
                    {paymentUrl
                        ? 'Abrimos a página segura da Stripe em outra janela. Conclua o pagamento por lá: esta tela avança sozinha assim que ele for confirmado.'
                        : 'Preparando a página de pagamento…'}
                </p>

                {paymentUrl && (
                    <div className="mt-2 flex w-full flex-col gap-2">
                        <p className="text-xs text-gray-500 dark:text-white/50">
                            A janela de pagamento não abriu?
                        </p>
                        <Button
                            type="primary"
                            icon={<CreditCardOutlined />}
                            className="w-full"
                            href={paymentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Abrir o pagamento
                        </Button>
                        <Button
                            className="w-full border-none shadow-none"
                            loading={isCheckingStatus}
                            onClick={onCheckStatus}
                        >
                            Já paguei, verificar agora
                        </Button>
                    </div>
                )}
            </div>
        </AntdModal>
    );
}
