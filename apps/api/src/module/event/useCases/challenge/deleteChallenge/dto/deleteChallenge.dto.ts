import { ApiHideProperty } from '@nestjs/swagger';

export class DeleteChallengeDTO {
  @ApiHideProperty()
  id: string;

  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin: boolean;
}
