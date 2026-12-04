import { FormContainer } from '@/shared/components/form';
import { HookFormInput, HookFormSelect } from '@/shared/components/hookForm';
import { UserTypeOptions } from '@/shared/types/dtos';

interface UserFormProps {
    disableType?: boolean;
}

export function UserForm({ disableType = false }: UserFormProps) {
    return (
        <FormContainer columns={3}>
            <HookFormInput name="name" label="Nome" />
            <HookFormInput name="email" label="E-mail" type="email" autoComplete="off" />
            <HookFormSelect name="type" label="Tipo" options={UserTypeOptions} disabled={disableType} />
        </FormContainer>
    );
}
