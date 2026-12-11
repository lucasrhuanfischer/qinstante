import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { CountEventGuestsService } from './countEventGuests.service';

import { EventGuestCountDTO } from '@/module/event/dto/eventGuest.dto';
import User from '@/module/user/domain/user/user';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('event-guest')
@UseGuards(JwtAuthGuard)
export class CountEventGuestsController {
  constructor(private readonly useCase: CountEventGuestsService) {}

  @Get('/:eventId/guest-count')
  async handle(
    @ValidatedParams('eventId') eventId: string,
    @GetUser() user: User,
  ): Promise<EventGuestCountDTO> {
    return this.useCase.execute({
      eventId,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    });
  }
}
