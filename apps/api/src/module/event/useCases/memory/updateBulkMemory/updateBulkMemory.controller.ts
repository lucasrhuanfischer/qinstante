import { Controller, Inject, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UpdateBulkMemoryDTO } from './dto/updateBulkMemory.dto';
import { UpdateBulkMemoryService } from './updateBulkMemory.service';

import User from '@/module/user/domain/user/user';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedBody } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { RawID } from '@/shared/types/common';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/memory')
@ApiTags('memory')
@UseGuards(JwtAuthGuard)
export class UpdateBulkMemoryController {
  constructor(
    private readonly useCase: UpdateBulkMemoryService,
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
  ) {}

  @Put('/bulk')
  async handle(@GetUser() user: User, @ValidatedBody() body: UpdateBulkMemoryDTO): Promise<{ ids: RawID[] }> {
    const payload: UpdateBulkMemoryDTO = {
      ...body,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    };

    const result = await this.transactionManager.run(() => this.useCase.execute(payload));

    return { ids: result };
  }
}
