import { File, FileFieldsInterceptor } from '@nest-lab/fastify-multer';
import { Controller, Post, UseGuards, Inject, Ip, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { ApiConsumes, ApiTags } from '@nestjs/swagger';

import { CreateMemoryService } from './createMemory.service';
import { CreateMemoryDTO } from './dto/createMemory.dto';

import Event from '@/module/event/domain/event/event';
import { MemoryDTO } from '@/module/event/dto/memory.dto';
import MemoryMapper from '@/module/event/mappers/memory.mapper';
import ITransactionManager, {
  ITransactionManagerSymbol,
} from '@/shared/core/infra/transactionManager.interface';
import { GetEventSession, ValidatedBody } from '@/shared/decorators';
import { GetEvent } from '@/shared/decorators/getEvent.decorator';
import { EventEndAtGuard } from '@/shared/guards/eventEndAt.guard';
import { JwtEventAuthGuard } from '@/shared/guards/jwtEventAuth.guard';
import { FileValidatorInterceptor } from '@/shared/interceptors/fileValidator.interceptor';
import { EventSession } from '@/shared/types/user';

@Controller('/memory')
@ApiTags('memory')
@UseGuards(JwtEventAuthGuard, EventEndAtGuard)
export class CreateMemoryController {
  constructor(
    @Inject(ITransactionManagerSymbol)
    private readonly transactionManager: ITransactionManager,
    private readonly useCase: CreateMemoryService,
  ) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'image', maxCount: 1 }]), FileValidatorInterceptor)
  async handle(
    @GetEvent() event: Event,
    @ValidatedBody() body: CreateMemoryDTO,
    @Ip() ipAddress: string,
    @UploadedFiles() file: { image?: File[] },
    @GetEventSession() session: EventSession,
  ): Promise<MemoryDTO> {
    const result = await this.transactionManager.run(() =>
      this.useCase.execute({
        ...body,
        eventId: event.id.toValue(),
        ipAddress,
        image: file?.image?.[0],
        event,
        guestId: session?.guestId ?? undefined,
      }),
    );

    return MemoryMapper.toDTO(result);
  }
}
