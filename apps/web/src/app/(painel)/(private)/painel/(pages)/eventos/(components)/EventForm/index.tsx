import { FormContainer, useFormContext } from '@/shared/components/form';
import {
    HookFormDatePicker,
    HookFormInput,
    HookFormRangePicker,
    HookFormSelect,
    HookFormSwitch,
    HookFormTextArea,
    HookFormUpload,
} from '@/shared/components/hookForm';
import { Paragraph } from '@/shared/components/ui';
import { CHALLENGE_MODE_OPTIONS, EVENT_STATUS_OPTIONS } from '@/shared/consts/event';
import { useAuth } from '@/shared/store/useAuth';
import { useClientRouter, useListUsers } from '@/shared/hooks';
import { UserTypeEnum } from '@/shared/types/dtos';
import { ChangeEvent } from 'react';

interface EventFormProps {
    action?: 'create' | 'update';
}

export function EventForm({ action = 'create' }: EventFormProps) {
    const { watch, setValue, clearErrors } = useFormContext();
    const { currentDomain } = useClientRouter();

    const user = useAuth(state => state.user);

    const isAdmin = user?.type === UserTypeEnum.ADMIN;
    const slug = watch('slug');
    const challengesEnabled = watch('challengesEnabled');
    const isSlugLocked = action === 'update' && !isAdmin;

    const { options: usersOptions, isLoading: isLoadingUsers } = useListUsers(
        { limit: 1000, types: [UserTypeEnum.COMMON] },
        { enabled: isAdmin },
    );

    const handleChangeName = (e: ChangeEvent<HTMLInputElement>) => {
        const { value } = e.target;
        if (value && !isSlugLocked) {
            setValue('slug', value?.trim().toLowerCase().replace(/ /g, '-') || '');
            clearErrors('slug');
        }
    };

    return (
        <>
            <FormContainer>
                <div className="space-y-4">
                    <HookFormInput name="name" label="Nome do evento" required onChange={handleChangeName} />
                    <HookFormTextArea
                        name="description"
                        label="Descrição"
                        rows={3}
                        autoSize={{ minRows: 3, maxRows: 6 }}
                    />

                    <HookFormRangePicker name="dates" required disablePast={action === 'create'} />
                </div>
                <div className="space-y-4">
                    <>
                        <HookFormInput name="slug" label="Link de Acesso" required disabled={isSlugLocked} />
                        {isSlugLocked && (
                            <Paragraph className="block p-0 text-start text-sm opacity-50">
                                O link não pode ser alterado depois que o evento é criado, porque o QR code já
                                pode ter sido impresso. Fale com o suporte se precisar trocá-lo.
                            </Paragraph>
                        )}
                        {slug && !isSlugLocked && (
                            <Paragraph className="text-sm opacity-50 block text-start p-0">
                                Exemplo do link de acesso: {currentDomain}/eventos/{slug}
                            </Paragraph>
                        )}
                    </>

                    {isAdmin && action === 'update' && (
                        <>
                            <HookFormSelect name="status" label="Status" options={EVENT_STATUS_OPTIONS} />
                            <HookFormDatePicker name="availableUntil" label="Disponível até" />
                        </>
                    )}

                    {isAdmin && !isLoadingUsers && (
                        <HookFormSelect name="userId" label="Usuário responsável" options={usersOptions} />
                    )}

                    <HookFormUpload name="image" label="Foto do evento" />

                    <div className="flex flex-col gap-1 rounded-lg border border-gray-200 p-3 dark:border-white/15">
                        <HookFormSwitch
                            name="challengesEnabled"
                            label="Desafios e ranking para os convidados"
                        />
                        <Paragraph className="block p-0 text-start text-sm text-gray-600 dark:text-white/60">
                            Os convidados recebem desafios de foto e disputam um ranking durante a festa.
                        </Paragraph>
                        {challengesEnabled && (
                            <div className="mt-2 flex flex-col gap-1">
                                <HookFormSelect
                                    name="challengeMode"
                                    label="Como os desafios aparecem"
                                    options={CHALLENGE_MODE_OPTIONS}
                                />
                                <Paragraph className="block p-0 text-start text-sm text-gray-600 dark:text-white/60">
                                    Na lista, cada convidado vê 5 desafios sorteados para ele e escolhe qual
                                    fazer; ao cumprir um, ele fica marcado e outro aparece. No sorteio, o
                                    convidado recebe um desafio por vez e pode pular.
                                </Paragraph>
                            </div>
                        )}
                    </div>

                    {isAdmin && action === 'create' && (
                        <div className="flex justify-end">
                            <HookFormSwitch
                                name="isForTesting"
                                label="Evento de teste"
                                helperText="Caso esteja ativado, o evento será criado sem cobrança"
                            />
                        </div>
                    )}
                </div>
            </FormContainer>
            {/* {action === 'update' && (
                <Alert
                    message="Ao alterar o link de acesso do evento o QR Code deverá ser reimpresso"
                    type="info"
                    className="mt-2"
                />
            )} */}
        </>
    );
}
