import axios, { AxiosInstance } from 'axios';
import AuthService from '../services/auth/service';
import EventService from '../services/event/service';
import UserService from '../services/user/service';
import { getCookie, removeCookie } from '@/shared/utils/helpers/cookies';
import FormattedError from '@/shared/utils/helpers/formattedError';
import MemoryService from '../services/memory/service';
import EventGuestService from '../services/eventGuest/service';
import ChallengeService from '../services/challenge/service';
import PlanService from '../services/plan/service';
import CouponService from '../services/coupon/service';
import WebhookService from '../services/webhook/service';
import SiteInteractionService from '../services/siteInteraction/service';

class Client {
    readonly client: AxiosInstance;

    readonly authService: AuthService;
    readonly userService: UserService;
    readonly eventService: EventService;
    readonly memoryService: MemoryService;
    readonly eventGuestService: EventGuestService;
    readonly challengeService: ChallengeService;
    readonly planService: PlanService;
    readonly couponService: CouponService;
    readonly webhookService: WebhookService;
    readonly siteInteractionService: SiteInteractionService;

    constructor() {
        this.client = this.buildClient();

        this.authService = new AuthService(this.client);
        this.userService = new UserService(this.client);
        this.eventService = new EventService(this.client);
        this.memoryService = new MemoryService(this.client);
        this.eventGuestService = new EventGuestService(this.client);
        this.challengeService = new ChallengeService(this.client);
        this.planService = new PlanService(this.client);
        this.couponService = new CouponService(this.client);
        this.webhookService = new WebhookService(this.client);
        this.siteInteractionService = new SiteInteractionService(this.client);
    }

    private buildClient() {
        // frontend usa proxy, backend chama direto
        const apiUrl = typeof window === 'undefined' ? process.env.NEXT_PUBLIC_API_URL : '/api/v1';

        const baseURL = typeof window === 'undefined' ? `${apiUrl}/v1` : apiUrl;
        const api = axios.create({
            baseURL,
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
        });

        this.setupInterceptors(api);

        return api;
    }

    private setupInterceptors(client: AxiosInstance) {
        this.setupRequest(client);
        this.setupResponse(client);
    }

    private setupRequest(client: AxiosInstance) {
        client.interceptors.request.use(config => {
            if (typeof window !== 'undefined') {
                //only on client
                const accessToken = getCookie('accessToken');
                const refreshToken = getCookie('refreshToken');

                if (accessToken) {
                    config.headers.Authorization = `Bearer ${accessToken}`;
                }

                if (refreshToken) {
                    config.headers['refresh-token'] = refreshToken;
                }
            }

            return config;
        });
    }

    private setupResponse(client: AxiosInstance) {
        client.interceptors.response.use(
            response => response,
            async error => {
                // Em caso de 401, limpa os cookies e notifica a aplicação
                if (error.response && error.response.status === 401 && typeof window !== 'undefined') {
                    removeCookie('accessToken');
                    removeCookie('refreshToken');

                    // Dispara evento customizado para notificar a store
                    window.dispatchEvent(new CustomEvent('auth:session-expired'));
                }

                // Usar o método estático assíncrono para suporte a blob
                const formattedError = await FormattedError.create(error);
                return Promise.reject(formattedError);
            },
        );
    }

    addHeaders(headers: Record<string, string>) {
        this.client.defaults.headers.common = {
            ...this.client.defaults.headers.common,
            ...headers,
        };
    }
}

const client = new Client();

export default client;
