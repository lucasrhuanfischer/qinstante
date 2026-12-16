import { Controller, Inject, Delete, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { UnlikeMemoryService } from './unlikeMemory.service';

import Event from '@/module/event/domain/event/event';
import { MemoryLikeDTO } from '@/module/event/dto/memoryLike.dto';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { GetEventSession, ValidatedParams } from '@/shared/decorators';
import { GetEvent } from '@/shared/decorators/getEvent.decorator';
import { JwtEventAuthGuard } from '@/shared/guards/jwtEventAuth.guard';
import { EventSession } from '@/shared/types/user';

@Controller('/memory')
@ApiTags('memory')
@UseGuards(JwtEventAuthGuard)
export class UnlikeMemoryController {
  constructor(
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
    private readonly useCase: UnlikeMemoryService,
  ) {}

  @Delete('/:id/like')
  async handle(
    @ValidatedParams('id') memoryId: string,
    @GetEvent() event: Event,
    @GetEventSession() session: EventSession | undefined,
  ): Promise<MemoryLikeDTO> {
    return this.transactionManager.run(() =>
      this.useCase.execute({ memoryId, event, guestId: session?.guestId }),
    );
  }
}
