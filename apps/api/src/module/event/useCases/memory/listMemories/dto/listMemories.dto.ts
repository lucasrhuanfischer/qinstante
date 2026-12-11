import { ApiHideProperty } from '@nestjs/swagger';
import { MemoryModel } from '@prisma/client';
import { IsOptional, IsUUID } from 'class-validator';

import { PaginationOrderQuery } from '@/shared/core/infra/pagination.interface';
import { ValidatedBoolean } from '@/shared/decorators';
import { ApiUUIDProperty } from '@/shared/infra/docs/swagger/decorators/apiUUIDProperty.decorator';

export class ListMemoriesDTO extends PaginationOrderQuery<MemoryModel> {
  @ApiUUIDProperty()
  @IsUUID()
  eventId: string;

  @IsOptional()
  @ValidatedBoolean('ocultar')
  hidden?: boolean;

  @IsOptional()
  @ValidatedBoolean('fotos de desafio')
  fromChallenge?: boolean;

  @IsOptional()
  @ValidatedBoolean('minhas fotos')
  mine?: boolean;

  @ApiHideProperty()
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;

  @ApiHideProperty()
  guestEventId?: string;

  @ApiHideProperty()
  guestId?: string;
}
