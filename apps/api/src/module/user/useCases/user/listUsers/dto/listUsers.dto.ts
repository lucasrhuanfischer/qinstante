import { IsOptional } from 'class-validator';

import { PaginationQuery } from '@/shared/core/infra/pagination.interface';
import { ValidatedArray, ValidatedEnum } from '@/shared/decorators';
import { UserTypeEnum } from '@/shared/types';

export class ListUsersDTO extends PaginationQuery {
  @IsOptional()
  @ValidatedEnum('tipo de usuário', UserTypeEnum, { each: true })
  @ValidatedArray('tipo de usuário')
  types?: UserTypeEnum[];
}
