import { Controller, Inject, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UpdateBulkMemoryDTO } from './dto/updateBulkMemory.dto';
import { UpdateBulkMemoryService } from './updateBulkMemory.service';

import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { ValidatedBody } from '@/shared/decorators';
import { JwtAuthGuard } from '@/shared/guards/jwtAuth.guard';
import { RawID } from '@/shared/types/common';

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
  async handle(@ValidatedBody() body: UpdateBulkMemoryDTO): Promise<{ ids: RawID[] }> {
    const result = await this.transactionManager.run(() => this.useCase.execute(body));

    return { ids: result };
  }
}
