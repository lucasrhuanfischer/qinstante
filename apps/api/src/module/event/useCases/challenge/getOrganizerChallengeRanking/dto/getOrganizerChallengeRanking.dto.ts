import { ApiHideProperty } from '@nestjs/swagger';

export class GetOrganizerChallengeRankingDTO {
  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin: boolean;
}
