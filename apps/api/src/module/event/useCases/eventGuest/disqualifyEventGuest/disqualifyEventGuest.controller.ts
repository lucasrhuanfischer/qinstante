import { Controller, Inject, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DisqualifyEventGuestService } from './disqualifyEventGuest.service';
import { DisqualifyEventGuestDTO } from './dto/disqualifyEventGuest.dto';

import User from '@/module/user/domain/user/user';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedBody, ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UpdateResponseDTO } from '@/shared/types/common';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event-guest')
@ApiTags('event-guest')
@UseGuards(JwtAuthGuard)
export class DisqualifyEventGuestController {
  constructor(
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
    private readonly useCase: DisqualifyEventGuestService,
  ) {}

  @Put('/:id/disqualification')
  async handle(
    @ValidatedBody() body: DisqualifyEventGuestDTO,
    @ValidatedParams('id') id: string,
    @GetUser() user: User,
  ): Promise<UpdateResponseDTO> {
    const result = await this.transactionManager.run(() =>
      this.useCase.execute({
        ...body,
        id,
        userId: user.id.toValue(),
        isAdmin: user.type.value === UserTypeEnum.ADMIN,
      }),
    );

    return { id: result };
  }
}
