import { Controller, Post, UseGuards, Inject, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { DeleteBulkMemoryService } from './deleteBulkMemory.service';
import { DeleteBulkMemoryDTO } from './dto/deleteBulkMemory.dto';

import User from '@/module/user/domain/user/user';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedBody } from '@/shared/decorators';
import { GetUser } from '@/shared/decorators/getUser.decorator';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { UserTypeEnum } from '@/shared/types/user';

@Controller('/memory/delete-bulk')
@ApiTags('memory')
@UseGuards(JwtAuthGuard)
export class DeleteBulkMemoryController {
  constructor(
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
    private readonly useCase: DeleteBulkMemoryService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(@GetUser() user: User, @ValidatedBody() body: DeleteBulkMemoryDTO): Promise<void> {
    const payload: DeleteBulkMemoryDTO = {
      ...body,
      userId: user.id.toValue(),
      isAdmin: user.type.value === UserTypeEnum.ADMIN,
    };

    await this.transactionManager.run(() => this.useCase.execute(payload));
  }
}
