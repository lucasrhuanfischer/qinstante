import { ApiHideProperty } from '@nestjs/swagger';

export class FindEventByIdForGuestDTO {
  @ApiHideProperty()
  id: string;

  @ApiHideProperty()
  guestEventId: string;
}
