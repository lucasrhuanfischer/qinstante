'use client';

import { yupResolver } from '@hookform/resolvers/yup';
import { ChangeEvent, useRef } from 'react';
import { SubmitHandler, useForm, useWatch } from 'react-hook-form';
import { identifyEventGuestSchema, IdentifyEventGuestSchema } from '@/lib/services';
import { Alert, FormProvider } from '@/shared/components/form';
import { HookFormCheckbox, HookFormInput } from '@/shared/components/hookForm';
import { Button, Modal } from '@/shared/components/ui';
import useDebounce from '@/shared/hooks/useDebounce';
import { useIdentifyEventGuest } from '@/shared/hooks/useIdentifyEventGuest';
import { useLookupEventGuest } from '@/shared/hooks/useLookupEventGuest';
import { handleClientError } from '@/shared/utils';

const MAX_PHONE_DIGITS = 11;

const BRAZIL_COUNTRY_CODE = '55';

const LOOKUP_DEBOUNCE_MS = 400;

const isCompletePhone = (digits: string) => /^[1-9][1-9]\d{8,9}$/.test(digits);

function normalizePhoneDigits(value: string) {
    let digits = value.replace(/\D/g, '');

    if ((digits.length === 12 || digits.length === 13) && digits.startsWith(BRAZIL_COUNTRY_CODE)) {
        digits = digits.slice(BRAZIL_COUNTRY_CODE.length);
    }

    if ((digits.length === 11 || digits.length === 12) && digits.startsWith('0')) {
        digits = digits.slice(1);
    }

    return digits.slice(0, MAX_PHONE_DIGITS);
}

function maskPhone(value: string) {
    const digits = normalizePhoneDigits(value);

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
    title?: string;
    onIdentified?: () => void;
}

export default function GuestIdentityForm({
    open,
    onClose,
    title = 'Participar',
    onIdentified,
}: GuestIdentityFormProps) {
    const validationContext = useRef({ isNewGuest: false }).current;
    const form = useForm({
        resolver: yupResolver(identifyEventGuestSchema),
        context: validationContext,
        defaultValues: { phone: '', name: '', acceptedTerms: false },
    });
    const { handleSubmit, setValue, control } = form;

    const phone = useWatch({ control, name: 'phone' });
    const phoneDigits = normalizePhoneDigits(phone ?? '');
    const debouncedDigits = useDebounce(phoneDigits, LOOKUP_DEBOUNCE_MS);
    const lookupDigits =
        isCompletePhone(debouncedDigits) && debouncedDigits === phoneDigits ? debouncedDigits : undefined;
    const lookup = useLookupEventGuest(lookupDigits);

    const isPhoneComplete = isCompletePhone(phoneDigits);
    const isLookingUp = isPhoneComplete && (!lookupDigits || lookup.isFetching);
    const returningName = lookupDigits && lookup.data?.exists ? lookup.data.name : undefined;
    const isReturning = !!returningName;
    const showNewGuestFields = isPhoneComplete && !isLookingUp && !isReturning;

    validationContext.isNewGuest = showNewGuestFields;

    const identifyMutation = useIdentifyEventGuest();
    const isSending = form.formState.isSubmitting || identifyMutation.isPending;
    const inFlightRef = useRef(false);

    const handleClose = () => {
        identifyMutation.reset();
        onClose();
    };

    const onSubmit: SubmitHandler<IdentifyEventGuestSchema> = async data => {
        if (inFlightRef.current || isLookingUp) return;
        inFlightRef.current = true;

        const payload = isReturning
            ? { phone: data.phone }
            : { phone: data.phone, name: data.name, acceptedTerms: data.acceptedTerms };

        try {
            await identifyMutation
                .mutateAsync(payload, {
                    onSuccess: () => {
                        onIdentified?.();
                        handleClose();
                    },
                })
                .catch(() => undefined);
        } finally {
            inFlightRef.current = false;
        }
    };

    const handlePhoneChange = (e: ChangeEvent<HTMLInputElement>) => {
        setValue('phone', maskPhone(e.target.value), { shouldValidate: form.formState.isSubmitted });
        if (identifyMutation.isError) identifyMutation.reset();
    };

    const submitLabel = isReturning ? 'Entrar' : showNewGuestFields ? 'Participar' : 'Continuar';

    return (
        <Modal open={open} onClose={handleClose} hideActions destroyOnHidden centered title={title}>
            <FormProvider {...form}>
                <form onSubmit={handleSubmit(onSubmit)} className="flex w-full flex-col gap-4" noValidate>
                    <div className="flex flex-col">
                        <HookFormInput<IdentifyEventGuestSchema>
                            name="phone"
                            label="Telefone com DDD"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="(11) 98888-7777"
                            autoFocus
                            onChange={handlePhoneChange}
                        />
                    </div>

                    <div aria-live="polite" className="contents">
                        {isLookingUp && (
                            <p className="text-xs text-gray-600 dark:text-white/60">Procurando seu cadastro…</p>
                        )}

                        {isReturning && (
                            <div className="rounded-[10px] border border-soft-gold/40 bg-champagne/40 px-3.5 py-3 text-sm text-matte-black dark:border-soft-gold/30 dark:bg-soft-gold/10 dark:text-snow-white">
                                Que bom te ver de novo, <span className="font-bold">{returningName}</span>!
                                Toque em Entrar para continuar de onde parou.
                            </div>
                        )}
                    </div>

                    {showNewGuestFields && (
                        <>
                            <div className="flex flex-col">
                                <HookFormInput<IdentifyEventGuestSchema>
                                    name="name"
                                    label="Seu nome"
                                    autoComplete="name"
                                    maxLength={60}
                                />
                            </div>

                            <HookFormCheckbox<IdentifyEventGuestSchema>
                                name="acceptedTerms"
                                label="Concordo que meu nome e telefone sejam usados para me identificar nesta festa e para contato pela plataforma."
                                className="text-xs text-gray-600 dark:text-white/70"
                            />
                        </>
                    )}

                    {!isReturning && (
                        <p className="text-xs text-gray-600 dark:text-white/60">
                            Já participou em outro celular? Digite o mesmo telefone.
                        </p>
                    )}

                    {identifyMutation.isError && (
                        <Alert type="error" message={handleClientError(identifyMutation.error)} />
                    )}

                    <Button
                        type="primary"
                        htmlType="submit"
                        className="w-full touch-manipulation"
                        loading={isSending}
                        disabled={isSending || isLookingUp}
                    >
                        {submitLabel}
                    </Button>
                </form>
            </FormProvider>
        </Modal>
    );
}
