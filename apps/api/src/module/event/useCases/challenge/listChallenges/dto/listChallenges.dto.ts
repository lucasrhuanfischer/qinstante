import { ApiHideProperty } from '@nestjs/swagger';

export class ListChallengesDTO {
  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin: boolean;
}
