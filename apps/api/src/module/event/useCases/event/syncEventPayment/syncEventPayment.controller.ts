import { Controller, Inject, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { SyncEventPaymentService } from './syncEventPayment.service';

import { EventDTO } from '@/module/event/dto/event.dto';
import EventMapper from '@/module/event/mappers/event.mapper';
import User from '@/module/user/domain/user/user';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('event')
@UseGuards(JwtAuthGuard)
export class SyncEventPaymentController {
  constructor(
    private readonly useCase: SyncEventPaymentService,
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
  ) {}

  @Post('/:id/payment/sync')
  async handle(@ValidatedParams('id') id: string, @GetUser() user: User): Promise<EventDTO> {
    const result = await this.transactionManager.run(() =>
      this.useCase.execute({
        id,
        userId: user.id.toValue(),
        isAdmin: user.type.value === UserTypeEnum.ADMIN,
      }),
    );

    return EventMapper.toDTO(result);
  }
}
