import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';

import { EventAccessDTO } from './eventAccess.dto';
import { EventConfigDTO } from './eventConfig.dto';
import { MemoryDTO } from './memory.dto';

import { PaymentDTO } from '@/module/billing/dto/payment.dto';
import { FileDTO } from '@/module/shared/dto/file.dto';
import { UserDTO } from '@/module/user/dto/user.dto';
import { BaseEntityDTO } from '@/shared/core/dto/BaseEntityDTO';
import { ApiUUIDProperty } from '@/shared/infra/docs/swagger/decorators/apiUUIDProperty.decorator';
import { ChallengeModeEnum, EventStatusEnum, EventTypeEnum } from '@/shared/types/event/event';

export class EventDTO extends BaseEntityDTO {
  @ApiUUIDProperty()
  userId: string;

  @ApiUUIDProperty()
  fileId?: string | null;

  @ApiUUIDProperty()
  paymentId?: string | null;

  @ApiProperty()
  slug: string;

  @ApiProperty()
  status: EventStatusEnum;

  @ApiProperty({ enum: EventTypeEnum })
  type: EventTypeEnum;

  @ApiProperty()
  name: string;

  @ApiProperty({ required: false })
  description?: string;

  @ApiProperty()
  startAt: Date;

  @ApiProperty()
  endAt: Date;

  @ApiProperty()
  availableUntil: Date;

  @ApiProperty({ required: false, nullable: true })
  completedAt?: Date | null;

  @ApiProperty()
  challengesEnabled: boolean;

  @ApiProperty({ nullable: true })
  challengePrize: string | null;

  @ApiProperty({ enum: ChallengeModeEnum })
  challengeMode: ChallengeModeEnum;

  @ApiProperty()
  likesEnabled: boolean;

  @ApiProperty()
  totalMemories: number;

  @ApiHideProperty()
  config?: EventConfigDTO;

  @ApiHideProperty()
  guestAccess?: EventAccessDTO;

  @ApiHideProperty()
  file?: FileDTO;

  @ApiHideProperty()
  user?: UserDTO;

  @ApiHideProperty()
  memories?: MemoryDTO[];

  @ApiHideProperty()
  payment?: PaymentDTO;
}
