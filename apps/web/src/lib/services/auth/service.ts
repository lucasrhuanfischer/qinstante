import { UserDTO } from '@/shared/types/dtos';
import {
    PasswordlessSignUpRequest,
    PasswordlessSignUpResponse,
    RefreshTokenResponse,
    RequestMagicLinkResponse,
    SignInRequest,
    SignInResponse,
    SignUpPasswordlessStatusResponse,
    SignUpRequest,
    VerifyMagicLinkResponse,
} from './types';
import { SignInByTokenResponse } from '../event';
import { AxiosInstance } from 'axios';

export default class AuthService {
    private readonly baseUrl = '/auth';

    constructor(private readonly client: AxiosInstance) {}

    async signUp(dto: SignUpRequest): Promise<UserDTO> {
        const { data } = await this.client.post<UserDTO>(`${this.baseUrl}/sign-up`, dto);

        return data;
    }

    async signIn(dto: SignInRequest): Promise<SignInResponse> {
        const { data } = await this.client.post<SignInResponse>(`${this.baseUrl}/sign-in`, dto);

        this.client.defaults.headers.common = {
            Authorization: `Bearer ${data.meta.tokens.accessToken}`,
            'refresh-token': `${data.meta.tokens.refreshToken}`,
        };

        return data;
    }

    /** Cadastro passwordless (só e-mail). Já devolve sessão; o backend envia o magic link por e-mail. */
    async signUpPasswordless(dto: PasswordlessSignUpRequest): Promise<PasswordlessSignUpResponse> {
        const { data } = await this.client.post<PasswordlessSignUpResponse>(
            `${this.baseUrl}/sign-up-passwordless`,
            dto,
        );

        this.client.defaults.headers.common = {
            Authorization: `Bearer ${data.meta.tokens.accessToken}`,
            'refresh-token': `${data.meta.tokens.refreshToken}`,
        };

        return data;
    }

    /** Solicita o reenvio de um magic link de acesso por e-mail (re-entrada). */
    async requestMagicLink(email: string): Promise<RequestMagicLinkResponse> {
        const { data } = await this.client.post<RequestMagicLinkResponse>(`${this.baseUrl}/magic-link`, {
            email,
        });

        return data;
    }

    async getSignUpPasswordlessStatus(): Promise<SignUpPasswordlessStatusResponse> {
        const { data } = await this.client.get<SignUpPasswordlessStatusResponse>(
            `${this.baseUrl}/sign-up-passwordless/status`,
        );

        return data;
    }

    /** Troca o token do magic link por uma sessão de usuário. */
    async verifyMagicLink(token: string): Promise<VerifyMagicLinkResponse> {
        const { data } = await this.client.post<VerifyMagicLinkResponse>(`${this.baseUrl}/magic-link/verify`, {
            token,
        });

        this.client.defaults.headers.common = {
            Authorization: `Bearer ${data.meta.tokens.accessToken}`,
            'refresh-token': `${data.meta.tokens.refreshToken}`,
        };

        return data;
    }

    async signInByToken(token: string): Promise<SignInByTokenResponse> {
        const { data } = await this.client.post<SignInByTokenResponse>(`${this.baseUrl}/sign-in-by-token`, {
            token,
        });

        this.client.defaults.headers.common = {
            'event-token': `${data.meta.token.accessToken}`,
        };

        return data;
    }

    async refreshToken(): Promise<RefreshTokenResponse> {
        const { data } = await this.client.post<RefreshTokenResponse>(`${this.baseUrl}/refresh`);

        this.client.defaults.headers.common = {
            Authorization: `Bearer ${data.meta.tokens.accessToken}`,
            'Refresh-Token': `${data.meta.tokens.refreshToken}`,
        };

        return data;
    }
}
