import { ApiProperty } from '@nestjs/swagger';

import { BaseEntityDTO } from '@/shared/core/dto/BaseEntityDTO';
import { ApiUUIDProperty } from '@/shared/infra/docs/swagger/decorators/apiUUIDProperty.decorator';

export class EventGuestDTO extends BaseEntityDTO {
  @ApiUUIDProperty()
  eventId: string;

  @ApiProperty()
  name: string;
}
