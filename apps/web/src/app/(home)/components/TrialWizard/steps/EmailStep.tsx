'use client';

import { SubmitHandler, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider, HookFormInput } from '@/shared/components/hookForm';
import { Button } from '@/shared/components/ui';
import { EmailStepValues, emailStepSchema } from '../schema';

interface EmailStepProps {
    defaultEmail?: string;
    onNext: (email: string) => void;
}

export function EmailStep({ defaultEmail = '', onNext }: EmailStepProps) {
    const form = useForm<EmailStepValues>({
        resolver: yupResolver(emailStepSchema),
        defaultValues: { email: defaultEmail },
    });

    const submit: SubmitHandler<EmailStepValues> = data => onNext(data.email);

    return (
        <FormProvider {...form}>
            <form onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-5" noValidate>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Crie seu evento em segundos. É só informar seu e-mail — enviaremos um link de acesso e você
                    já pode testar tudo, sem pagar nada agora.
                </p>
                <HookFormInput name="email" label="Seu e-mail" type="email" />
                <Button type="primary" htmlType="submit" className="w-full">
                    Continuar
                </Button>
            </form>
        </FormProvider>
    );
}
