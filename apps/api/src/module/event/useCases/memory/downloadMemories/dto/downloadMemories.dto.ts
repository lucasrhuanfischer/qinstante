import { ApiHideProperty } from '@nestjs/swagger';

import { ValidatedIds } from '@/shared/decorators';

export class DownloadMemoriesDTO {
  @ValidatedIds('ids das memórias')
  memoryIds: string[];

  @ApiHideProperty()
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;

  @ApiHideProperty()
  guestEventId?: string;
}
