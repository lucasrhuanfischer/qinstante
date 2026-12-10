import { Controller, Delete, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DeleteEventService } from './deleteEvent.service';

import User from '@/module/user/domain/user/user';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('event')
@UseGuards(JwtAuthGuard)
export class DeleteEventController {
  constructor(private readonly useCase: DeleteEventService) {}

  @Delete('/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@GetUser() user: User, @ValidatedParams('id') id: string): Promise<void> {
    await this.useCase.execute({
      id,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    });
  }
}
