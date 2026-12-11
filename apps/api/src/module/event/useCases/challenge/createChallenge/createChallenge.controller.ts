import { Controller, Inject, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { CreateChallengeService } from './createChallenge.service';
import { CreateChallengeDTO } from './dto/createChallenge.dto';

import { ChallengeDTO } from '@/module/event/dto/challenge.dto';
import ChallengeMapper from '@/module/event/mappers/challenge.mapper';
import User from '@/module/user/domain/user/user';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedBody, ValidatedParams } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/event')
@ApiTags('challenge')
@UseGuards(JwtAuthGuard)
export class CreateChallengeController {
  constructor(
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
    private readonly useCase: CreateChallengeService,
  ) {}

  @Post('/:eventId/challenge')
  async handle(
    @ValidatedBody() body: CreateChallengeDTO,
    @ValidatedParams('eventId') eventId: string,
    @GetUser() user: User,
  ): Promise<ChallengeDTO> {
    const challenge = await this.transactionManager.run(() =>
      this.useCase.execute({
        ...body,
        eventId,
        userId: user.id.toValue(),
        isAdmin: user.type.value === UserTypeEnum.ADMIN,
      }),
    );

    return ChallengeMapper.toDTO(challenge);
  }
}
