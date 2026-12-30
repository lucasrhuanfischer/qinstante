import { useFormContext } from '@/shared/components/form';
import {
    HookFormDatePicker,
    HookFormInput,
    HookFormRadioChips,
    HookFormRangePicker,
    HookFormSelect,
    HookFormSwitch,
    HookFormTextArea,
} from '@/shared/components/hookForm';
import { Paragraph } from '@/shared/components/ui';
import {
    CHALLENGE_MODE_DESCRIPTIONS,
    CHALLENGE_MODE_OPTIONS,
    EVENT_STATUS_OPTIONS,
} from '@/shared/consts/event';
import { EVENT_TYPE_OPTIONS } from '@/shared/consts/eventType';
import { useAuth } from '@/shared/store/useAuth';
import { useClientRouter, useListUsers } from '@/shared/hooks';
import { ChallengeModeEnum, UserTypeEnum } from '@/shared/types/dtos';
import { ChangeEvent } from 'react';
import { EventCoverField } from '../EventCoverField';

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
    const likesEnabled = watch('likesEnabled');
    const challengeMode: ChallengeModeEnum = watch('challengeMode') ?? ChallengeModeEnum.LIST;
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
        <div className="mx-auto flex w-full max-w-3xl flex-col">
            <EventCoverField name="image" />

            <FormSection title="Informações" description="Como o evento aparece para os convidados.">
                <HookFormRadioChips name="type" label="Tipo do evento" options={EVENT_TYPE_OPTIONS} required />
                <Paragraph className="block p-0 text-start text-sm text-gray-600 dark:text-white/60">
                    {action === 'create'
                        ? 'Os desafios já vêm prontos para o tipo escolhido.'
                        : 'Trocar o tipo não altera os desafios que o evento já tem.'}
                </Paragraph>
                <HookFormInput name="name" label="Nome do evento" required onChange={handleChangeName} />
                <HookFormTextArea
                    name="description"
                    label="Descrição"
                    rows={3}
                    autoSize={{ minRows: 3, maxRows: 6 }}
                />
                <HookFormRangePicker name="dates" required disablePast={action === 'create'} />
            </FormSection>

            <FormSection title="Acesso dos convidados" description="Endereço que vai no QR code e no convite.">
                <HookFormInput name="slug" label="Link de Acesso" required disabled={isSlugLocked} />
                {isSlugLocked && (
                    <Paragraph className="block p-0 text-start text-sm text-gray-600 dark:text-white/60">
                        O link não pode ser alterado depois que o evento é criado, porque o QR code já pode ter
                        sido impresso. Fale com o suporte se precisar trocá-lo.
                    </Paragraph>
                )}
                {slug && !isSlugLocked && (
                    <Paragraph className="block break-all p-0 text-start text-sm text-gray-600 dark:text-white/60">
                        Exemplo do link de acesso: {currentDomain}/eventos/{slug}
                    </Paragraph>
                )}
            </FormSection>

            <FormSection
                title="Desafios e ranking"
                description="Os convidados recebem desafios de foto e disputam um ranking durante a festa."
                aside={
                    <HookFormSwitch name="challengesEnabled" label="" aria-label="Ativar desafios e ranking" />
                }
            >
                {challengesEnabled ? (
                    <div className="flex flex-col gap-1">
                        <HookFormSelect
                            name="challengeMode"
                            label="Como os desafios aparecem"
                            options={CHALLENGE_MODE_OPTIONS}
                        />
                        <Paragraph className="block p-0 text-start text-sm text-gray-600 dark:text-white/60">
                            {CHALLENGE_MODE_DESCRIPTIONS[challengeMode]}
                        </Paragraph>
                    </div>
                ) : (
                    <Paragraph className="block p-0 text-start text-sm text-gray-600 dark:text-white/60">
                        Desligado: os convidados não veem desafios nem ranking.
                    </Paragraph>
                )}
            </FormSection>

            <FormSection
                title="Curtidas"
                description="Os convidados curtem as fotos da galeria e veem as mais curtidas primeiro."
                aside={<HookFormSwitch name="likesEnabled" label="" aria-label="Ativar curtidas" />}
            >
                {!likesEnabled && (
                    <Paragraph className="block p-0 text-start text-sm text-gray-600 dark:text-white/60">
                        Desligado: ninguém vê curtidas, nem você no painel. As curtidas já feitas voltam se você
                        religar.
                    </Paragraph>
                )}
            </FormSection>

            {isAdmin && (
                <FormSection title="Administração" description="Visível só para administradores.">
                    {action === 'update' && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <HookFormSelect name="status" label="Status" options={EVENT_STATUS_OPTIONS} />
                            <HookFormDatePicker name="availableUntil" label="Disponível até" />
                        </div>
                    )}
                    {!isLoadingUsers && (
                        <HookFormSelect name="userId" label="Usuário responsável" options={usersOptions} />
                    )}
                    {action === 'create' && (
                        <HookFormSwitch
                            name="isForTesting"
                            label="Evento de teste"
                            helperText="Caso esteja ativado, o evento será criado sem cobrança"
                        />
                    )}
                </FormSection>
            )}
        </div>
    );
}

interface FormSectionProps {
    title: string;
    description?: string;
    aside?: React.ReactNode;
    children: React.ReactNode;
}

function FormSection({ title, description, aside, children }: FormSectionProps) {
    return (
        <section className="mt-6 border-t border-gray-200 pt-6 dark:border-white/10">
            <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold text-matte-black dark:text-snow-white">{title}</h3>
                    {description && (
                        <p className="mt-0.5 text-sm text-gray-500 dark:text-white/50">{description}</p>
                    )}
                </div>
                {aside && <div className="shrink-0">{aside}</div>}
            </div>
            <div className="flex flex-col gap-4">{children}</div>
        </section>
    );
}
