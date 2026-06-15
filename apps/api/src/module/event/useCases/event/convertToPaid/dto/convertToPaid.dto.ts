import { ApiHideProperty } from '@nestjs/swagger';

export class ConvertToPaidDTO {
  @ApiHideProperty()
  eventId: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin?: boolean;
}
