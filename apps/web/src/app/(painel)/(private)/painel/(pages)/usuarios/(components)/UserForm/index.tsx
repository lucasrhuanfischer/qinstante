import { FormContainer } from '@/shared/components/form';
import { HookFormInput, HookFormSelect } from '@/shared/components/hookForm';
import { UserTypeOptions } from '@/shared/types/dtos';

interface UserFormProps {
    disableType?: boolean;
}

export function UserForm({ disableType = false }: UserFormProps) {
    return (
        <FormContainer columns={3}>
            <div className="space-y-4">
                <HookFormInput name="name" label="Nome" />
            </div>
            <div className="space-y-4">
                <HookFormInput name="email" label="E-mail" type="email" autoComplete="off" />
            </div>
            <div className="space-y-4">
                <HookFormSelect name="type" label="Tipo" options={UserTypeOptions} disabled={disableType} />
            </div>
        </FormContainer>
    );
}
