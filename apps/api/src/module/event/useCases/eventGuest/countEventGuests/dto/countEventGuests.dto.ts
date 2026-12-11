import { ApiHideProperty } from '@nestjs/swagger';

export class CountEventGuestsDTO {
  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin: boolean;
}
