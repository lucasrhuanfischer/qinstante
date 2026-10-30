import { ApiHideProperty } from '@nestjs/swagger';

export class DeleteMemoryDTO {
  @ApiHideProperty()
  id: string;

  @ApiHideProperty()
  userId: string;

  @ApiHideProperty()
  isAdmin?: boolean;
}
