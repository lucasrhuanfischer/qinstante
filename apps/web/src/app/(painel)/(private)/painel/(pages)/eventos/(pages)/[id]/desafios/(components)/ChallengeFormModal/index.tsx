import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, HookFormInput } from '@/shared/components/hookForm';
import { Button, Modal } from '@/shared/components/ui';
import { challengeSchema, ChallengeSchema } from '@/lib/services';
import { ChallengeDTO } from '@/shared/types/dtos';

interface ChallengeFormModalProps {
    open: boolean;
    challenge?: ChallengeDTO | null;
    isSaving?: boolean;
    onClose: () => void;
    onSubmit: (title: string) => void;
}

export function ChallengeFormModal({ open, challenge, isSaving, onClose, onSubmit }: ChallengeFormModalProps) {
    const form = useForm<ChallengeSchema>({
        resolver: yupResolver(challengeSchema),
        defaultValues: { title: '' },
    });

    useEffect(() => {
        if (open) form.reset({ title: challenge?.title ?? '' });
    }, [open, challenge, form]);

    const handleSubmit = form.handleSubmit(({ title }) => onSubmit(title.trim()));

    return (
        <Modal
            open={open}
            onClose={onClose}
            hideActions
            title={challenge ? 'Editar desafio' : 'Novo desafio'}
            className="max-w-[calc(100vw-2rem)]"
        >
            <FormProvider {...form}>
                <form onSubmit={handleSubmit} className="flex w-full flex-col gap-4">
                    <HookFormInput
                        name="title"
                        label="Desafio"
                        placeholder="Ex.: Tire uma foto com a pessoa mais animada da pista"
                        maxLength={120}
                        autoFocus
                    />
                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <Button type="secondary" onClick={onClose} className="w-full sm:w-auto sm:px-6">
                            Cancelar
                        </Button>
                        <Button
                            type="primary"
                            htmlType="submit"
                            loading={isSaving}
                            disabled={isSaving}
                            className="w-full sm:w-auto sm:px-6"
                        >
                            Salvar
                        </Button>
                    </div>
                </form>
            </FormProvider>
        </Modal>
    );
}
