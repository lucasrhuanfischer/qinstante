import { AxiosInstance } from 'axios';
import { PaginatedResponse, PaginationRequest, UpdateResponse } from '@/shared/types/utils';
import { CouponDTO } from '@/shared/types/dtos/billing/coupon';
import {
    CreateCouponRequest,
    CreateCouponResponse,
    FindCouponByIdResponse,
    UpdateCouponRequest,
    ValidateCouponResponse,
} from './types';

export default class CouponService {
    private readonly baseUrl = '/coupon';

    constructor(private readonly client: AxiosInstance) {}

    async create(dto: CreateCouponRequest): Promise<CreateCouponResponse> {
        const { data } = await this.client.post<CreateCouponResponse>(this.baseUrl, dto);
        return data;
    }

    async update({ id, ...dto }: UpdateCouponRequest): Promise<UpdateResponse> {
        const { data } = await this.client.put<UpdateResponse>(`${this.baseUrl}/${id}`, dto);
        return data;
    }

    async findById(id: string): Promise<FindCouponByIdResponse> {
        const { data } = await this.client.get<FindCouponByIdResponse>(`${this.baseUrl}/${id}`);
        return data;
    }

    async listPaginated(dto: PaginationRequest): Promise<PaginatedResponse<CouponDTO>> {
        const { data } = await this.client.get<PaginatedResponse<CouponDTO>>(this.baseUrl, { params: dto });
        return { data: data.data, meta: data.meta };
    }

    async validate(code: string): Promise<ValidateCouponResponse> {
        const { data } = await this.client.post<ValidateCouponResponse>(`${this.baseUrl}/validate`, { code });
        return data;
    }
}
