import { PaginatedResponse, UpdateResponse } from '@/shared/types/utils';
import {
    FindUserByIdResponse,
    ListPaginatedUserRequest,
    UpdateUserPasswordRequest,
    UpdateUserRequest,
} from './type';
import { AxiosInstance } from 'axios';
import { UserDTO } from '@/shared/types/dtos';

export default class UserService {
    private readonly baseUrl = '/user';

    constructor(private readonly client: AxiosInstance) {}

    async findById(id: string): Promise<FindUserByIdResponse> {
        const { data } = await this.client.get<FindUserByIdResponse>(`${this.baseUrl}/${id}`);

        return data;
    }

    async listPaginated({ types, ...dto }: ListPaginatedUserRequest): Promise<PaginatedResponse<UserDTO>> {
        const { data } = await this.client.get<PaginatedResponse<UserDTO>>(`${this.baseUrl}`, {
            params: { ...dto, types: types?.join(',') },
        });

        return data;
    }

    async update({ id, ...dto }: UpdateUserRequest): Promise<UpdateResponse> {
        const { data } = await this.client.put<UpdateResponse>(`${this.baseUrl}/${id}`, dto);

        return data;
    }

    async updatePassword({ id, password }: UpdateUserPasswordRequest): Promise<UpdateResponse> {
        const { data } = await this.client.put<UpdateResponse>(`${this.baseUrl}/${id}/password`, { password });

        return data;
    }

    async delete(id: string): Promise<void> {
        await this.client.delete<void>(`${this.baseUrl}/${id}`);
    }
}
