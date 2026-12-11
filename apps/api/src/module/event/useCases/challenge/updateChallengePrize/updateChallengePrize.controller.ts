import { Controller, Inject, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UpdateChallengePrizeDTO } from './dto/updateChallengePrize.dto';
import { UpdateChallengePrizeService } from './updateChallengePrize.service';

import User from '@/module/user/domain/user/user';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedBody, ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UpdateResponseDTO } from '@/shared/types/common';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('challenge')
@UseGuards(JwtAuthGuard)
export class UpdateChallengePrizeController {
  constructor(
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
    private readonly useCase: UpdateChallengePrizeService,
  ) {}

  @Put('/:eventId/challenge-prize')
  async handle(
    @ValidatedBody() body: UpdateChallengePrizeDTO,
    @ValidatedParams('eventId') eventId: string,
    @GetUser() user: User,
  ): Promise<UpdateResponseDTO> {
    const result = await this.transactionManager.run(() =>
      this.useCase.execute({
        ...body,
        eventId,
        userId: user.id.toValue(),
        isAdmin: user.type.value === UserTypeEnum.ADMIN,
      }),
    );

    return { id: result };
  }
}
