import { UserDTO, UserTypeEnum } from '@/shared/types/dtos';
import { PaginationRequest, UpdateRequest } from '@/shared/types/utils';

export interface FindUserByIdResponse {
    data: UserDTO;
}

export interface ListPaginatedUserRequest extends PaginationRequest {
    types?: UserTypeEnum[];
}

export type UpdateUserRequest = UpdateRequest<Pick<UserDTO, 'id' | 'name' | 'email' | 'type'>>;

export interface UpdateUserPasswordRequest {
    id: string;
    password: string;
}
