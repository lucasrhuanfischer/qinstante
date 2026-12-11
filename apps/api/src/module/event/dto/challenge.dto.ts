import { ApiProperty } from '@nestjs/swagger';

import { BaseEntityDTO } from '@/shared/core/dto/BaseEntityDTO';
import { ApiUUIDProperty } from '@/shared/infra/docs/swagger/decorators/apiUUIDProperty.decorator';

export class ChallengeDTO extends BaseEntityDTO {
  @ApiUUIDProperty()
  eventId: string;

  @ApiProperty()
  title: string;
}
