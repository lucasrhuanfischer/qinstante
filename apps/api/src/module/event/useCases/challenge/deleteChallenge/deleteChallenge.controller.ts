import { Controller, Delete, HttpCode, HttpStatus, Inject, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DeleteChallengeService } from './deleteChallenge.service';

import User from '@/module/user/domain/user/user';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('challenge')
@UseGuards(JwtAuthGuard)
export class DeleteChallengeController {
  constructor(
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
    private readonly useCase: DeleteChallengeService,
  ) {}

  @Delete('/:eventId/challenge/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(
    @ValidatedParams('eventId') eventId: string,
    @ValidatedParams('id') id: string,
    @GetUser() user: User,
  ): Promise<void> {
    await this.transactionManager.run(() =>
      this.useCase.execute({
        id,
        eventId,
        userId: user.id.toValue(),
        isAdmin: user.type.value === UserTypeEnum.ADMIN,
      }),
    );
  }
}
