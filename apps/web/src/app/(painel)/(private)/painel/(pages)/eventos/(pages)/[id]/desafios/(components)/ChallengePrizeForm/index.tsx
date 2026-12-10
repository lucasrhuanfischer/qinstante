import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { FormProvider } from '@/shared/components/hookForm';
import { HookFormTextArea } from '@/shared/components/hookForm';
import { Button, Container } from '@/shared/components/ui';
import { challengePrizeSchema } from '@/lib/services';
import { useChallengeCrud } from '@/shared/hooks';
import { EventDTO } from '@/shared/types/dtos';

interface ChallengePrizeFormProps {
    event: EventDTO;
}

export function ChallengePrizeForm({ event }: ChallengePrizeFormProps) {
    const { updatePrizeMutation } = useChallengeCrud(event.id);

    const form = useForm({
        resolver: yupResolver(challengePrizeSchema),
        defaultValues: { prize: event.challengePrize ?? '' },
    });

    useEffect(() => {
        form.reset({ prize: event.challengePrize ?? '' });
    }, [event.challengePrize, form]);

    const onSubmit = form.handleSubmit(({ prize }) => {
        updatePrizeMutation.mutate(prize?.trim() || null);
    });

    return (
        <Container
            title="Prêmio"
            desc="Aparece no ranking que os convidados veem. Deixe em branco se não houver."
        >
            <FormProvider {...form}>
                <form onSubmit={onSubmit} className="flex flex-col gap-3">
                    <HookFormTextArea
                        name="prize"
                        label="Prêmio"
                        placeholder="Ex.: Os três primeiros ganham uma garrafa de espumante!"
                        rows={3}
                        className="h-auto min-h-24"
                        maxLength={280}
                    />
                    <div className="flex justify-end">
                        <Button
                            type="primary"
                            htmlType="submit"
                            className="w-full sm:w-auto sm:px-8"
                            loading={updatePrizeMutation.isPending}
                            disabled={updatePrizeMutation.isPending}
                        >
                            Salvar prêmio
                        </Button>
                    </div>
                </form>
            </FormProvider>
        </Container>
    );
}
