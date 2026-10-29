'use client';

import { SubmitHandler, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, HookFormInput, HookFormRangePicker } from '@/shared/components/hookForm';
import { Button } from '@/shared/components/ui';
import { EventStepValues, eventStepSchema } from '../schema';
import { CoverUpload } from '../CoverUpload';

interface EventStepProps {
    canGoBack: boolean;
    onBack: () => void;
    onNext: (eventName: string, dates: [Date, Date]) => void;
    defaultValues?: Partial<EventStepValues>;
    image: File | null;
    onImageChange: (file: File | null) => void;
}

export function EventStep({ canGoBack, onBack, onNext, defaultValues, image, onImageChange }: EventStepProps) {
    const form = useForm<EventStepValues>({ resolver: yupResolver(eventStepSchema), defaultValues });

    const submit: SubmitHandler<EventStepValues> = data => onNext(data.eventName, data.dates as [Date, Date]);

    return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-5" noValidate>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Como vai se chamar o seu evento e quando ele acontece?
                </p>
                <CoverUpload value={image} onChange={onImageChange} />
                <HookFormInput name="eventName" label="Nome do evento" />
                <div className="flex flex-col gap-1">
                    <HookFormRangePicker name="dates" label="Período do evento" required disablePast />
                    {/* Oculta a dica quando o erro de validação (mesmo assunto) já está visível. */}
                    {!form.formState.errors.dates && (
                        <span className="text-xs text-gray-500 dark:text-gray-500">
                            Duração máxima de 7 dias.
                        </span>
                    )}
                </div>
                <div className="flex gap-2">
                    {canGoBack && (
                        <Button type="secondary" onClick={onBack} className="w-full">
                            Voltar
                        </Button>
                    )}
                    <Button type="primary" htmlType="submit" className="w-full">
                        Criar evento de teste
                    </Button>
                </div>
            </form>
        </FormProvider>
    );
}
