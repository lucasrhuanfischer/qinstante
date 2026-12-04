import User from '../domain/user/user';
import UserEmail from '../domain/user/userEmail';
import { UserDTO } from '../dto/user.dto';

import { PaginatedResult, PaginationOrderQuery } from '@/shared/core/infra/pagination.interface';
import { IBaseRepository, SingleEntityResponse } from '@/shared/core/infra/repository.interface';
import { UserTypeEnum } from '@/shared/types';

export interface ListUserByQuery extends PaginationOrderQuery<UserDTO> {
  types?: UserTypeEnum[];
  includeDeleted?: boolean;
}

export interface IUserRepository extends IBaseRepository<User> {
  list(query?: ListUserByQuery): Promise<PaginatedResult<User>>;
  findByEmail(email: string | UserEmail): SingleEntityResponse<User>;
  findByIdIncludingDeleted(id: string): SingleEntityResponse<User>;
  findByEmailIncludingDeleted(email: string | UserEmail): SingleEntityResponse<User>;
  restore(user: User): Promise<User>;
}

export const IUserRepositorySymbol = Symbol('IUserRepository');
