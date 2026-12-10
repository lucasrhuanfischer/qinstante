import { ApiHideProperty } from '@nestjs/swagger';

export class FindMemoryByIdInputDTO {
  @ApiHideProperty()
  id: string;

  @ApiHideProperty()
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;
}
