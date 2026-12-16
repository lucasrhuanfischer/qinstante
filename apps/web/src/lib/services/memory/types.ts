import { MemoryDTO } from '@/shared/types/dtos/memory/memory';
import { PaginationRequestWithOrder, UpdateRequest } from '@/shared/types/utils';

export interface CreateMemoryRequest {
    identifier?: string;
    description?: string;
    message?: string;
    image?: File;
    challengeId?: string;
}

export type UpdateMemoryRequest = UpdateRequest<CreateMemoryRequest>;

export interface UpdateMemoryBulkRequest {
    memories: UpdateMemoryRequest[];
}

export interface CreateMemoryResponse {
    data: MemoryDTO;
}

export interface ListPaginatedMemoryRequest extends PaginationRequestWithOrder<MemoryDTO> {
    eventId: string;
    hidden?: boolean;
    fromChallenge?: boolean;
    mine?: boolean;
}

export interface FindMemoryByIdResponse {
    data: MemoryDTO;
}

export interface FindMemoryByIdForGuestResponse {
    data: MemoryDTO;
}

export interface DownloadMemoriesRequest {
    memoryIds: string[];
}

export interface DownloadMemoriesResponse {
    data: Blob;
}

export interface DownloadMostLikedMemoriesRequest {
    eventId: string;
}

export interface MemoryLikeDTO {
    id: string;
    likeCount: number;
    likedByMe: boolean;
}

export interface ToggleMemoryLikeResponse {
    data: MemoryLikeDTO;
}
