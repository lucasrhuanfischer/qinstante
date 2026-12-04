import { FormContainer } from '@/shared/components/form';
import { HookFormInputPassword } from '@/shared/components/hookForm';

export function UserPasswordForm() {
    return (
        <FormContainer columns={2}>
            <HookFormInputPassword name="password" label="Nova senha" autoComplete="new-password" />
            <HookFormInputPassword
                name="confirmPassword"
                label="Confirmar nova senha"
                autoComplete="new-password"
            />
        </FormContainer>
    );
}
