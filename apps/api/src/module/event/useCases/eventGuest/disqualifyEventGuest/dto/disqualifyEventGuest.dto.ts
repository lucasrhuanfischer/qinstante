import { ApiHideProperty } from '@nestjs/swagger';

import { ValidatedBoolean } from '@/shared/decorators';

export class DisqualifyEventGuestDTO {
  @ValidatedBoolean('desclassificado')
  disqualified: boolean;

  @ApiHideProperty()
  id: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin: boolean;
}
