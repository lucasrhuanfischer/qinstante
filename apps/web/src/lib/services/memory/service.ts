import { PaginatedResponse, UpdateResponse } from '@/shared/types/utils';
import {
    CreateMemoryRequest,
    CreateMemoryResponse,
    FindMemoryByIdResponse,
    ListPaginatedMemoryRequest,
    DownloadMemoriesRequest,
    DownloadMemoriesResponse,
    DownloadMostLikedMemoriesRequest,
    ToggleMemoryLikeResponse,
    UpdateMemoryRequest,
    UpdateMemoryBulkRequest,
} from './types';
import { formDataFromObject } from '@/shared/utils/helpers/formDataHelper';
import { AxiosInstance } from 'axios';
import { MemoryDTO } from '@/shared/types/dtos';

export default class MemoryService {
    private readonly baseUrl = '/memory';

    constructor(private readonly client: AxiosInstance) {}

    async create(dto: CreateMemoryRequest): Promise<CreateMemoryResponse> {
        const body = formDataFromObject(dto);

        const { data } = await this.client.post<CreateMemoryResponse>(`${this.baseUrl}`, body, {
            headers: {
                'Content-Type': undefined, // Remove Content-Type to let the browser automatically set it for FormData
            },
        });

        return data;
    }

    async update(dto: UpdateMemoryRequest): Promise<UpdateResponse> {
        const { data } = await this.client.put<UpdateResponse>(`${this.baseUrl}/${dto.id}`, dto);
        return data;
    }

    async updateBulk(dto: UpdateMemoryBulkRequest): Promise<{ ids: string[] }> {
        const { data } = await this.client.put<{ ids: string[] }>(`${this.baseUrl}/bulk`, {
            memories: dto.memories,
        });
        return data;
    }

    async findById(id: string): Promise<FindMemoryByIdResponse> {
        const { data } = await this.client.get<FindMemoryByIdResponse>(`${this.baseUrl}/${id}`);
        return data;
    }

    async findByIdForGuest(id: string): Promise<FindMemoryByIdResponse> {
        const { data } = await this.client.get<FindMemoryByIdResponse>(`${this.baseUrl}/guest/${id}`);
        return data;
    }

    async listPaginated(dto: ListPaginatedMemoryRequest): Promise<PaginatedResponse<MemoryDTO>> {
        const { data } = await this.client.get<PaginatedResponse<MemoryDTO>>(`${this.baseUrl}`, {
            params: dto,
        });

        return data;
    }

    async delete(id: string): Promise<void> {
        await this.client.delete<void>(`${this.baseUrl}/${id}`);
    }

    async deleteBulk(ids: string[]): Promise<void> {
        await this.client.post<void>(`${this.baseUrl}/delete-bulk`, { memoryIds: ids });
    }

    async download(dto: DownloadMemoriesRequest): Promise<DownloadMemoriesResponse> {
        const { data } = await this.client.post(`${this.baseUrl}/download`, dto, {
            responseType: 'blob',
        });
        return { data };
    }

    async downloadMostLiked({ eventId }: DownloadMostLikedMemoriesRequest): Promise<DownloadMemoriesResponse> {
        const { data } = await this.client.post(`/event/${eventId}/memory/most-liked/download`, undefined, {
            responseType: 'blob',
        });
        return { data };
    }

    async like(id: string): Promise<ToggleMemoryLikeResponse> {
        const { data } = await this.client.put<ToggleMemoryLikeResponse>(`${this.baseUrl}/${id}/like`);
        return data;
    }

    async unlike(id: string): Promise<ToggleMemoryLikeResponse> {
        const { data } = await this.client.delete<ToggleMemoryLikeResponse>(`${this.baseUrl}/${id}/like`);
        return data;
    }
}
