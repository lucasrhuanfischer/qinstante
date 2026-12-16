import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { ListMemoriesDTO } from './dto/listMemories.dto';
import { ListMemoriesService } from './listMemories.service';

import { MemoryDTO } from '@/module/event/dto/memory.dto';
import MemoryMapper from '@/module/event/mappers/memory.mapper';
import { GetEventSession, GetRequester, Requester, ValidatedQuery } from '@/shared/decorators';
import { JwtUserOrEventAuthGuard } from '@/shared/guards/jwtUserOrEventAuth.guard';
import { ApiListResponse } from '@/shared/infra/docs/swagger/decorators/apiListResponse.decorator';
import { ListResponseDTO } from '@/shared/types/common';
import { EventSession, UserTypeEnum } from '@/shared/types/user';

@Controller('/memory')
@ApiTags('memory')
@UseGuards(JwtUserOrEventAuthGuard)
export class ListMemoriesController {
  constructor(private readonly useCase: ListMemoriesService) {}

  @Get()
  @ApiListResponse(MemoryDTO)
  async handle(
    @GetRequester() { user, event }: Requester,
    @GetEventSession() session: EventSession | undefined,
    @ValidatedQuery() query: ListMemoriesDTO,
  ): Promise<ListResponseDTO<MemoryDTO>> {
    const result = await this.useCase.execute({
      ...query,
      userId: user?.id.toValue(),
      isAdmin: user?.type.value === UserTypeEnum.ADMIN,
      guestEventId: event?.id.toValue(),
      guestId: session?.guestId ?? undefined,
    });

    const viewer = { guestId: session?.guestId, likedMemoryIds: new Set(result.likedMemoryIds) };

    return {
      data: result.data.map((memory) => MemoryMapper.toViewerDTO(memory, viewer)),
      meta: result.meta,
    };
  }
}
