import { ApiHideProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional } from 'class-validator';

import { CreateEventDTO } from '@/module/event/useCases/event/createEvent/dto/createEvent.dto';
import { ValidatedDateString, ValidatedEnum, ValidatedUUID } from '@/shared/decorators';
import { EventStatusEnum } from '@/shared/types';

export class UpdateEventDTO extends PartialType(CreateEventDTO) {
  @ApiHideProperty()
  id: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @ValidatedUUID('usuário')
  userId?: string;

  @IsOptional()
  @ValidatedEnum('status', EventStatusEnum)
  status?: EventStatusEnum;

  @IsOptional()
  @ValidatedDateString('data de disponibilidade')
  availableUntil?: Date;
}
