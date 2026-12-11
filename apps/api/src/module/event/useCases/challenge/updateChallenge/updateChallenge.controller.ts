import { Controller, Inject, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UpdateChallengeDTO } from './dto/updateChallenge.dto';
import { UpdateChallengeService } from './updateChallenge.service';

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
export class UpdateChallengeController {
  constructor(
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
    private readonly useCase: UpdateChallengeService,
  ) {}

  @Put('/:eventId/challenge/:id')
  async handle(
    @ValidatedBody() body: UpdateChallengeDTO,
    @ValidatedParams('eventId') eventId: string,
    @ValidatedParams('id') id: string,
    @GetUser() user: User,
  ): Promise<UpdateResponseDTO> {
    const result = await this.transactionManager.run(() =>
      this.useCase.execute({
        ...body,
        id,
        eventId,
        userId: user.id.toValue(),
        isAdmin: user.type.value === UserTypeEnum.ADMIN,
      }),
    );

    return { id: result };
  }
}
