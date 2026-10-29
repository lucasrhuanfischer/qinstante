import { UserDTO } from '@/shared/types/dtos';
import { TokenDTO } from '@/shared/types/dtos/user/auth';

export interface SignUpRequest {
    name: string;
    email: string;
    password: string;
}

export type SignUpResponse = {
    data: {
        user: UserDTO;
    };
};

export interface SignInRequest {
    email: string;
    password: string;
}

export interface SignInResponse {
    data: UserDTO;
    meta: {
        tokens: TokenDTO;
    };
}

export type RefreshTokenResponse = SignInResponse;

/** Cadastro sem senha: só e-mail. Backend cria a conta, devolve sessão e envia magic link. */
export interface PasswordlessSignUpRequest {
    email: string;
}

export type PasswordlessSignUpResponse = SignInResponse;

/** Troca o token do magic link por uma sessão. */
export interface VerifyMagicLinkRequest {
    token: string;
}

export type VerifyMagicLinkResponse = SignInResponse;

/** Solicita o reenvio de um magic link de acesso (re-entrada / e-mail já cadastrado). */
export interface RequestMagicLinkRequest {
    email: string;
}

export interface RequestMagicLinkResponse {
    data: {
        sent: boolean;
    };
}

export interface SignUpPasswordlessStatusResponse {
    data: {
        enabled: boolean;
    };
}
