import { Controller, HttpCode, HttpStatus, Inject, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { ConvertToPaidService } from './convertToPaid.service';

import { EventDTO } from '@/module/event/dto/event.dto';
import EventMapper from '@/module/event/mappers/event.mapper';
import User from '@/module/user/domain/user/user';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { ValidatedParams } from '@/shared/decorators/validatedRequest.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('event')
@UseGuards(JwtAuthGuard)
export class ConvertToPaidController {
  constructor(
    private readonly useCase: ConvertToPaidService,
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
  ) {}

  @Post(':id/convert-to-paid')
  @HttpCode(HttpStatus.OK)
  async handle(@GetUser() user: User, @ValidatedParams('id') id: string): Promise<EventDTO> {
    const isAdmin = user.type.value === UserTypeEnum.ADMIN;

    const result = await this.transactionManager.run(() =>
      this.useCase.execute({ eventId: id, userId: user.id.toValue(), isAdmin }),
    );

    return EventMapper.toDTO(result);
  }
}
