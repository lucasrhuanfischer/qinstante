import { IsOptional } from 'class-validator';

import { UserDTO } from '@/module/user/dto/user.dto';
import { PaginationOrderQuery } from '@/shared/core/infra/pagination.interface';
import { ValidatedArray, ValidatedBoolean, ValidatedEnum } from '@/shared/decorators';
import { UserTypeEnum } from '@/shared/types';

export class ListUsersDTO extends PaginationOrderQuery<UserDTO> {
  @IsOptional()
  @ValidatedEnum('tipo de usuário', UserTypeEnum, { each: true })
  @ValidatedArray('tipo de usuário')
  types?: UserTypeEnum[];

  @IsOptional()
  @ValidatedBoolean('incluir excluídos')
  includeDeleted?: boolean;
}
