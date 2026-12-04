import { UserDTO, UserTypeEnum } from '@/shared/types/dtos';
import { PaginationRequestWithOrder, UpdateRequest } from '@/shared/types/utils';

export interface FindUserByIdResponse {
    data: UserDTO;
}

export interface ListPaginatedUserRequest extends PaginationRequestWithOrder<UserDTO> {
    types?: UserTypeEnum[];
    includeDeleted?: boolean;
}

export type UpdateUserRequest = UpdateRequest<Pick<UserDTO, 'id' | 'name' | 'email' | 'type'>>;

export interface UpdateUserPasswordRequest {
    id: string;
    password: string;
}
