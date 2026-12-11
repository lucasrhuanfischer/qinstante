import { ApiHideProperty } from '@nestjs/swagger';

import { ValidatedString } from '@/shared/decorators';

export class UpdateChallengeDTO {
  @ValidatedString('desafio')
  title: string;

  @ApiHideProperty()
  id: string;

  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin: boolean;
}
