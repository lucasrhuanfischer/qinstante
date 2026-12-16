import { FormContainer } from '@/shared/components/form';
import { HookFormDatePicker, HookFormInput, HookFormSwitch } from '@/shared/components/hookForm';
import { HookFormInputDecimal } from '@/shared/components/hookForm/HookFormInputDecimal';
import { HelperBadge } from '@/shared/components/ui';

interface CouponFormProps {
    isEditing?: boolean;
}

export function CouponForm({ isEditing }: CouponFormProps) {
    return (
        <FormContainer columns={3}>
            <div className="space-y-4">
                <HelperBadge message="O organizador digita este código no checkout. Maiúsculas e minúsculas são tratadas como iguais.">
                    <HookFormInput
                        name="code"
                        label="Código"
                        placeholder="Ex.: BEMVINDO"
                        disabled={isEditing}
                        className="uppercase"
                    />
                </HelperBadge>
                <HookFormInputDecimal name="discountAmount" label="Valor do desconto" currency />
            </div>
            <div className="space-y-4">
                <HelperBadge message="Depois desta data e hora o cupom é recusado. Deixe em branco para não expirar.">
                    <HookFormDatePicker
                        name="expiresAt"
                        label="Válido até"
                        showTime={{ format: 'HH:mm' }}
                        format="DD/MM/YYYY HH:mm"
                    />
                </HelperBadge>
                <HelperBadge message="Quantos eventos podem usar o cupom no total. Checkout expirado devolve o uso. Deixe em branco para não ter limite.">
                    <HookFormInput name="maxUses" label="Limite de usos" type="number" min={1} />
                </HelperBadge>
            </div>
            <div className="flex flex-col gap-4 md:items-end md:pt-8">
                <HookFormSwitch
                    name="allowMultipleUsesPerUser"
                    label="Mesmo organizador pode usar mais de uma vez"
                />
                <HookFormSwitch name="enabled" label="Ativo" />
            </div>
        </FormContainer>
    );
}
