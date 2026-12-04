import { ApiHideProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

import { ValidatedEmail, ValidatedEnum, ValidatedString } from '@/shared/decorators';
import { UserTypeEnum } from '@/shared/types/user/user';

export class UpdateUserDTO {
  @ApiHideProperty()
  id: string;

  @ApiPropertyOptional()
  @IsOptional()
  @ValidatedString('nome')
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @ValidatedEmail()
  email?: string;

  @ApiPropertyOptional({ enum: UserTypeEnum })
  @IsOptional()
  @ValidatedEnum('tipo de usuário', UserTypeEnum)
  type?: UserTypeEnum;
}
