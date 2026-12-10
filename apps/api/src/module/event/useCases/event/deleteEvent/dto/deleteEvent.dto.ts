import { ApiHideProperty } from '@nestjs/swagger';

export class DeleteEventDTO {
  @ApiHideProperty()
  id: string;

  @ApiHideProperty()
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;
}
