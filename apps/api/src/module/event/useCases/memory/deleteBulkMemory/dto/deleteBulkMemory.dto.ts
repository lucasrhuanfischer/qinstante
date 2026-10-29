import { ApiHideProperty } from '@nestjs/swagger';

import { ValidatedIds } from '@/shared/decorators';

export class DeleteBulkMemoryDTO {
  @ValidatedIds('ids das memórias')
  memoryIds: string[];

  @ApiHideProperty()
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;
}
