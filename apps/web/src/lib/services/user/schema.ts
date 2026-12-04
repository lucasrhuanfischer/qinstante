import * as yup from 'yup';
import { UserTypeEnum } from '@/shared/types/dtos';

export const USER_PASSWORD_MIN_LENGTH = 6;

export const updateUserRequestSchema = yup.object({
    name: yup.string().trim().required('Nome é obrigatório'),
    email: yup.string().trim().email('E-mail inválido').required('E-mail é obrigatório'),
    type: yup
        .mixed<UserTypeEnum>()
        .oneOf(Object.values(UserTypeEnum), 'Tipo de usuário inválido')
        .required('Tipo é obrigatório'),
});

export const updateUserPasswordRequestSchema = yup.object({
    password: yup
        .string()
        .required('Senha é obrigatória')
        .min(USER_PASSWORD_MIN_LENGTH, `A senha precisa ter pelo menos ${USER_PASSWORD_MIN_LENGTH} caracteres`),
    confirmPassword: yup
        .string()
        .required('Confirme a nova senha')
        .oneOf([yup.ref('password')], 'As senhas não conferem'),
});

export type UpdateUserSchema = yup.InferType<typeof updateUserRequestSchema>;
export type UpdateUserPasswordSchema = yup.InferType<typeof updateUserPasswordRequestSchema>;
