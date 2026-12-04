import { UserDetailsDTO, UserDTO, UserTypeEnum } from '@/shared/types/dtos';
import { PaginationRequestWithOrder, UpdateRequest } from '@/shared/types/utils';

export interface FindUserByIdResponse {
    data: UserDetailsDTO;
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
