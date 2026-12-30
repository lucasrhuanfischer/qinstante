import { AxiosInstance } from 'axios';
import {
    FindConversionReportRequest,
    FindConversionReportResponse,
    RegisterSiteInteractionRequest,
} from './types';

export default class SiteInteractionService {
    private readonly baseUrl = '/site-interaction';

    constructor(private readonly client: AxiosInstance) {}

    // keepalive deixa o navegador terminar o envio mesmo se o clique trocar de página ou fechar a aba.
    async register(dto: RegisterSiteInteractionRequest): Promise<void> {
        await this.client.post(this.baseUrl, dto, { adapter: 'fetch', fetchOptions: { keepalive: true } });
    }

    async findConversionReport(dto: FindConversionReportRequest): Promise<FindConversionReportResponse> {
        const { data } = await this.client.get<FindConversionReportResponse>(`${this.baseUrl}/report`, {
            params: dto,
        });
        return data;
    }
}
