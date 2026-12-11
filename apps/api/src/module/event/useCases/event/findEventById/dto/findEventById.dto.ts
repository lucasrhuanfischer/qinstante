import { ApiHideProperty } from '@nestjs/swagger';

export class FindEventByIdDTO {
  @ApiHideProperty()
  id: string;

  @ApiHideProperty()
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;
}
