import { Modal as AntdModal } from 'antd';

export interface ConfirmModalProps {
    open: boolean;
    title: string;
    description?: React.ReactNode;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
    loading?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export function ConfirmModal({
    open,
    title,
    description,
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    danger = false,
    loading = false,
    onConfirm,
    onClose,
}: ConfirmModalProps) {
    return (
        <AntdModal
            centered
            open={open}
            title={title}
            okText={confirmText}
            cancelText={cancelText}
            okButtonProps={{ danger }}
            confirmLoading={loading}
            onOk={onConfirm}
            onCancel={onClose}
            styles={{ mask: { backdropFilter: 'blur(4px)' } }}
        >
            {description && <p className="text-sm text-gray-600 dark:text-gray-300">{description}</p>}
        </AntdModal>
    );
}
