import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';

import { ValidatedString } from '@/shared/decorators';

export class UpdateUserPasswordDTO {
  @ApiHideProperty()
  id: string;

  @ApiProperty()
  @ValidatedString('senha', { trim: false })
  password: string;
}
