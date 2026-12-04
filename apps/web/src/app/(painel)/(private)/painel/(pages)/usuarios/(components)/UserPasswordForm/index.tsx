import { FormContainer } from '@/shared/components/form';
import { HookFormInputPassword } from '@/shared/components/hookForm';

export function UserPasswordForm() {
    return (
        <FormContainer columns={2}>
            <div className="space-y-4">
                <HookFormInputPassword name="password" label="Nova senha" autoComplete="new-password" />
            </div>
            <div className="space-y-4">
                <HookFormInputPassword
                    name="confirmPassword"
                    label="Confirmar nova senha"
                    autoComplete="new-password"
                />
            </div>
        </FormContainer>
    );
}
