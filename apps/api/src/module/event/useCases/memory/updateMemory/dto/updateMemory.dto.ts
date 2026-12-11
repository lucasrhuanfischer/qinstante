import { ApiHideProperty, OmitType, PartialType } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';

import { CreateMemoryDTO } from '../../createMemory/dto/createMemory.dto';

import { ValidatedBoolean } from '@/shared/decorators';

export class UpdateMemoryDTO extends PartialType(OmitType(CreateMemoryDTO, ['challengeId'] as const)) {
  @ApiHideProperty()
  id: string;

  @IsOptional()
  @ValidatedBoolean('ocultar')
  hidden?: boolean;

  @ApiHideProperty()
  userId?: string;

  @ApiHideProperty()
  isAdmin?: boolean;
}
