import { ApiHideProperty } from '@nestjs/swagger';

import { ValidatedString } from '@/shared/decorators';

export class CreateChallengeDTO {
  @ValidatedString('desafio')
  title: string;

  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin: boolean;
}
