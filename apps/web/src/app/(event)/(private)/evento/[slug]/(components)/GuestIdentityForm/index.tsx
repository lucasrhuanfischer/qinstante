'use client';

import { yupResolver } from '@hookform/resolvers/yup';
import { ChangeEvent } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { identifyEventGuestSchema, IdentifyEventGuestSchema } from '@/lib/services';
import { Alert, FormProvider } from '@/shared/components/form';
import { HookFormCheckbox, HookFormInput } from '@/shared/components/hookForm';
import { Button, Modal } from '@/shared/components/ui';
import { useIdentifyEventGuest } from '@/shared/hooks/useIdentifyEventGuest';
import { handleClientError } from '@/shared/utils';

const MAX_PHONE_DIGITS = 11;

function maskPhone(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, MAX_PHONE_DIGITS);

    if (digits.length <= 2) return digits.length ? `(${digits}` : '';

    const areaCode = digits.slice(0, 2);
    const number = digits.slice(2);
    const splitAt = digits.length === MAX_PHONE_DIGITS ? 5 : 4;

    if (number.length <= splitAt) return `(${areaCode}) ${number}`;

    return `(${areaCode}) ${number.slice(0, splitAt)}-${number.slice(splitAt)}`;
}

interface GuestIdentityFormProps {
    open: boolean;
    onClose: () => void;
}

export default function GuestIdentityForm({ open, onClose }: GuestIdentityFormProps) {
    const form = useForm<IdentifyEventGuestSchema>({
        resolver: yupResolver(identifyEventGuestSchema),
        defaultValues: { name: '', phone: '', acceptedTerms: false },
    });
    const { handleSubmit, setValue } = form;

    const identifyMutation = useIdentifyEventGuest();

    const handleClose = () => {
        identifyMutation.reset();
        onClose();
    };

    const onSubmit: SubmitHandler<IdentifyEventGuestSchema> = async data => {
        if (identifyMutation.isPending) return;

        await identifyMutation.mutateAsync(data, { onSuccess: handleClose }).catch(() => undefined);
    };

    const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
        setValue('phone', maskPhone(e.target.value), { shouldValidate: form.formState.isSubmitted });
    };

    return (
        <Modal open={open} onClose={handleClose} hideActions destroyOnHidden centered title="Participar">
            <FormProvider {...form}>
                <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-4" noValidate>
                    <div className="flex flex-col">
                        <HookFormInput<IdentifyEventGuestSchema>
                            name="name"
                            label="Seu nome"
                            autoComplete="name"
                            maxLength={60}
                        />
                    </div>

                    <div className="flex flex-col">
                        <HookFormInput<IdentifyEventGuestSchema>
                            name="phone"
                            label="Telefone com DDD"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="(11) 98888-7777"
                            onChange={handlePhoneChange}
                        />
                    </div>

                    <HookFormCheckbox<IdentifyEventGuestSchema>
                        name="acceptedTerms"
                        label="Concordo que meu telefone seja usado para me identificar no ranking e para eu voltar a participar se trocar de celular. Se eu ficar entre os três primeiros, os organizadores verão meu telefone para combinar o prêmio. O telefone é apagado quando o acesso ao evento acaba."
                    />

                    <p className="text-xs text-gray-600 dark:text-white/60">
                        Já participou em outro celular? Use o mesmo nome e telefone.
                    </p>

                    {identifyMutation.isError && (
                        <Alert type="error" message={handleClientError(identifyMutation.error)} />
                    )}

                    <Button
                        type="primary"
                        htmlType="submit"
                        className="w-full touch-manipulation"
                        loading={identifyMutation.isPending}
                        disabled={identifyMutation.isPending}
                    >
                        Participar
                    </Button>
                </form>
            </FormProvider>
        </Modal>
    );
}
